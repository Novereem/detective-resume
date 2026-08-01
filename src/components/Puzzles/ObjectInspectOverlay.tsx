import React from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { Outlined } from '@/components/Models/Generic/Outlined/Outlined'
import { FramedPlane } from '@/components/Models/Generic/Outlined/FramedPlane'
import type { InspectState } from '@/components/Types/inspectModels'
import { PixelateNearestFX } from '@/components/CameraEffects/PixelateNearestFX'
import { SecretFile } from '@/components/Models/Functional/SecretFile'
import {cardboardMaterials, mugMaterials, secretFileMaterials} from "@/components/Materials/detectiveRoomMats";
import {InspectOverlayProps} from "@/components/Types/inspect";
import {useSettings} from "@/components/Settings/SettingsProvider";
import {CardboardBox} from "@/components/Models/Decoration/CardboardBox/CardboardBox";
import {CardboardLid} from "@/components/Models/Decoration/CardboardBox/CardboardLid";
import {PZ} from "@/components/Game/state.data";
import {Mug} from "@/components/Models/Decoration/Mug";

function SecretFilePreview({ targetAngle }: { targetAngle: number }) {
    const invalidate = useThree((s) => s.invalidate)
    const [angle, setAngle] = React.useState(0)

    React.useEffect(() => {
        invalidate()
    }, [targetAngle, invalidate])

    useFrame((_, dt) => {
        const dtClamped = Math.min(dt, 1 / 60)
        const next = THREE.MathUtils.damp(angle, targetAngle, 6, dtClamped)
        if (Math.abs(next - angle) > 1e-4) {
            setAngle(next)
            invalidate()
        }
    })

    return (
        <group rotation={[0, Math.PI, 0]}>
            <SecretFile
                frontOpen={angle}
                inspectPixelSize={3}
                disableOutline
                materialsById={secretFileMaterials}
            />
        </group>
    )
}

function CardboardBoxPreview({
                                 targetLift = 0,
                                 size = [0.28, 0.14, 0.28] as [number, number, number],
                                 lidLip = 0.028,
                                 lidWallT = 0.003,
                                 lidClearance = 0.002,
                             }: {
    targetLift?: number
    size?: [number, number, number]
    lidLip?: number
    lidWallT?: number
    lidClearance?: number
}) {
    const invalidate = useThree((s) => s.invalidate)
    const [lift, setLift] = React.useState(0)

    React.useEffect(() => { invalidate() }, [targetLift, invalidate])

    useFrame((_, dt) => {
        const dtClamped = Math.min(dt, 1 / 60)
        const next = THREE.MathUtils.damp(lift, targetLift, 6, dtClamped)
        if (Math.abs(next - lift) > 1e-4) {
            setLift(next)
            invalidate()
        }
    })

    const [W, H, D] = size
    const lidY = H / 2 + THREE.MathUtils.lerp(0, 0.12, lift)

    return (
        <group rotation={[0, Math.PI, 0]}>
            <CardboardBox
                size={size}
                lidEnabled={false}
                materialsById={cardboardMaterials}
                disableOutline
                inspectDisableOutline
            />
            <group position={[0, lidY, 0]}>
                <CardboardLid
                    size={[W, D]}
                    sideH={lidLip}
                    wallT={lidWallT}
                    clearance={lidClearance}
                    materialsById={cardboardMaterials}
                    disableOutline
                    inspectDisableOutline
                />
            </group>
        </group>
    )
}

