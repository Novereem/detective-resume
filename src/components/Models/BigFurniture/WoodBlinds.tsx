'use client'
import React, { memo, useMemo } from 'react'
import * as THREE from 'three'
import { ModelGroup, PartSpec } from '@/components/Models/Generic/ModelGroup'
import { InstancedBoxes, BoxInstance } from '@/components/Models/Generic/InstancedBoxes'
import type { Vec3 } from '@/components/Types/room'
import { useQuality } from '@/components/Settings/QualityContext'

type Inherited = Omit<React.ComponentProps<typeof ModelGroup>, 'parts' | 'materialsById'>

export type WoodBlindsProps = Inherited & {
    size?: [width: number, height: number, depth: number]
    headH?: number
    bottomH?: number
    slatT?: number
    slatD?: number
    gap?: number
    tiltDeg?: number
    ladderCount?: number
    ladderW?: number
    ladderT?: number
    materialsById: React.ComponentProps<typeof ModelGroup>['materialsById']
}

export const WoodBlinds = memo(function WoodBlinds({
                                                       size = [0.8, 1.1, 0.045],
                                                       headH = 0.06,
                                                       bottomH = 0.03,
                                                       slatT = 0.0032,
                                                       slatD = 0.032,
                                                       gap = 0.028,
                                                       tiltDeg = 12,
                                                       ladderCount = 2,
                                                       ladderW = 0.018,
                                                       ladderT = 0.002,
                                                       color = '#ffffff',
                                                       outlineColor = '#ffffff',
                                                       hoverColor = '#ff3b30',
                                                       outlineScale = 1.03,
                                                       initialRotation = [0, 0, 0] as Vec3,
                                                       materialsById,
                                                       ...rest
                                                   }: WoodBlindsProps) {
    const quality = useQuality()

    const [W, H, D] = size
    const openRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(tiltDeg, -85, 85))
    const pitch = Math.max(slatT + gap, slatT * 1.3)

    const fullInnerH = Math.max(0.04, H - headH - bottomH)
    let slatCount = Math.max(1, Math.floor(fullInnerH / pitch))
    if (quality === 'medium') {
        slatCount = Math.max(1, Math.floor(slatCount * 0.6))
    }
    const usedInnerH = Math.max(slatT, (slatCount - 1) * pitch + slatT)
    const yHeadBottom = H / 2 - headH
    const ySlatTop = yHeadBottom
    const ySlatBottom = ySlatTop - usedInnerH
    const yBottom = ySlatBottom - gap * 0.5 - bottomH / 2
    const yStart = ySlatTop - slatT / 2
    const showDetails = quality !== 'low'
    const showLadders = quality !== 'low'

    const ladderXs = useMemo(() => {
        const xs: number[] = []
        const margin = Math.max(0.04, W * 0.08)
        if (ladderCount <= 1) return [0]
        for (let i = 0; i < ladderCount; i++) {
            const t = i / (ladderCount - 1)
            xs.push(-W / 2 + margin + t * (W - margin * 2))
        }
        return xs
    }, [W, ladderCount])

    const parts = useMemo<PartSpec[]>(() => {
        const p: PartSpec[] = []

        p.push({
            id: 'head',
            geometry: <boxGeometry args={[W, headH, D]} />,
            position: [0, H / 2 - headH / 2, 0],
            color, outlineColor, roughness: 0.9, metalness: 0.02, boundingRadius: Math.max(W, D) * 0.6,
            receiveShadow: true, castShadow: quality !== 'low',
        })

        if (showDetails) {
            p.push({
                id: 'bottom',
                geometry: <boxGeometry args={[W, bottomH, D * 0.8]} />,
                position: [0, yBottom, 0],
                color, outlineColor, roughness: 0.9, metalness: 0.02, boundingRadius: Math.max(W, D) * 0.6,
                receiveShadow: true,
            })

            // Slats are rendered as a single InstancedMesh (see `extras` below)
            // rather than one Outlined mesh each — collapses ~35 draw calls to 1.

            if (showLadders) {
                const ladderTop = yHeadBottom
                const ladderBottom = yBottom
                const ladderH = ladderTop - ladderBottom
                const ladderY = (ladderTop + ladderBottom) / 2
                ladderXs.forEach((x) => {
                    p.push({
                        id: 'tape',
                        geometry: <boxGeometry args={[ladderW, ladderH, ladderT]} />,
                        position: [x, ladderY, (slatD / 2) + ladderT / 2],
                        color, outlineColor, roughness: 0.8, metalness: 0.0, boundingRadius: Math.max(ladderW, ladderH) * 0.5,
                        receiveShadow: false, castShadow: false,
                    })
                })
            }
        }

        return p
    }, [W, H, D, headH, bottomH, slatT, slatD, pitch, slatCount, yStart, openRad, ladderXs, ladderW, ladderT, yBottom, yHeadBottom, color, outlineColor, quality, showDetails, showLadders])

    const hitbox: { size: Vec3; center: Vec3 } = { size: [W, H, Math.max(D, slatD)] as Vec3, center: [0, 0, 0] }

    const slatMat = materialsById?.slat
    const slatInstances = useMemo<BoxInstance[]>(() => {
        if (!showDetails) return []
        const arr: BoxInstance[] = []
        for (let i = 0; i < slatCount; i++) {
            arr.push({ position: [0, yStart - i * pitch, 0], rotation: [openRad, 0, 0] })
        }
        return arr
    }, [showDetails, slatCount, yStart, pitch, openRad])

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
            disableOutline
            inspectDisableOutline
            extras={
                slatInstances.length > 0 ? (
                    <InstancedBoxes
                        dims={[W, slatT, slatD]}
                        instances={slatInstances}
                        color={slatMat?.color ?? color}
                        roughness={slatMat?.roughness ?? 0.95}
                        metalness={slatMat?.metalness ?? 0.02}
                        textureUrl={slatMat?.textureUrl}
                        texturePixelated={slatMat?.texturePixelated}
                        castShadow={quality === 'high'}
                        receiveShadow
                    />
                ) : null
            }
        />
    )
})
export default WoodBlinds
