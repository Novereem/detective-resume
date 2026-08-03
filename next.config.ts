import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default function nextConfig(phase: string) {
    const config: NextConfig = {
        distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
        output: "export",
        trailingSlash: true,
        images: {
            unoptimized: true,
        },
        eslint: {
            // WARNING: this skips ESLint in `next build`
            ignoreDuringBuilds: true,
        },
    };

    return withNextIntl(config);
}