function RecenterOnce({
                          contentRef,
                          setOffset,
                          invalidate,
                          resetToken,
                          centerYOffset = 0,
                      }: {
    contentRef: React.RefObject<THREE.Group<THREE.Object3DEventMap> | null>
    setOffset: (o: [number, number, number]) => void
    invalidate: () => void
    resetToken: unknown
    centerYOffset?: number
}) {
    const done = React.useRef(false)
    React.useEffect(() => { done.current = false }, [resetToken])

    const computeBox = React.useCallback(() => {
        const root = contentRef.current
        if (!root) return null
        root.updateWorldMatrix(true, true)
        const box = new THREE.Box3()
        root.traverse((obj) => {
            // @ts-expect-error three typings: isMesh/geometry are not on Object3D
            if (obj?.isMesh && obj.geometry) {
                const mat: any = (obj as any).material
                if (!(mat?.isMeshStandardMaterial || mat?.isMeshBasicMaterial)) return
                const mesh = obj as THREE.Mesh
                mesh.updateWorldMatrix(true, false)
                if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
                const gbox = mesh.geometry.boundingBox!.clone()
                gbox.applyMatrix4(mesh.matrixWorld)
                box.union(gbox)
            }
        })
        return box.isEmpty() ? null : box
    }, [contentRef])

    useFrame(() => {
        if (done.current) return
        const box = computeBox()
        if (!box) return
        const center = new THREE.Vector3()
        box.getCenter(center)
        setOffset([0, -center.y + centerYOffset, 0])

        done.current = true
        invalidate()
    })

    return null
}

function ResetControlsOnChange({
                                   resetToken,
                                   controlsRef,
                                   invalidate,
                                   camPos = [0, 0, 3.2],
                                   target = [0, 0, 0],
                               }: {
    resetToken: unknown
    controlsRef: React.RefObject<OrbitControlsImpl | null>
    invalidate: () => void
    camPos?: [number, number, number]
    target?: [number, number, number]
}) {
    const { camera } = useThree()
    React.useEffect(() => {
        const controls = controlsRef.current
        if (!controls) return
        camera.position.set(camPos[0], camPos[1], camPos[2])
        controls.target.set(target[0], target[1], target[2])
        controls.update()
        invalidate()
    }, [resetToken])
    return null
}

function HoverButton({
                         onClick,
                         opening,
                     }: {
    onClick: () => void
    opening: boolean
}) {
    const [hovered, setHovered] = React.useState(false)
    const [active, setActive] = React.useState(false)
    const [focused, setFocused] = React.useState(false)

    const baseBg = '#474747'
    const hoverBg = '#5a5a5a'
    const activeBg = '#3f3f3f'

    const bg = active ? activeBg : hovered ? hoverBg : baseBg
    const border = hovered ? '1px solid #b0b0b0' : '1px solid #888'
    const shadow =
        active
            ? '0 1px 6px rgba(0,0,0,0.35)'
            : hovered
                ? '0 6px 18px rgba(0,0,0,0.35)'
                : '0 3px 12px rgba(0,0,0,0.25)'
    const transform = active ? 'translateY(0px)' : hovered ? 'translateY(-1px)' : 'translateY(0)'

    return (
        <button
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => { setHovered(false); setActive(false) }}
            onMouseDown={() => setActive(true)}
            onMouseUp={() => setActive(false)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onClick()
                }
            }}
            style={{
                padding: '12px 20px',
                borderRadius: 0,
                border,
                background: bg,
                color: '#ffffff',
                fontSize: 'large',
                fontWeight: 'bold',
                fontFamily: 'Times New Roman',
                cursor: 'pointer',
                transition: 'background 120ms ease, border-color 120ms ease, box-shadow 140ms ease, transform 120ms ease',
                boxShadow: shadow,
                transform,
                outline: 'none',
                ...(focused
                    ? { boxShadow: `${shadow}, 0 0 0 2px rgba(255,255,255,0.75) inset` }
                    : null),
            }}
            aria-label={opening ? 'Open secret file' : 'Close secret file'}
        >
            {opening ? 'Open' : 'Close'}
        </button>
    )
}


