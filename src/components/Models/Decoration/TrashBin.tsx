'use client'
import React, { memo, useMemo } from 'react'
import * as THREE from 'three'
import { ModelGroup, PartSpec } from '@/components/Models/Generic/ModelGroup'
import { InstancedGeometry, BoxInstance } from '@/components/Models/Generic/InstancedBoxes'
import type { Vec3 } from '@/components/Types/room'
import { useQuality } from '@/components/Settings/QualityContext'

export type TrashBinProps = Omit<
    React.ComponentProps<typeof ModelGroup>,
    'parts' | 'materialsById'
> & {
    size?: [rt: number, rb: number, h: number]
    rimT?: number
    baseT?: number
    baseInset?: number

    spiralAngleDeg?: number
    ribbonW?: number
    ribbonT?: number
    spiralCountPerDir?: number
    stepsPerTurn?: number

    materialsById: React.ComponentProps<typeof ModelGroup>['materialsById']
}

/** Helix whose radius tapers from Rb (bottom) to Rt (top) */
class TaperedHelixCurve extends THREE.Curve<THREE.Vector3> {
    constructor(
        public Rt: number,
        public Rb: number,
        public H: number,
        public turns: number,
        public theta0 = 0
    ) { super() }

    getPoint(t: number) {
        const y = -this.H / 2 + t * this.H
        const r = THREE.MathUtils.lerp(this.Rb, this.Rt, t)
        const theta = this.theta0 + t * this.turns * Math.PI * 2
        return new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta))
    }
}

