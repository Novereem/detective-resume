import type { Metadata } from "next";
import CoastalLanding from "@/components/ResumeWebsite/CoastalLanding";

export const metadata: Metadata = {
    title: "Noah Overeem | Software Engineer & UI/UX Designer",
    description:
        "Explore Noah Overeem's quick résumé or enter an interactive detective-room portfolio experience.",
};

export default function Home() {
    return <CoastalLanding />;
}