export default function ObjectInspectOverlay({
                                                 open,
                                                 state,
                                                 onClose,
                                                 durationMs = 500,
                                                 pixelSize: defaultPixelSize = 1,
                                                 camDistance = 3.2,
                                                 onSolved,
                                                 onAction,
                                             }: InspectOverlayProps) {
    const [renderState, setRenderState] = React.useState<InspectState | null>(null)
    const [visible, setVisible] = React.useState(false)

    // centering
    const contentRef = React.useRef<THREE.Group>(null)
    const [offset, setOffset] = React.useState<[number, number, number]>([0, 0, 0])

    // r3f helpers
    const invalidateRef = React.useRef<() => void>(() => {})
    const canvasElRef = React.useRef<HTMLCanvasElement | null>(null)

    const { setIsInspecting } = useSettings()

    const puzzle = renderState?.puzzle?.type === 'text' ? renderState.puzzle : undefined
    const puzzleMeta = (renderState as any)?.metadata ?? {}
    const puzzleSolved = !!puzzleMeta?.solved
    const puzzleSolvedAnswer = (puzzleMeta?.solvedAnswer ?? '') as string

    const [answers, setAnswers] = React.useState<string[]>([''])
    const [status, setStatus] = React.useState<'idle' | 'correct' | 'incorrect'>('idle')
    const inputRefs = React.useRef<Array<HTMLInputElement | null>>([])
    const cardRef = React.useRef<HTMLDivElement | null>(null)

    const isPuzzleInspect = !!puzzle
    const puzzleYOffset = isPuzzleInspect ? 0.01 : 0

    const [inspectControlsHintSeen, setInspectControlsHintSeen] = React.useState(false)

    React.useEffect(() => {
        setIsInspecting(open)
        return () => setIsInspecting(false)
    }, [open, setIsInspecting])

    React.useEffect(() => {
        if (open && state) {
            setRenderState(state)
            const id = requestAnimationFrame(() => setVisible(true))
            return () => cancelAnimationFrame(id)
        } else {
            setVisible(false)
            const t = setTimeout(() => setRenderState(null), durationMs)
            return () => clearTimeout(t)
        }
    }, [open, state, durationMs])

    const recomputeCenter = React.useCallback(() => {
        if (!contentRef.current) return
        contentRef.current.updateWorldMatrix(true, true)
        const box = new THREE.Box3().setFromObject(contentRef.current)
        const center = new THREE.Vector3()
        box.getCenter(center)
        setOffset([0, -center.y + puzzleYOffset, 0])
        invalidateRef.current?.()
    }, [])

    React.useLayoutEffect(() => {
        if (renderState) setOffset([0, 0, 0])
    }, [renderState])

    React.useEffect(() => {
        if (renderState) invalidateRef.current?.()
    }, [renderState])

    React.useEffect(() => {
        invalidateRef.current?.()
    }, [offset])

    const controlsRef = React.useRef<OrbitControlsImpl | null>(null)

    // Close on ESC
    React.useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, onClose])

    const EV_CLOSE_INSPECT = 'tt:closeInspect'
    React.useEffect(() => {
        if (!open) return
        const handler = () => onClose()
        window.addEventListener(EV_CLOSE_INSPECT, handler as EventListener)
        return () => window.removeEventListener(EV_CLOSE_INSPECT, handler as EventListener)
    }, [open, onClose])

    React.useEffect(() => {
        if (!open) return
        const body = document.body
        const scrollY = window.scrollY

        const prev = {
            position: body.style.position,
            top: body.style.top,
            width: body.style.width,
            overflow: body.style.overflow,
        }

        body.style.position = 'fixed'
        body.style.top = `-${scrollY}px`
        body.style.width = '100%'
        body.style.overflow = 'hidden'

        return () => {
            body.style.position = prev.position
            body.style.top = prev.top
            body.style.width = prev.width
            body.style.overflow = prev.overflow
            window.scrollTo(0, scrollY)
        }
    }, [open])

    React.useEffect(() => {
        if (!visible) return

        const slotsRaw = puzzle?.multipleAnswers ?? 1
        const slots = Math.min(Math.max(slotsRaw, 1), 4)

        setAnswers(Array(slots).fill(''))
        setStatus('idle')

        const node = cardRef.current
        if (!node) return

        const onEnd = (e: TransitionEvent) => {
            if (e.propertyName === 'transform') {
                if (puzzle && !puzzleSolved) {
                    inputRefs.current[0]?.focus()
                }
                node.removeEventListener('transitionend', onEnd)
            }
        }

        node.addEventListener('transitionend', onEnd)
        return () => node.removeEventListener('transitionend', onEnd)
    }, [visible, puzzle?.id, puzzle?.multipleAnswers])

    const normalize = React.useCallback((s: string) => {
        const mode = puzzle?.normalize ?? 'trim-lower'
        let v = s
        if (mode === 'trim' || mode === 'trim-lower') v = v.trim()
        if (mode === 'lower' || mode === 'trim-lower') v = v.toLowerCase()
        return v
    }, [puzzle?.normalize])

    const submitAnswer = React.useCallback(() => {
        if (!puzzle || !renderState) return

        const strAnswers = puzzle.answers.filter((a) => typeof a === 'string') as string[]
        const rxAnswers = puzzle.answers.filter((a) => a instanceof RegExp) as RegExp[]

        const slotsRaw = puzzle.multipleAnswers ?? 1
        const slots = Math.min(Math.max(slotsRaw, 1), 4)
        const usedAnswers = answers.slice(0, slots)
        const trimmed = usedAnswers.map((a) => a.trim())

        if (slots === 1) {
            const raw = trimmed[0] ?? ''
            const norm = normalize(raw)

            const strOk = strAnswers.some((a) => normalize(a) === norm)
            const rxOk = rxAnswers.some((rx) => rx.test(raw))

            const ok = strOk || rxOk
            setStatus(ok ? 'correct' : 'incorrect')

            if (ok && renderState) {
                onSolved?.({ state: renderState, answer: raw })
            }
            return
        }

        const normRequired = strAnswers.map((a) => normalize(a))
        const normUser = trimmed.map((a) => normalize(a))
        const userSet = new Set(normUser.filter((v) => v.length > 0))

        const allStrOk =
            normRequired.length === 0
                ? false
                : normRequired.every((req) => userSet.has(req))

        const allRegexOk = rxAnswers.every((rx) => usedAnswers.some((raw) => rx.test(raw)))

        const ok = allStrOk && allRegexOk

        setStatus(ok ? 'correct' : 'incorrect')

        if (ok && renderState) {
            const joined = trimmed.join(', ')
            onSolved?.({ state: renderState, answer: joined })
        }
    }, [answers, puzzle, normalize, renderState, onSolved])


    const onKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            submitAnswer()
        }
    }, [submitAnswer])

    const [secretTarget, setSecretTarget] = React.useState(0)
    React.useEffect(() => {
        if (renderState) setSecretTarget(0)
    }, [renderState])

    const metaType = (renderState as any)?.metadata?.type
    const meta = (renderState as any)?.metadata ?? {}

    const isInspectingSecretFile = React.useMemo(() => {
        // 1) Prefer explicit metadata from DetectiveRoom
        if (metaType === 'secretfile') return true

        // 2) Fallback: detect by parts ids (works with your ModelGroup output)
        const parts = (renderState as any)?.parts
        if (!Array.isArray(parts)) return false
        const ids = new Set(parts.map((p: any) => String(p.id)))
        const hasCovers = ids.has('coverBack') && ids.has('coverFront')

        // Accept either 'paper-1' style or a plain 'paper' id
        const hasPaper =
            [...ids].some((id) => id.startsWith('paper-')) ||
            ids.has('paper') ||
            ids.has('page') ||
            [...ids].some((id) => id.includes('paper'))

        return hasCovers && hasPaper
    }, [renderState])

    const isInspectingCardboardBox = metaType === 'cardboard-box'
    const [boxOpenAmt, setBoxOpenAmt] = React.useState(0)
    React.useEffect(() => { if (renderState) setBoxOpenAmt(0) }, [renderState])

    const isInspectingMugFromFrame =
        metaType === 'puzzle' &&
        meta.puzzleId === PZ.MugInitials &&
        renderState?.kind === 'framed'

    const effectivePixelSize =
        isInspectingMugFromFrame
            ? 3
            : state?.pixelSize ?? defaultPixelSize

    const effectiveCamDist = state?.inspectDistance ?? camDistance

    const lightConfig = React.useMemo(
        () =>
            isInspectingMugFromFrame
                ? {
                    ambient: 0.7,
                    mainDir: 1.4,
                    fillDir: 0.45,
                }
                : {
                    ambient: 2.0,
                    mainDir: 1.0,
                    fillDir: 0.0,
                },
        [isInspectingMugFromFrame]
    )

    React.useEffect(() => {
        if (typeof window === 'undefined') return
        try {
            const stored = window.localStorage.getItem('ttt_inspectControlsHintSeen')
            if (stored === '1') {
                setInspectControlsHintSeen(true)
            }
        } catch {
            // ignore
        }
    }, [])

    const markInspectControlsHintSeen = React.useCallback(() => {
        setInspectControlsHintSeen((prev) => {
            if (prev) return prev
            if (typeof window !== 'undefined') {
                try {
                    window.localStorage.setItem('ttt_inspectControlsHintSeen', '1')
                } catch {
                    // ignore
                }
            }
            return true
        })
    }, [])

    const handleCanvasPointerDown: React.PointerEventHandler<HTMLDivElement> =
        React.useCallback(
            (e) => {
                if (e.button === 0 || e.button === 2) {
                    markInspectControlsHintSeen()
                }
            },
            [markInspectControlsHintSeen]
        )

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1000,
                display: 'grid',
                placeItems: 'center',
                pointerEvents: open ? 'auto' : 'none',
                overflow: 'hidden',
            }}
        >
            <div
                onClick={onClose}
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(0,0,0,0.35)',
                    backdropFilter: visible ? 'blur(8px) brightness(0.85)' : 'blur(0px) brightness(1)',
                    WebkitBackdropFilter: visible ? 'blur(8px) brightness(0.85)' : 'blur(0px) brightness(1)',
                    opacity: visible ? 1 : 0,
                    transition: `opacity ${durationMs}ms ease, backdrop-filter ${durationMs}ms ease`,
                }}
            />

            <div
                ref={cardRef}
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: 'min(55vw)',
                    height: 'min(75vh)',
                    borderRadius: 16,
                    overflow: 'hidden',
                    boxShadow: '0 12px 48px rgba(0,0,0,0.45)',
                    background: 'rgba(18,18,18,0.6)',
                    backdropFilter: 'blur(2px)',
                    WebkitBackdropFilter: 'blur(2px)',

                    transform: visible ? 'translateY(0) translateZ(0)' : 'translateY(calc(100vh + 24px)) translateZ(0)',
                    transition: `transform ${durationMs}ms cubic-bezier(.22,.8,.36,1)`,

                    willChange: 'transform',
                    backfaceVisibility: 'hidden',

                    position: 'relative',

                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <div
                    style={{
                        position: 'relative',
                        flex: 1,
                        minHeight: 0,
                    }}
                >
                    <Canvas
                        camera={{position: [0, 0, 3.2], fov: 50}}
                        dpr={[1, 1]}
                        frameloop="demand"
                        gl={{antialias: false, powerPreference: 'low-power'}}
                        style={{imageRendering: 'pixelated'}}
                        onPointerDown={handleCanvasPointerDown}
                        onCreated={({gl, invalidate}) => {
                            invalidateRef.current = invalidate
                            canvasElRef.current = gl.domElement as HTMLCanvasElement

                            const onLost = (e: Event) => e.preventDefault()
                            const onRestored = () => {
                                invalidateRef.current?.()
                                requestAnimationFrame(recomputeCenter)
                            }
                            canvasElRef.current.addEventListener('webglcontextlost', onLost, false)
                            canvasElRef.current.addEventListener('webglcontextrestored', onRestored, false)

                            return () => {
                                canvasElRef.current?.removeEventListener('webglcontextlost', onLost, false)
                                canvasElRef.current?.removeEventListener('webglcontextrestored', onRestored, false)
                            }
                        }}
                    >
                        <ambientLight intensity={lightConfig.ambient}/>
                        <directionalLight
                            position={[2, 5, 7]}
                            intensity={lightConfig.mainDir}
                        />
                        {lightConfig.fillDir > 0 && (
                            <directionalLight
                                position={[-3, -4, -2]}
                                intensity={lightConfig.fillDir}
                            />
                        )}

                        <group rotation={renderState?.initialRotation ?? [0, 0, 0]}>
                            <group ref={contentRef} position={offset}>
                                {isInspectingMugFromFrame ? (
                                    <group rotation={[0, Math.PI, 0]}>
                                        <group rotation={[0, Math.PI, 0]}>
                                            <Mug
                                                position={[0, 0, 0]}
                                                rotation={[0, 0, 0]}
                                                color="#f3f3f3"
                                                outlineThickness={0.008}
                                                inspectDistance={0.5}
                                                inspectPixelSize={3}
                                                onInspect={() => {
                                                }}
                                                disablePointer={true}

                                                materialsById={mugMaterials}
                                            />
                                        </group>
                                    </group>
                                ) : isInspectingCardboardBox ? (
                                    <CardboardBoxPreview
                                        targetLift={boxOpenAmt}
                                        size={[0.28, 0.14, 0.28]}
                                        lidLip={0.028}
                                        lidWallT={0.003}
                                        lidClearance={0.002}
                                    />
                                ) : isInspectingSecretFile ? (
                                    <SecretFilePreview targetAngle={secretTarget}/>
                                ) : (
                                    <>
                                        {renderState?.kind === 'outlined' && (
                                            <Outlined
                                                geometry={(renderState as any).geometry}
                                                color={(renderState as any).color ?? '#808080'}
                                                outlineColor={(renderState as any).outlineColor ?? '#ffffff'}
                                                outlineScale={(renderState as any).outlineScale ?? 1.035}
                                                canInteract={false}
                                                disableOutline={(renderState as any).inspectDisableOutline}
                                            />
                                        )}

                                        {renderState?.kind === 'outlinedGroup' && (
                                            <>
                                                {(renderState as any).parts.map((p: any, i: number) => (
                                                    <Outlined
                                                        key={i}
                                                        geometry={p.geometry}
                                                        color={p.color ?? '#808080'}
                                                        outlineColor={p.outlineColor ?? '#ffffff'}
                                                        outlineScale={p.outlineScale ?? 1.035}
                                                        canInteract={false}
                                                        position={p.position}
                                                        rotation={p.rotation}
                                                        scale={p.scale}
                                                        textureUrl={p.textureUrl}
                                                        texturePixelated={p.texturePixelated}
                                                        metalness={p.metalness}
                                                        roughness={p.roughness}
                                                        transparent={p.transparent}
                                                        opacity={p.opacity}
                                                        depthWrite={p.depthWrite}
                                                        side={p.side}
                                                        disablePointer
                                                        disableOutline={(renderState as any).inspectDisableOutline}
                                                    />
                                                ))}
                                            </>
                                        )}

                                        {renderState &&
                                            renderState.kind !== 'outlined' &&
                                            renderState.kind !== 'outlinedGroup' && (
                                                <FramedPlane
                                                    width={(renderState as any).width}
                                                    height={(renderState as any).height}
                                                    color={(renderState as any).color ?? '#333'}
                                                    borderColor={(renderState as any).borderColor ?? '#fff'}
                                                    border={(renderState as any).border ?? 0.05}
                                                    doubleSide={(renderState as any).doubleSide ?? true}
                                                    canInteract={false}
                                                    textureUrl={(renderState as any).textureUrl}
                                                    textureFit={(renderState as any).textureFit}
                                                    texturePixelated={(renderState as any).texturePixelated}
                                                    textureZ={(renderState as any).textureZ}
                                                    frameDepthBias={false}
                                                />
                                            )}
                                    </>
                                )}
                            </group>
                        </group>

                        <RecenterOnce
                            contentRef={contentRef}
                            setOffset={(o) => setOffset(o)}
                            invalidate={() => invalidateRef.current?.()}
                            resetToken={renderState}
                            centerYOffset={puzzleYOffset}
                        />

                        <ResetControlsOnChange
                            resetToken={renderState}
                            controlsRef={controlsRef}
                            invalidate={() => invalidateRef.current?.()}
                            camPos={[0, 0, effectiveCamDist]}
                        />

                        <OrbitControls
                            ref={controlsRef}
                            enablePan={true}
                            mouseButtons={{
                                LEFT: THREE.MOUSE.ROTATE,
                                RIGHT: THREE.MOUSE.PAN,
                            }}
                            onChange={() => invalidateRef.current?.()}
                        />
                        {effectivePixelSize > 1 ? <PixelateNearestFX size={effectivePixelSize}/> : null}
                    </Canvas>

                    {!inspectControlsHintSeen && (
                        <div
                            style={{
                                position: 'absolute',
                                top: 4,
                                left: 4,
                                padding: '6px 10px',
                                borderRadius: 999,
                                color: '#858585',
                                fontSize: 12,
                                lineHeight: 1.4,
                                pointerEvents: 'none',
                                maxWidth: '60%',
                                WebkitBackdropFilter: 'blur(2px)',
                                fontStyle: 'italic',
                            }}
                        >
                            <div>
                                Left click and drag to rotate the {isPuzzleInspect ? 'puzzle' : 'evidence'}.
                            </div>
                            <div>Right click and drag to move it around.</div>
                        </div>
                    )}

                    {puzzle && (
                        <div
                            style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                bottom: 0,
                                padding: '16px 20px',
                                background:
                                    puzzleSolved || status === 'correct'
                                        ? 'rgba(0,128,0,0.22)'
                                        : status === 'incorrect'
                                            ? 'rgba(128,0,0,0.25)'
                                            : 'rgba(0,0,0,0.55)',
                                borderTop: '1px solid rgba(255,255,255,0.1)',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 10,
                                alignItems: 'flex-start',
                                backdropFilter: 'blur(2px)',
                            }}
                        >
                            <div
                                style={{
                                    flexBasis: '100%',
                                    marginBottom: 4,
                                    display: 'flex',
                                    alignItems: 'baseline',
                                    gap: 12,
                                }}
                            >
                                <div
                                    style={{
                                        flex: 1,
                                        color: '#ddd',
                                        fontSize: 16,
                                        whiteSpace: 'normal',
                                    }}
                                >
                                    {puzzle.prompt ?? 'Type your answer:'}
                                </div>

                                {puzzle.roomEvidenceHint && !puzzleSolved && (
                                    <div
                                        style={{
                                            fontSize: 13,
                                            color: 'rgba(255,255,255,0.65)',
                                            fontStyle: 'italic',
                                            whiteSpace: 'nowrap',
                                            textAlign: 'right',
                                        }}
                                    >
                                        Evidence can be found somewhere inside the room
                                    </div>
                                )}
                            </div>

                            {puzzleSolved ? (
                                <>
                                    <div
                                        style={{
                                            flexBasis: '100%',
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            gap: 8,
                                            alignItems: 'center',
                                        }}
                                    >
                                        <div
                                            style={{
                                                flex: 1,
                                                minWidth: 0,
                                                color: '#fff',
                                                fontSize: 16,
                                                padding: '8px 10px',
                                                background: 'rgba(255,255,255,0.06)',
                                                border: '1px solid rgba(255,255,255,0.12)',
                                                borderRadius: 8,
                                            }}
                                        >
                                            <strong>Solved answer:</strong>{' '}
                                            {puzzleSolvedAnswer || '(empty)'}
                                        </div>
                                        <div
                                            style={{
                                                minWidth: 90,
                                                textAlign: 'right',
                                                color: '#00d323',
                                                fontSize: 16,
                                            }}
                                        >
                                            {puzzle.feedback?.correct ?? 'Correct!'}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {(() => {
                                        const slotsRaw = puzzle.multipleAnswers ?? 1
                                        const slots = Math.min(Math.max(slotsRaw, 1), 4)

                                        const trimmed = answers.map((a) => a.trim())
                                        const allFilled =
                                            slots === 1
                                                ? !!trimmed[0]
                                                : trimmed.slice(0, slots).every((v) => v.length > 0)

                                        return (
                                            <div
                                                style={{
                                                    flexBasis: '100%',
                                                    display: 'flex',
                                                    flexWrap: 'wrap',
                                                    gap: 8,
                                                    alignItems: 'center',
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                        display: 'flex',
                                                        gap: 8,
                                                    }}
                                                >
                                                    {Array.from({length: slots}).map((_, idx) => (
                                                        <input
                                                            key={idx}
                                                            ref={(el) => {
                                                                inputRefs.current[idx] = el
                                                            }}
                                                            value={answers[idx] ?? ''}
                                                            onChange={(e) => {
                                                                const next = [...answers]
                                                                next[idx] = e.target.value
                                                                setAnswers(next)
                                                                setStatus('idle')
                                                            }}
                                                            onKeyDown={onKeyDown}
                                                            placeholder={
                                                                slots === 1
                                                                    ? 'Your answer...'
                                                                    : `Answer ${idx + 1}...`
                                                            }
                                                            style={{
                                                                flex: 1,
                                                                background: 'rgba(255,255,255,0.06)',
                                                                border: '1px solid rgba(255,255,255,0.12)',
                                                                color: '#fff',
                                                                padding: '8px 10px',
                                                                borderRadius: 8,
                                                                outline: 'none',
                                                                fontSize: 16,
                                                            }}
                                                        />
                                                    ))}
                                                </div>

                                                <button
                                                    onClick={submitAnswer}
                                                    disabled={!allFilled}
                                                    style={{
                                                        background: !allFilled
                                                            ? 'rgba(255,255,255,0.12)'
                                                            : '#fff',
                                                        color: !allFilled
                                                            ? 'rgba(255,255,255,0.55)'
                                                            : '#111',
                                                        border: 'none',
                                                        borderRadius: 8,
                                                        padding: '8px 12px',
                                                        cursor: !allFilled ? 'not-allowed' : 'pointer',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    Confirm
                                                </button>

                                                {status !== 'idle' && (
                                                    <div
                                                        style={{
                                                            minWidth: 90,
                                                            textAlign: 'right',
                                                            color: '#fff',
                                                            fontSize: 16,
                                                        }}
                                                    >
                                                        {status === 'correct' &&
                                                            (puzzle.feedback?.correct ?? 'Correct!')}
                                                        {status === 'incorrect' &&
                                                            (puzzle.feedback?.incorrect ?? 'Try again')}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })()}
                                </>
                            )}
                        </div>
                    )}

                    {isInspectingSecretFile && (
                        <div style={{position: 'absolute', top: 20, right: 20}}>
                            <HoverButton
                                onClick={() => {
                                    const opening = secretTarget === 0
                                    setSecretTarget(opening ? Math.PI : 0)
                                    if (renderState && onAction) {
                                        onAction(opening ? 'secret-open' : 'secret-close', renderState)
                                    }
                                }}
                                opening={secretTarget === 0}
                            />
                        </div>
                    )}

                    {isInspectingCardboardBox && (
                        <div style={{position: 'absolute', top: 20, right: 20}}>
                            <HoverButton
                                onClick={() => {
                                    setBoxOpenAmt(1)
                                    onAction?.('box-open', renderState!)
                                }}
                                opening={boxOpenAmt === 0}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
