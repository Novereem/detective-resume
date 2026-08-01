'use client'
import React from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTextureLoading } from '@/components/Textures/useTextureLoading'

// How long (in frames) to keep the shadow-update window open after a change,
// long enough to cover a short occluder animation (drawer slide, box lid).
const REFRESH_FRAMES = 60
// Within that window, re-render shadows on only 1 of every N frames so the cost
// is spread out into small hitches instead of a sustained lag spike. The first
// frame of a window always updates (so instant changes respond immediately).
const SHADOW_UPDATE_INTERVAL = 8
// Extra frames after textures finish streaming in, so the frozen map reflects
// the fully-textured scene.
const WARMUP_TAIL_FRAMES = 30

/**
 * Freezes shadow-map rendering for the near-static detective room.
 *
 * The two light bulbs are shadow-casting point lights, so three.js renders
 * their shadows as cube maps = 6 face passes each (12 passes/frame) over every
 * shadow-casting mesh. With an always-on render loop that happens every frame,
 * even though the room only changes on discrete interactions.
 *
 * Strategy: disable `gl.shadowMap.autoUpdate` and only flip `needsUpdate` when
 * shadows actually need to change:
 * - during initial load (while textures stream in, plus a short tail),
 * - after any occluder-changing event, signalled either via the `refreshKey`
 *   prop (game-state / shadow-settings changes) or a `tt:refreshShadows` window
 *   event (manual extension point for interactions).
 *
 * A refresh opens a short window rather than a single update so animated
 * occluders settle, but within that window updates are throttled
 * (`SHADOW_UPDATE_INTERVAL`) so re-enabling ~12 cube-face passes doesn't land on
 * every consecutive frame and read as a lag spike.
 *
 * Camera movement deliberately does NOT trigger a refresh — point-light shadows
 * are view-independent, so freezing them is invisible while panning/zooming,
 * which is where the per-frame saving comes from.
 */
export function ShadowController({
    refreshKey,
    frozen = true,
}: {
    refreshKey: unknown
    /** When false, shadows re-render every frame (the pre-optimization behavior)
     *  — used for A/B testing the FPS impact via the `?liveshadows` URL flag. */
    frozen?: boolean
}) {
    const gl = useThree((s) => s.gl)
    const { isLoading } = useTextureLoading()
    const framesRef = React.useRef(REFRESH_FRAMES)
    const tickRef = React.useRef(0)

    const openRefreshWindow = React.useCallback(() => {
        framesRef.current = REFRESH_FRAMES
        tickRef.current = 0 // ensures the first frame of the window updates
    }, [])

    React.useEffect(() => {
        gl.shadowMap.autoUpdate = !frozen
        gl.shadowMap.needsUpdate = true
    }, [gl, frozen])

    // Re-open the shadow-update window whenever occluders / shadow settings
    // change, and re-assert the freeze (toggling the Canvas `shadows` prop can
    // reset `autoUpdate` back to true).
    React.useEffect(() => {
        if (!frozen) return
        gl.shadowMap.autoUpdate = false
        openRefreshWindow()
    }, [gl, frozen, refreshKey, openRefreshWindow])

    // Manual extension point: any interaction can request a shadow refresh.
    React.useEffect(() => {
        window.addEventListener('tt:refreshShadows', openRefreshWindow)
        return () => window.removeEventListener('tt:refreshShadows', openRefreshWindow)
    }, [openRefreshWindow])

    useFrame(() => {
        if (!frozen) return // autoUpdate=true handles shadows every frame

        if (isLoading) {
            // During initial load the loading overlay is up, so cost doesn't
            // matter — keep shadows fully fresh.
            gl.shadowMap.needsUpdate = true
            framesRef.current = WARMUP_TAIL_FRAMES
            tickRef.current = 0
            return
        }

        if (framesRef.current > 0) {
            if (tickRef.current === 0) gl.shadowMap.needsUpdate = true
            tickRef.current = (tickRef.current + 1) % SHADOW_UPDATE_INTERVAL
            framesRef.current -= 1
        }
    })

    return null
}