export const TrashBin = memo(function TrashBin({
                                                   size = [0.16, 0.11, 0.28],
                                                   rimT = 0.0075,
                                                   baseT = 0.004,
                                                   baseInset = 0.01,

                                                   spiralAngleDeg = 52,
                                                   ribbonW = 0.0036,
                                                   ribbonT = 0.0012,
                                                   spiralCountPerDir = 20,
                                                   stepsPerTurn = 140,

                                                   color = '#bfc5cc',
                                                   outlineColor = '#ffffff',
                                                   hoverColor = '#ff3b30',
                                                   outlineScale = 1.03,
                                                   initialRotation = [0, 0, 0] as Vec3,
                                                   materialsById,
                                                   ...rest
                                               }: TrashBinProps) {
    const quality = useQuality()

    const [Rt, Rb, H] = size
    const midR = (Rt + Rb) * 0.5

    let spiralCount = spiralCountPerDir
    let stepsPerTurnEff = stepsPerTurn
    let showSpirals = true
    let showSolidBodyLow = false

    if (quality === 'high') {
        spiralCount = Math.max(1, Math.round(spiralCountPerDir * (2 / 3)))
        stepsPerTurnEff = Math.max(60, Math.round(stepsPerTurn * 0.7))
    } else if (quality === 'medium') {
        spiralCount = Math.max(1, Math.round(spiralCountPerDir * (1 / 3)))
        stepsPerTurnEff = Math.max(40, Math.round(stepsPerTurn * 0.5))
    } else {
        showSpirals = false
        showSolidBodyLow = true
    }

    const parts = useMemo<PartSpec[]>(() => {
        const p: PartSpec[] = []

        // --- rims ---
        p.push({
            id: 'rimTop',
            geometry: <torusGeometry args={[Rt, rimT / 2, 10, 40]} />,
            rotation: [Math.PI / 2, 0, 0],
            position: [0, H / 2 - rimT / 2, 0],
            color, outlineColor, roughness: 0.35, metalness: 0.85,
        })
        p.push({
            id: 'rimBottom',
            geometry: <torusGeometry args={[Rb, rimT / 2, 10, 40]} />,
            rotation: [Math.PI / 2, 0, 0],
            position: [0, -H / 2 + rimT / 2, 0],
            color, outlineColor, roughness: 0.4, metalness: 0.85,
        })

        if (showSolidBodyLow) {
            const bodyH = H - rimT * 2
            p.push({
                id: 'bodyLow',
                geometry: <cylinderGeometry args={[Rt - rimT * 0.6, Rb + rimT * 0.6, bodyH, 24, 1, true]} />,
                position: [0, 0, 0],
                side: THREE.DoubleSide,
                outlineColor, roughness: 0.5, metalness: 0.6,
            })
        }

        // Lattice ribbons are rendered as two InstancedMeshes (one per helix
        // direction) built in the `ribbons` memo below — each direction is a
        // single ExtrudeGeometry Y-rotated per instance, since the helix's
        // `theta0` is a pure rotation about the Y axis. Collapses up to ~26
        // ExtrudeGeometry builds + draw calls to 2.

        // base disk
        const baseR = Math.max(0.01, Rb - baseInset)
        p.push({
            id: 'base',
            geometry: <cylinderGeometry args={[baseR + 0.01, baseR + 0.01, baseT, 24, 1, false]} />,
            position: [0, -H / 2 + baseT / 2 + 0.0005, 0],
            rotation: [0, 0, 0],
            color, outlineColor, roughness: 0.55, metalness: 0.75,
        })

        return p
    }, [
        Rt,
        Rb,
        H,
        rimT,
        baseT,
        baseInset,
        spiralAngleDeg,
        ribbonW,
        ribbonT,
        color,
        outlineColor,
        spiralCount,
        stepsPerTurnEff,
        showSpirals,
        showSolidBodyLow,
    ])

    // Two base ribbon geometries (one per helix direction), each instanced at its
    // per-direction start angles. The helix `theta0` is a pure Y-rotation, so a
    // rotated instance of the theta0=0 geometry is identical to rebuilding it at
    // that angle. Rebuilt only when size/quality changes.
    const ribbons = useMemo(() => {
        if (!showSpirals) return null

        const rMean = (Rt + Rb) / 2
        const angleRad = THREE.MathUtils.degToRad(spiralAngleDeg)
        const risePerTurn = Math.max(0.004, 2 * Math.PI * rMean * Math.tan(angleRad))
        const turns = Math.max(0.25, H / risePerTurn)

        const RtInner = Rt - rimT * 0.5
        const RbInner = Rb + rimT * 0.5
        const useH = H - rimT

        const hw = ribbonW / 2
        const ht = ribbonT / 2
        const shape = new THREE.Shape()
        shape.moveTo(-hw, -ht); shape.lineTo(hw, -ht); shape.lineTo(hw, ht); shape.lineTo(-hw, ht); shape.closePath()

        const steps = Math.max(40, Math.round(turns * stepsPerTurnEff))

        const makeGeo = (dir: 1 | -1) => {
            const curve = new TaperedHelixCurve(RtInner, RbInner, useH, dir * turns, 0)
            const g = new THREE.ExtrudeGeometry(shape, { steps, bevelEnabled: false, extrudePath: curve })
            g.computeVertexNormals()
            return g
        }

        const geoA = makeGeo(+1)
        const geoB = makeGeo(-1)

        const count = Math.max(1, Math.floor(spiralCount))
        const instA: BoxInstance[] = []
        const instB: BoxInstance[] = []
        for (let i = 0; i < count; i++) {
            const offsetA = (i / count) * Math.PI * 2
            const offsetB = offsetA + Math.PI / count
            instA.push({ position: [0, 0, 0] as Vec3, rotation: [0, offsetA, 0] as Vec3 })
            instB.push({ position: [0, 0, 0] as Vec3, rotation: [0, offsetB, 0] as Vec3 })
        }

        return { geoA, geoB, instA, instB }
    }, [Rt, Rb, H, rimT, spiralAngleDeg, ribbonW, ribbonT, spiralCount, stepsPerTurnEff, showSpirals])

    const hitbox: { size: Vec3; center: Vec3 } = {
        size: [midR * 2 + rimT, H, midR * 2 + rimT],
        center: [0, 0, 0],
    }

    return (
        <ModelGroup
            {...rest}
            parts={parts}
            materialsById={materialsById}
            hitbox={hitbox}
            color={color}
            outlineColor={outlineColor}
            hoverColor={hoverColor}
            initialRotation={initialRotation}
            outlineScale={outlineScale}
            extras={
                ribbons ? (
                    <>
                        <InstancedGeometry
                            geometry={ribbons.geoA}
                            instances={ribbons.instA}
                            color={color}
                            roughness={0.45}
                            metalness={0.85}
                            castShadow
                            receiveShadow
                        />
                        <InstancedGeometry
                            geometry={ribbons.geoB}
                            instances={ribbons.instB}
                            color={color}
                            roughness={0.45}
                            metalness={0.85}
                            castShadow
                            receiveShadow
                        />
                    </>
                ) : null
            }
        />
    )
})

export default TrashBin
