"use client";

import { X } from "lucide-react";
import {
    type ReactNode,
    type RefObject,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";

type ModalPhase = "hidden" | "entering" | "visible" | "exiting";

type CoastalProjectModalProps = {
    children: ReactNode;
    closeLabel: string;
    descriptionId?: string;
    onClose: () => void;
    onExited?: () => void;
    open: boolean;
    restoreFocusRef?: RefObject<HTMLElement | null>;
    sheetClassName?: string;
    titleId: string;
};

const CLOSE_DURATION_MS = 480;

export default function CoastalProjectModal({
    children,
    closeLabel,
    descriptionId,
    onClose,
    onExited,
    open,
    restoreFocusRef,
    sheetClassName = "coastal-note",
    titleId,
}: CoastalProjectModalProps) {
    const [mounted, setMounted] = useState(false);
    const [phase, setPhase] = useState<ModalPhase>("hidden");
    const closeButtonRef = useRef<HTMLButtonElement | null>(null);
    const sheetRef = useRef<HTMLElement | null>(null);
    const isVisible = phase === "visible";

    useEffect(() => setMounted(true), []);

    useEffect(() => {
        if (open && phase === "hidden") {
            setPhase("entering");
        } else if (!open && phase !== "hidden" && phase !== "exiting") {
            setPhase("exiting");
        }
    }, [open, phase]);

    useEffect(() => {
        if (phase === "entering") {
            let secondFrame = 0;
            const firstFrame = window.requestAnimationFrame(() => {
                secondFrame = window.requestAnimationFrame(() => setPhase("visible"));
            });

            return () => {
                window.cancelAnimationFrame(firstFrame);
                window.cancelAnimationFrame(secondFrame);
            };
        }

        if (phase === "exiting") {
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const timeout = window.setTimeout(() => {
                setPhase("hidden");
                onExited?.();
                window.requestAnimationFrame(() => {
                    restoreFocusRef?.current?.focus({ preventScroll: true });
                });
            }, reduceMotion ? 10 : CLOSE_DURATION_MS);

            return () => window.clearTimeout(timeout);
        }
    }, [onExited, phase, restoreFocusRef]);

    useEffect(() => {
        if (phase === "hidden") return;

        const story = document.querySelector<HTMLElement>(".coastal-story");
        const previousStoryOverflow = story?.style.overflowY ?? "";
        const previousBodyOverflow = document.body.style.overflow;

        if (story) story.style.overflowY = "hidden";
        document.body.style.overflow = "hidden";

        return () => {
            if (story) story.style.overflowY = previousStoryOverflow;
            document.body.style.overflow = previousBodyOverflow;
        };
    }, [phase]);

    const requestClose = useCallback(() => {
        if (phase !== "exiting" && phase !== "hidden") onClose();
    }, [onClose, phase]);

    useEffect(() => {
        if (!isVisible) return;

        closeButtonRef.current?.focus({ preventScroll: true });

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                requestClose();
                return;
            }

            if (event.key !== "Tab" || !sheetRef.current) return;

            const focusable = Array.from(
                sheetRef.current.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            );
            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isVisible, requestClose]);

    if (!mounted || phase === "hidden") return null;

    const portalTarget = document.querySelector<HTMLElement>(".coastal-site") ?? document.body;

    return createPortal(
        <div
            className={`coastal-project-modal${isVisible ? " is-visible" : ""}`}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) requestClose();
            }}
        >
            <article
                ref={sheetRef}
                className={`coastal-project-sheet ${sheetClassName}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
            >
                <button
                    ref={closeButtonRef}
                    type="button"
                    className="coastal-button coastal-button--plain coastal-project-sheet__close"
                    onClick={requestClose}
                >
                    {closeLabel}
                    <X className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />
                </button>
                {children}
            </article>
        </div>,
        portalTarget
    );
}
