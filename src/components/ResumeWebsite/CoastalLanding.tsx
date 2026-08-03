"use client";

import Link from "next/link";
import { ArrowRight, Download, ExternalLink } from "lucide-react";
import CoastalCanvas from "./CoastalCanvas";
import CoastalChrome from "./CoastalChrome";
import CoastalStory from "./CoastalStory";

export default function CoastalLanding() {
    return (
        <main className="coastal-site coastal-site--home">
            <CoastalCanvas />
            <CoastalChrome />

            <CoastalStory
                labels={["Introduction", "Choose a route"]}
                ariaLabel="Portfolio introduction"
                previousSectionLabel="Previous section"
                nextSectionLabel="Next section"
            >
                <div className="coastal-hero coastal-hero--landing">
                    <p className="coastal-kicker">Software engineer / UX-minded builder</p>
                    <h1>
                        Noah <span>Overeem</span>
                    </h1>
                    <p className="coastal-lede">
                        I am a product-minded software engineer who combines development, UX and research to make complicated systems understandable, maintainable and useful to real people. I take projects from the first questions and user flows through to tested code, safe deployment and a clear handover.
                    </p>
                    <div className="coastal-actions">
                        <Link className="coastal-button coastal-button--primary" href="/en/resume">
                            View my resume <ArrowRight className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />
                        </Link>
                        <a className="coastal-button coastal-button--outline" href="/noah-overeem-cv.pdf" download>
                            Download CV <Download className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />
                        </a>
                        <a className="coastal-button coastal-button--plain" href="mailto:noovereem@gmail.com">
                            noovereem@gmail.com
                        </a>
                    </div>
                </div>

                <div className="coastal-route-pair">
                    <div className="coastal-note coastal-feature coastal-feature--quick">
                        <p className="coastal-index">01 / The direct route</p>
                        <h2>Here for the essentials?<br />Take the quick current.</h2>
                        <p>
                            A concise overview of my experience, skills and selected work, available in English and Dutch. Everything needed for a first impression, without the detour.
                        </p>
                        <div className="coastal-actions">
                            <Link className="coastal-button coastal-button--outline" href="/en/resume">
                                English resume
                            </Link>
                            <Link className="coastal-button coastal-button--outline" href="/nl/resume">
                                Nederlands cv
                            </Link>
                        </div>
                    </div>

                    <div className="coastal-note coastal-feature coastal-feature--detective">
                        <p className="coastal-index">02 / The scenic route</p>
                        <h2>Curious?<br />Follow the clues.</h2>
                        <p>
                            Step into a 3D detective room and piece together my projects, interests and approach through objects and small puzzles.
                        </p>
                        <div className="coastal-actions">
                            <Link className="coastal-button coastal-button--primary" href="https://noahovereem.nl/detective-room">
                                Enter the detective room <span aria-hidden="true">→</span>
                            </Link>
                            <a className="coastal-button coastal-button--plain" href="https://github.com/Novereem/detective-resume" target="_blank" rel="noreferrer">
                                View the code on GitHub <ExternalLink className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />
                            </a>
                        </div>
                    </div>
                </div>
            </CoastalStory>
        </main>
    );
}
