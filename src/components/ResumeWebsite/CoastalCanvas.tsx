"use client";

import { useEffect, useRef } from "react";

export default function CoastalCanvas() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const desktopPresentation = window.matchMedia("(min-width: 761px)");
        let seaFill = "";
        let seaLine = "";
        let lineRgb = "";
        type OrbColor = [number, number, number];
        type OrbPresentation = { color: OrbColor; moon: number };
        let orbTransitionFrom: OrbPresentation = { color: [246, 133, 97], moon: 0 };
        let orbTransitionTo: OrbPresentation = { color: [246, 133, 97], moon: 0 };
        let orbTransitionStarted = Number.NEGATIVE_INFINITY;
        const orbTransitionDuration = 360;

        const clampUnit = (value: number) => Math.max(0, Math.min(1, value));
        const easeInOutCubic = (progress: number) => progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        const parseHexColor = (value: string, fallback: OrbColor): OrbColor => {
            const match = value.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
            if (!match) return fallback;
            return [
                Number.parseInt(match[1], 16),
                Number.parseInt(match[2], 16),
                Number.parseInt(match[3], 16),
            ];
        };
        const interpolate = (start: number, end: number, progress: number) =>
            start + (end - start) * progress;
        const orbPresentationAt = (now: number): OrbPresentation => {
            const linearProgress = clampUnit((now - orbTransitionStarted) / orbTransitionDuration);
            const progress = easeInOutCubic(linearProgress);
            return {
                color: [
                    interpolate(orbTransitionFrom.color[0], orbTransitionTo.color[0], progress),
                    interpolate(orbTransitionFrom.color[1], orbTransitionTo.color[1], progress),
                    interpolate(orbTransitionFrom.color[2], orbTransitionTo.color[2], progress),
                ],
                moon: interpolate(orbTransitionFrom.moon, orbTransitionTo.moon, progress),
            };
        };
        const readTheme = (transition = false) => {
            const theme = getComputedStyle(canvas);
            const nextOrb = theme.getPropertyValue("--coastal-orb").trim();
            const nextOrbMode = theme.getPropertyValue("--coastal-orb-mode").trim() || "sun";
            const nextPresentation: OrbPresentation = {
                color: parseHexColor(nextOrb, orbTransitionTo.color),
                moon: nextOrbMode === "moon" ? 1 : 0,
            };

            seaFill = theme.getPropertyValue("--coastal-sea-fill").trim();
            seaLine = theme.getPropertyValue("--coastal-sea-line").trim();
            lineRgb = theme.getPropertyValue("--coastal-line-rgb").trim();

            if (transition && !reducedMotion.matches) {
                const now = performance.now();
                orbTransitionFrom = orbPresentationAt(now);
                orbTransitionTo = nextPresentation;
                orbTransitionStarted = now;
            } else {
                orbTransitionFrom = nextPresentation;
                orbTransitionTo = nextPresentation;
                orbTransitionStarted = Number.NEGATIVE_INFINITY;
            }
        };
        readTheme();
        const randomBetween = (minimum: number, maximum: number) =>
            minimum + Math.random() * (maximum - minimum);
        const windLines = Array.from({ length: 9 }, () => ({
            y: randomBetween(0.08, 0.68),
            start: Math.random(),
            length: randomBetween(0.13, 0.3),
            speed: randomBetween(12, 38),
            amplitude: randomBetween(5, 19),
            opacity: randomBetween(0.09, 0.18),
            bob: randomBetween(3, 13),
            bobSpeed: randomBetween(0.16, 0.62),
            phase: randomBetween(0, Math.PI * 2),
            gustResponse: randomBetween(0.82, 1.18),
        }));
        const seaLines = Array.from({ length: 4 }, (_, index) => ({
            amplitude: randomBetween(3.5, 6.5),
            frequency: randomBetween(0.012, 0.022),
            phase: randomBetween(0, Math.PI * 2),
            speed: 0.22 + index * 0.24 + randomBetween(0, 0.025),
        }));
        let frame = 0;
        let width = 0;
        let height = 0;
        let previousFrameTime = performance.now();
        let gustSpeed = 0;
        let gustTarget = 0;
        let gustOffset = 0;
        let gustUntil = 0;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const windPath = (line: (typeof windLines)[number], time: number) => {
            const length = width * line.length;
            const cycle = width + length * 2;
            const scrollGust = desktopPresentation.matches ? gustOffset : 0;
            const travel = line.start * cycle + time * line.speed + scrollGust * line.gustResponse;
            const x = ((travel % cycle + cycle) % cycle) - length;
            const y = height * line.y + Math.sin(time * line.bobSpeed + line.phase) * line.bob;
            context.beginPath();
            context.moveTo(x, y);
            context.bezierCurveTo(
                x + length * 0.24,
                y - line.amplitude,
                x + length * 0.58,
                y + line.amplitude,
                x + length,
                y,
            );
            context.strokeStyle = `rgba(${lineRgb}, ${line.opacity})`;
            context.lineWidth = 1.25;
            context.lineCap = "round";
            context.stroke();
        };

        const bird = (x: number, y: number, size: number, wingPhase: number) => {
            const lift = size * (0.34 + Math.sin(wingPhase) * 0.08);
            context.beginPath();
            context.moveTo(x - size, y);
            context.quadraticCurveTo(x - size * 0.55, y - lift, x, y);
            context.quadraticCurveTo(x + size * 0.55, y - lift, x + size, y);
            context.strokeStyle = seaLine;
            context.lineWidth = 1.5;
            context.lineCap = "round";
            context.stroke();
        };

        const celestialBody = (
            x: number,
            y: number,
            radius: number,
            presentation: OrbPresentation,
        ) => {
            context.save();
            const [red, green, blue] = presentation.color;
            context.fillStyle = `rgb(${Math.round(red)}, ${Math.round(green)}, ${Math.round(blue)})`;
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fill();

            if (presentation.moon > 0) {
                // Move one transparent cutout into the same orb instead of
                // cross-fading two complete shapes. This prevents a dark disk
                // from appearing while the sun and moon overlap.
                const cutoutX = x + interpolate(-1.84, -0.38, presentation.moon) * radius;
                context.globalCompositeOperation = "destination-out";
                context.beginPath();
                context.arc(
                    cutoutX,
                    y - radius * 0.2,
                    radius * 0.82,
                    0,
                    Math.PI * 2,
                );
                context.fill();
            }
            context.restore();
        };

        const draw = (now: number) => {
            context.clearRect(0, 0, width, height);
            const time = reducedMotion.matches ? 0 : now / 1000;
            const deltaTime = Math.min(0.05, Math.max(0, (now - previousFrameTime) / 1000));
            previousFrameTime = now;

            if (!reducedMotion.matches) {
                if (now > gustUntil) gustTarget = 0;
                const response = gustTarget === 0 ? 3.2 : 7.5;
                gustSpeed += (gustTarget - gustSpeed) * (1 - Math.exp(-deltaTime * response));
                gustOffset += gustSpeed * deltaTime;
            }

            for (const line of windLines) {
                windPath(line, time);
            }

            const waterTop = height * 0.8;
            context.fillStyle = seaFill;
            context.beginPath();
            context.moveTo(0, height);
            context.lineTo(0, waterTop);
            for (let x = 0; x <= width + 24; x += 24) {
                context.lineTo(x, waterTop + Math.sin(x * 0.018 + time * 0.75) * 6);
            }
            context.lineTo(width, height);
            context.closePath();
            context.fill();

            context.strokeStyle = seaLine;
            context.lineWidth = 1.4;
            for (let wave = 0; wave < seaLines.length; wave += 1) {
                const line = seaLines[wave];
                context.beginPath();
                for (let x = -30; x <= width + 30; x += 20) {
                    const y =
                        waterTop +
                        18 +
                        wave * 26 +
                        Math.sin(x * line.frequency + time * line.speed + line.phase) * line.amplitude +
                        Math.sin(x * line.frequency * 0.43 - time * line.speed * 0.31 + line.phase) * line.amplitude * 0.28;
                    if (x === -30) context.moveTo(x, y);
                    else context.lineTo(x, y);
                }
                context.stroke();
            }

            const orbX = width * 0.82;
            const orbY = height * 0.352;
            const orbRadius = Math.max(10, Math.min(18, width * 0.0105));
            celestialBody(
                orbX,
                orbY,
                orbRadius,
                orbPresentationAt(now),
            );

            const flockCycle = width + 400;
            const flockTravel = time * 18 + width * 0.58 + (desktopPresentation.matches ? gustOffset * 0.42 : 0);
            const flockX = reducedMotion.matches
                ? width * 0.58
                : ((flockTravel % flockCycle + flockCycle) % flockCycle) - 200;
            bird(flockX, height * 0.2, 20, time * 3.2);
            bird(flockX - 58, height * 0.255, 15, time * 3.2 + 1.1);
            bird(flockX + 72, height * 0.29, 17, time * 3.2 + 2.2);

            if (!reducedMotion.matches) frame = requestAnimationFrame(draw);
        };

        resize();
        const onWindGust = (event: Event) => {
            if (reducedMotion.matches || !desktopPresentation.matches) return;
            const detail = (event as CustomEvent<{ direction?: number; intensity?: number }>).detail;
            const direction = Math.sign(detail?.direction ?? 0);
            if (!direction) return;
            const intensity = Math.max(0.35, Math.min(1, detail?.intensity ?? 1));
            gustTarget = direction * (105 + intensity * 90);
            gustUntil = performance.now() + 380;
        };
        const onPresentationChange = () => {
            if (desktopPresentation.matches) return;
            gustSpeed = 0;
            gustTarget = 0;
            gustOffset = 0;
            gustUntil = 0;
        };
        const onThemeChange = () => {
            readTheme(true);
            if (reducedMotion.matches) draw(performance.now());
        };
        window.addEventListener("resize", resize);
        window.addEventListener("coastal:wind-gust", onWindGust);
        window.addEventListener("coastal:theme-change", onThemeChange);
        desktopPresentation.addEventListener("change", onPresentationChange);
        frame = requestAnimationFrame(draw);

        return () => {
            window.removeEventListener("resize", resize);
            window.removeEventListener("coastal:wind-gust", onWindGust);
            window.removeEventListener("coastal:theme-change", onThemeChange);
            desktopPresentation.removeEventListener("change", onPresentationChange);
            cancelAnimationFrame(frame);
        };
    }, []);

    return <canvas ref={canvasRef} className="coastal-canvas" aria-hidden="true" />;
}
