import "./globals.css";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const title = "Noah Overeem | Software Engineer & UI/UX Designer";
const themeInitializationScript = `
    (function () {
        try {
            var saved = localStorage.getItem("coastal-theme");
            var theme = saved === "light" || saved === "dark"
                ? saved
                : (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
            document.documentElement.dataset.coastalTheme = theme;
        } catch (error) {
            document.documentElement.dataset.coastalTheme = "light";
        }
    })();
`;
const description = "A coastal one-page portfolio with a quick résumé and an interactive detective-room experience.";

export const metadata: Metadata = {
    metadataBase: new URL("https://portfolio.invalid"),
    title,
    description,
    icons: {
        icon: [
            { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
            { url: "/favicon.png", sizes: "512x512", type: "image/png" },
        ],
        apple: [
            { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
        ],
    },
    openGraph: {
        title,
        description,
        type: "website",
        images: [{ url: "/og.png", width: 1732, height: 909, alt: title }],
    },
    twitter: {
        card: "summary_large_image",
        title,
        description,
        images: ["/og.png"],
    },
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInitializationScript }} />
            </head>
            <body className="antialiased" suppressHydrationWarning>
                <Analytics />
                {children}
                <SpeedInsights />
            </body>
        </html>
    );
}
