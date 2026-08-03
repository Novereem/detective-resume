"use client";

import { Children, type ReactNode, useEffect, useRef, useState } from "react";

type Props = {
    children: ReactNode;
    labels: string[];
    ariaLabel: string;
    previousSectionLabel?: string;
    nextSectionLabel?: string;
};

export default function CoastalStory({
    children,
    labels,
    ariaLabel,
    previousSectionLabel = "Previous section",
    nextSectionLabel = "Next section",
}: Props) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const items = Children.toArray(children);

    useEffect(() => {
        const scroller = scrollerRef.current;
        if (!scroller) return;
        const desktopPresentation = window.matchMedia("(min-width: 761px)");
        let animationFrame = 0;
        let wheelLocked = false;
        let wheelUnlockTimer = 0;
        let lastScrollTop = scroller.scrollTop;
        let lastWindAt = 0;
        const panels = Array.from(scroller.querySelectorAll<HTMLElement>(".coastal-panel"));
        const pushWind = (direction: number, intensity = 1) => {
            if (!desktopPresentation.matches) return;
            window.dispatchEvent(new CustomEvent("coastal:wind-gust", {
                detail: { direction, intensity },
            }));
        };
        const update = () => {
            let next: number;

            if (desktopPresentation.matches) {
                next = Math.round(scroller.scrollTop / scroller.clientHeight);
            } else {
                const marker = scroller.scrollTop + scroller.clientHeight * 0.42;
                const containingPanel = panels.findIndex((panel) => (
                    marker >= panel.offsetTop && marker < panel.offsetTop + panel.offsetHeight
                ));

                next = containingPanel >= 0
                    ? containingPanel
                    : panels.reduce((closest, panel, index) => (
                        panel.offsetTop <= marker ? index : closest
                    ), 0);
            }

            next = Math.max(0, Math.min(items.length - 1, next));
            setActive(next);
        };
        const onScroll = () => {
            const nextScrollTop = scroller.scrollTop;
            const delta = nextScrollTop - lastScrollTop;
            const now = performance.now();
            if (Math.abs(delta) > 0.5 && now - lastWindAt > 70) {
                pushWind(delta > 0 ? -1 : 1, Math.min(1, 0.35 + Math.abs(delta) / 18));
                lastWindAt = now;
            }
            lastScrollTop = nextScrollTop;
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(update);
        };
        const onWheel = (event: WheelEvent) => {
            if (!desktopPresentation.matches) return;
            if (Math.abs(event.deltaY) < 4 || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
            event.preventDefault();
            if (wheelLocked) return;

            const current = Math.round(scroller.scrollTop / scroller.clientHeight);
            const direction = event.deltaY > 0 ? 1 : -1;
            const next = Math.max(0, Math.min(items.length - 1, current + direction));
            if (next === current) return;

            pushWind(direction > 0 ? -1 : 1);
            lastWindAt = performance.now();
            wheelLocked = true;
            scroller.scrollTo({ top: next * scroller.clientHeight, behavior: "smooth" });
            wheelUnlockTimer = window.setTimeout(() => {
                wheelLocked = false;
            }, 760);
        };
        const stage = scroller.querySelector<HTMLElement>(".coastal-story__stage");
        const resizeObserver = new ResizeObserver(() => {
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(update);
        });
        if (stage) resizeObserver.observe(stage);

        scroller.addEventListener("scroll", onScroll, { passive: true });
        scroller.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("resize", update);
        desktopPresentation.addEventListener("change", update);
        update();
        return () => {
            scroller.removeEventListener("scroll", onScroll);
            scroller.removeEventListener("wheel", onWheel);
            window.removeEventListener("resize", update);
            desktopPresentation.removeEventListener("change", update);
            resizeObserver.disconnect();
            cancelAnimationFrame(animationFrame);
            window.clearTimeout(wheelUnlockTimer);
        };
    }, [items.length]);

    const goTo = (index: number) => {
        const scroller = scrollerRef.current;
        if (!scroller) return;
        if (index !== active && window.matchMedia("(min-width: 761px)").matches) {
            window.dispatchEvent(new CustomEvent("coastal:wind-gust", {
                detail: { direction: index > active ? -1 : 1, intensity: 1 },
            }));
        }
        const desktopPresentation = window.matchMedia("(min-width: 761px)").matches;
        const panels = scroller.querySelectorAll<HTMLElement>(".coastal-panel");
        const top = desktopPresentation
            ? index * scroller.clientHeight
            : panels[index]?.offsetTop ?? index * scroller.clientHeight;
        scroller.scrollTo({ top, behavior: "smooth" });
    };

    return (
        <div ref={scrollerRef} className="coastal-story" aria-label={ariaLabel}>
            <div className="coastal-story__stage">
                {items.map((item, index) => (
                    <section
                        className="coastal-panel"
                        aria-hidden={active !== index}
                        data-position={index < active ? "past" : index > active ? "future" : "active"}
                        key={labels[index] ?? index}
                    >
                        <div className="coastal-panel__content">{item}</div>
                    </section>
                ))}
            </div>

            <div className="coastal-story__track" aria-hidden="true">
                {items.map((_, index) => (
                    <div className="coastal-story__step" key={labels[index] ?? index} />
                ))}
            </div>

            <nav className="coastal-progress" aria-label={`${ariaLabel} sections`}>
                <span className="coastal-progress__count">
                    {String(active + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                </span>
                <div className="coastal-progress__dots">
                    {labels.map((label, index) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => goTo(index)}
                            className={active === index ? "is-active" : ""}
                            data-label={label}
                            aria-label={`Go to ${label}`}
                            aria-current={active === index ? "step" : undefined}
                        />
                    ))}
                </div>
                <span className="coastal-progress__label">{labels[active]}</span>
            </nav>

            {active > 0 && (
                <button
                    type="button"
                    className="coastal-section-arrow coastal-section-arrow--previous"
                    onClick={() => goTo(active - 1)}
                    aria-label={`${previousSectionLabel}: ${labels[active - 1]}`}
                >
                    <span aria-hidden="true" />
                </button>
            )}
            {active < items.length - 1 && (
                <button
                    type="button"
                    className="coastal-section-arrow coastal-section-arrow--next"
                    onClick={() => goTo(active + 1)}
                    aria-label={`${nextSectionLabel}: ${labels[active + 1]}`}
                >
                    <span aria-hidden="true" />
                </button>
            )}
        </div>
    );
}
