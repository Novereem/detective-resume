"use client";

import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type CoastalTheme = "light" | "dark";

const STORAGE_KEY = "coastal-theme";

type CoastalChromeProps = {
    homeLabel?: string;
};

const getInitialTheme = (): CoastalTheme => {
    const documentTheme = document.documentElement.dataset.coastalTheme;
    if (documentTheme === "light" || documentTheme === "dark") return documentTheme;

    try {
        const savedTheme = window.localStorage.getItem(STORAGE_KEY);
        if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
    } catch {
        // Storage can be unavailable in privacy-restricted browser contexts.
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export default function CoastalChrome({ homeLabel }: CoastalChromeProps) {
    const [theme, setTheme] = useState<CoastalTheme>("light");
    const [ready, setReady] = useState(false);

    useEffect(() => {
        setTheme(getInitialTheme());
        setReady(true);
    }, []);

    useEffect(() => {
        if (!ready) return;

        document.documentElement.dataset.coastalTheme = theme;
        try {
            window.localStorage.setItem(STORAGE_KEY, theme);
        } catch {
            // The selected theme still applies for the current page session.
        }

        window.dispatchEvent(new CustomEvent("coastal:theme-change", {
            detail: { theme },
        }));
    }, [ready, theme]);

    return (
        <header className={`coastal-chrome${homeLabel ? " coastal-chrome--with-home" : ""}`}>
            {homeLabel && (
                <Link className="coastal-button coastal-button--outline coastal-home-link" href="/">
                    {homeLabel}
                </Link>
            )}
            <div
                className="coastal-theme-switch"
                role="group"
                aria-label="Color theme"
                data-ready={ready}
            >
                <button
                    type="button"
                    className={theme === "light" ? "is-active" : ""}
                    aria-pressed={theme === "light"}
                    onClick={() => setTheme("light")}
                >
                    <Sun className="coastal-theme-switch__icon" aria-hidden="true" strokeWidth={1.8} />
                    Light
                </button>
                <span aria-hidden="true">/</span>
                <button
                    type="button"
                    className={theme === "dark" ? "is-active" : ""}
                    aria-pressed={theme === "dark"}
                    onClick={() => setTheme("dark")}
                >
                    <Moon className="coastal-theme-switch__icon" aria-hidden="true" strokeWidth={1.8} />
                    Dark
                </button>
            </div>
        </header>
    );
}
