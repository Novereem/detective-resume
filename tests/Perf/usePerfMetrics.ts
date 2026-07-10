'use client'

import { useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'

declare global {
    interface Window {
        __TT_DETECTIVE_PERF__?: {
            avgFps: number
            maxFrameTime: number
            drawCalls: number
            geometries: number
            textures: number
            sampleCount: number
        }
    }
}

// ~20s of frame-time history at 60fps. Stored in a fixed-size ring buffer so the
// hook does ZERO per-frame allocation — the previous implementation rebuilt a
// ~1200-element array with Array.filter and assigned a fresh result object to
// `window` every single frame, churning GC for every visitor (this hook ships to
// production because the Playwright perf spec reads the window global with no
// special flag). A running sum keeps the average O(1); the max is only rescanned
// on the rare frame that evicts the current maximum.
const CAPACITY = 1400

export function usePerfMetrics(enabled = true) {
    const { gl } = useThree()
    const last = useRef<number | null>(null)

    const buf = useRef<Float64Array>(new Float64Array(CAPACITY))
    const head = useRef(0)
    const count = useRef(0)
    const sum = useRef(0)
    const max = useRef(0)

    // Persistent output object, mutated in place instead of reallocated.
    const out = useRef({
        avgFps: 0,
        maxFrameTime: 0,
        drawCalls: 0,
        geometries: 0,
        textures: 0,
        sampleCount: 0,
    })

    useFrame(() => {
        if (!enabled) return

        const now = performance.now()
        if (last.current == null) {
            last.current = now
            return
        }

        const frameTime = now - last.current
        last.current = now

        const b = buf.current
        const i = head.current

        if (count.current === CAPACITY) {
            const evicted = b[i]
            sum.current -= evicted
            // If we just evicted the current max we no longer know the true max;
            // mark for a rescan (rare — amortized O(1)).
            if (evicted >= max.current) max.current = -1
        } else {
            count.current++
        }

        b[i] = frameTime
        sum.current += frameTime
        head.current = (i + 1) % CAPACITY

        if (max.current < 0) {
            let m = 0
            const n = count.current
            for (let k = 0; k < n; k++) if (b[k] > m) m = b[k]
            max.current = m
        } else if (frameTime > max.current) {
            max.current = frameTime
        }

        const n = count.current
        const avgFrameTime = n ? sum.current / n : 16.67

        const info = gl.info
        const o = out.current
        o.avgFps = 1000 / avgFrameTime
        o.maxFrameTime = max.current
        o.drawCalls = info.render.calls
        o.geometries = info.memory.geometries
        o.textures = info.memory.textures
        o.sampleCount = n

        if (typeof window !== 'undefined') {
            window.__TT_DETECTIVE_PERF__ = o
        }
    })
}
