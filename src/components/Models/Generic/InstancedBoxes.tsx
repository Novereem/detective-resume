'use client'
import React from 'react'
import * as THREE from 'three'
import { useManagedTexture } from '@/components/Textures/useManagedTexture'
import type { Vec3 } from '@/components/Types/room'

export type BoxInstance = {
    position: Vec3
    rotation?: Vec3
    scale?: number | Vec3
}

type InstancedBoxesProps = {
    /** Shared box dimensions [w, h, d] for every instance. */
    dims: [number, number, number]
    instances: BoxInstance[]
    color?: string
    roughness?: number
    metalness?: number
    textureUrl?: string
    texturePixelated?: boolean
    castShadow?: boolean
    receiveShadow?: boolean
}

/**
 * Renders many identical boxes as a single `InstancedMesh` (1 draw call, 1
 * geometry, 1 material) instead of one mesh per box.
 *
 * For static, non-interactive, repeated geometry that shares one material —
 * e.g. blind slats — this collapses dozens of draw calls into one. Instances
 * are placed via per-instance transforms; the shared material mirrors the
 * `meshStandardMaterial` used by `Outlined`.
 */
export const InstancedBoxes = React.memo(function InstancedBoxes({
    dims,
    instances,
    color = '#ffffff',
    roughness = 1,
    metalness = 0,
    textureUrl,
    texturePixelated = false,
    castShadow = false,
    receiveShadow = false,
}: InstancedBoxesProps) {
    const ref = React.useRef<THREE.InstancedMesh>(null)
    const count = instances.length

    const map = useManagedTexture(textureUrl, {
        minFilter: texturePixelated ? THREE.NearestFilter : THREE.LinearFilter,
        magFilter: texturePixelated ? THREE.NearestFilter : THREE.LinearFilter,
        generateMipmaps: !texturePixelated,
    })

    React.useLayoutEffect(() => {
        const mesh = ref.current
        if (!mesh) return
        const dummy = new THREE.Object3D()
        instances.forEach((inst, i) => {
            dummy.position.set(inst.position[0], inst.position[1], inst.position[2])
            const r = inst.rotation ?? [0, 0, 0]
            dummy.rotation.set(r[0], r[1], r[2])
            const s = inst.scale ?? 1
            if (typeof s === 'number') dummy.scale.setScalar(s)
            else dummy.scale.set(s[0], s[1], s[2])
            dummy.updateMatrix()
            mesh.setMatrixAt(i, dummy.matrix)
        })
        mesh.instanceMatrix.needsUpdate = true
        mesh.computeBoundingSphere() // so frustum culling uses all instances
    }, [instances])

    return (
        <instancedMesh
            ref={ref}
            // key on count so a changing instance count rebuilds the buffer
            key={count}
            args={[undefined!, undefined!, count]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
        >
            <boxGeometry args={dims} />
            <meshStandardMaterial
                color={color}
                map={map ?? null}
                roughness={roughness}
                metalness={metalness}
            />
        </instancedMesh>
    )
})

type InstancedGeometryProps = {
    /** A prebuilt geometry shared by every instance (tube, extrude, lathe, …). */
    geometry: THREE.BufferGeometry
    instances: BoxInstance[]
    color?: string
    roughness?: number
    metalness?: number
    side?: THREE.Side
    textureUrl?: string
    texturePixelated?: boolean
    castShadow?: boolean
    receiveShadow?: boolean
}

/**
 * Like `InstancedBoxes` but for an arbitrary prebuilt geometry. Renders many
 * transformed copies of one geometry as a single `InstancedMesh` (1 draw call,
 * 1 geometry) — for repeated, non-interactive parts that share a material and
 * are rotations/translations of one another (e.g. coat-rack legs, trash-bin
 * lattice ribbons). The shared material mirrors `Outlined`'s `meshStandardMaterial`.
 */
export const InstancedGeometry = React.memo(function InstancedGeometry({
    geometry,
    instances,
    color = '#ffffff',
    roughness = 1,
    metalness = 0,
    side,
    textureUrl,
    texturePixelated = false,
    castShadow = false,
    receiveShadow = false,
}: InstancedGeometryProps) {
    const ref = React.useRef<THREE.InstancedMesh>(null)
    const count = instances.length

    const map = useManagedTexture(textureUrl, {
        minFilter: texturePixelated ? THREE.NearestFilter : THREE.LinearFilter,
        magFilter: texturePixelated ? THREE.NearestFilter : THREE.LinearFilter,
        generateMipmaps: !texturePixelated,
    })

    React.useLayoutEffect(() => {
        const mesh = ref.current
        if (!mesh) return
        const dummy = new THREE.Object3D()
        instances.forEach((inst, i) => {
            dummy.position.set(inst.position[0], inst.position[1], inst.position[2])
            const r = inst.rotation ?? [0, 0, 0]
            dummy.rotation.set(r[0], r[1], r[2])
            const s = inst.scale ?? 1
            if (typeof s === 'number') dummy.scale.setScalar(s)
            else dummy.scale.set(s[0], s[1], s[2])
            dummy.updateMatrix()
            mesh.setMatrixAt(i, dummy.matrix)
        })
        mesh.instanceMatrix.needsUpdate = true
        mesh.computeBoundingSphere() // so frustum culling uses all instances
    }, [instances])

    return (
        <instancedMesh
            ref={ref}
            // key on count so a changing instance count rebuilds the buffer
            key={count}
            args={[undefined!, undefined!, count]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
        >
            <primitive object={geometry} attach="geometry" />
            <meshStandardMaterial
                color={color}
                map={map ?? null}
                roughness={roughness}
                metalness={metalness}
                side={side ?? THREE.FrontSide}
            />
        </instancedMesh>
    )
})
