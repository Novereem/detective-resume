'use client'
import React, {memo, useMemo, useRef} from 'react'
import * as THREE from 'three'
import { ModelGroup, PartSpec } from '@/components/Models/Generic/ModelGroup'
import { Outlined } from '@/components/Models/Generic/Outlined/Outlined'
import type { Vec3 } from '@/components/Types/room'
import {useFrame} from "@react-three/fiber";

type Inherited = Omit<React.ComponentProps<typeof ModelGroup>, 'parts' | 'materialsById'>

export type GlobeProps = Inherited & {
    globeRadius?: number
    ringRadius?: number
    ringTubeRadius?: number
    standHeight?: number
    standRadius?: number
    baseRadius?: number
    baseThickness?: number
    rotationSpeed?: number
    materialsById: React.ComponentProps<typeof ModelGroup>['materialsById']
}

export const Globe = memo(function Globe({
                                             globeRadius = 0.082,
                                             ringRadius = 0.0945,
                                             ringTubeRadius = 0.004,
                                             standHeight = 0.05,
                                             standRadius = 0.012,
                                             baseRadius = 0.06,
                                             baseThickness = 0.002,
                                             rotationSpeed = 0.1,
                                             color = '#cccccc',
                                             outlineColor = '#ffffff',
                                             hoverColor = '#ff3b30',
                                             outlineScale = 1.03,
                                             initialRotation = [0, 0, 0] as Vec3,
                                             materialsById,
                                             ...rest
                                         }: GlobeProps) {
    // The spinning globe is a single textured sphere rotated around its (tilted)
    // polar axis. It used to be driven by React state written every frame, which
    // rebuilt the whole `parts` array + reconciled every mesh 60×/s. Instead we
    // rotate the sphere via a ref (the same pattern Clock uses for its hands) and
    // keep `parts` completely static.
    const spinRef = useRef<THREE.Group>(null)

    useFrame((_, delta) => {
        const g = spinRef.current
        if (g) g.rotation.y += rotationSpeed * delta
    })

    const baseTopY = baseThickness / 2
    const ringBottomY = baseTopY + standHeight
    const globeCenterY = ringBottomY + ringRadius

    // Static, non-spinning parts (ring, connector caps, stand, base). The globe
    // sphere itself is rendered separately below so it can spin without churning
    // this memoized array.
    const parts = useMemo<PartSpec[]>(() => {
        const p: PartSpec[] = []

        const connectorRadius = 0.006
        const connectorHeight = 0.018

        p.push({
            id: 'ring',
            geometry: <torusGeometry args={[ringRadius, ringTubeRadius, 12, 48, Math.PI]} />,
            position: [0, globeCenterY, 0],
            rotation: [Math.PI / 2 + Math.PI - 0.4, Math.PI/2, 0],
            color,
            outlineColor,
            roughness: 0.35,
            metalness: 1.0,
            side: THREE.DoubleSide,
            castShadow: true,
            receiveShadow: true,
        })

        p.push({
            id: 'topCap',
            geometry: <cylinderGeometry args={[connectorRadius, connectorRadius, connectorHeight+0.003, 16]} />,
            position: [0, globeCenterY + globeRadius - connectorHeight / 2 + 0.008, -0.032],
            rotation: [-0.4,0,0],
            color,
            outlineColor,
            roughness: 0.4,
            metalness: 1.0,
            castShadow: true,
            receiveShadow: true,
        })

        p.push({
            id: 'bottomCap',
            geometry: <cylinderGeometry args={[connectorRadius, connectorRadius, connectorHeight+0.003, 16]} />,
            position: [0, globeCenterY - globeRadius + connectorHeight / 2 - 0.008, 0.032],
            rotation: [-0.4,0,0],
            color,
            outlineColor,
            roughness: 0.4,
            metalness: 1.0,
            castShadow: true,
            receiveShadow: true,
        })

        p.push({
            id: 'stand',
            geometry: <cylinderGeometry args={[standRadius, standRadius, standHeight, 20]} />,
            position: [0, baseTopY + standHeight / 2 , 0],
            color,
            outlineColor,
            roughness: 0.4,
            metalness: 1.0,
            castShadow: false,
            receiveShadow: true,
        })

        p.push({
            id: 'base',
            geometry: <cylinderGeometry args={[baseRadius, baseRadius, baseThickness, 32]} />,
            position: [0, 0, 0],
            color,
            outlineColor,
            roughness: 0.4,
            metalness: 1.0,
            castShadow: true,
            receiveShadow: true,
        })

        return p
    }, [globeRadius, ringRadius, ringTubeRadius, standHeight, standRadius, baseRadius, baseThickness, color, outlineColor, globeCenterY, baseTopY])

    const baseBottomY = -baseThickness / 2
    const topY = globeCenterY + globeRadius
    const bottomY = baseBottomY
    const sizeY = topY - bottomY
    const sizeX = (ringRadius + ringTubeRadius) * 2
    const sizeZ = sizeX
    const centerY = (topY + bottomY) / 2

    const hitboxSize: Vec3 = [sizeX, sizeY, sizeZ]
    const hitboxCenter: Vec3 = [0, centerY, 0]

    // Resolve the sphere's material from the group override (holds the earth map).
    const globeMat = (materialsById as any)?.globe ?? {}

    const { position, rotation, scale, ...restGroup } = rest as any

    return (
        <group position={position} rotation={rotation} scale={scale}>
            <ModelGroup
                {...restGroup}
                parts={parts}
                materialsById={materialsById}
                hitbox={{ size: hitboxSize, center: hitboxCenter }}
                color={color}
                outlineColor={outlineColor}
                hoverColor={hoverColor}
                initialRotation={initialRotation}
                outlineScale={outlineScale}
            />

            {/* Position + fixed axial tilt; the inner group spins around Y so the
                net orientation matches the old Euler [-0.4, spin, 0]. */}
            <group position={[0, globeCenterY, 0]} rotation={[-0.4, 0, 0]}>
                <group ref={spinRef}>
                    <Outlined
                        geometry={<sphereGeometry args={[globeRadius, 32, 24]} />}
                        color={globeMat.color ?? color}
                        outlineColor={outlineColor}
                        textureUrl={globeMat.textureUrl}
                        texturePixelated={globeMat.texturePixelated}
                        metalness={globeMat.metalness ?? 0.0}
                        roughness={globeMat.roughness ?? 0.9}
                        disableOutline
                        disablePointer
                        canInteract={false}
                        castShadow
                        receiveShadow
                    />
                </group>
            </group>
        </group>
    )
})

export default Globe
