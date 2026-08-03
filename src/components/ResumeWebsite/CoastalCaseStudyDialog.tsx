"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import type { RefObject } from "react";
import CoastalProjectModal from "./CoastalProjectModal";

type CaseStudyFact = {
    label: string;
    value: string;
};

type CaseStudyMedia = {
    alt: string;
    caption?: string;
    src: string;
};

type CaseStudyNote = {
    body: string[];
    highlights?: string[];
    label: string;
    media?: CaseStudyMedia[];
    title: string;
};

type CoastalCaseStudyDialogProps = {
    onClose: () => void;
    open: boolean;
    triggerRef: RefObject<HTMLButtonElement | null>;
};

const quiddyTech = [
    "Flutter",
    "Laravel",
    "PostgreSQL",
    "Laravel Reverb",
    "GitLab CI/CD",
];

export default function CoastalCaseStudyDialog({
    onClose,
    open,
    triggerRef,
}: CoastalCaseStudyDialogProps) {
    const t = useTranslations("Resume.projects");
    const facts = t.raw("caseStudy.dialog.facts") as CaseStudyFact[];
    const notes = t.raw("caseStudy.dialog.notes") as CaseStudyNote[];
    const continuation = t.raw("caseStudy.dialog.continuation") as string[];

    return (
        <CoastalProjectModal
            open={open}
            onClose={onClose}
            closeLabel={t("close")}
            titleId="quiddy-case-study-title"
            descriptionId="quiddy-case-study-description"
            restoreFocusRef={triggerRef}
            sheetClassName="coastal-case-study-sheet"
        >
            <div className="coastal-case-study-sheet__scroll">
                <div className="coastal-case-study-sheet__stack">
                    <section className="coastal-note coastal-case-study-note coastal-case-study-note--hero">
                        <div>
                            <p className="coastal-index">{t("caseStudy.dialog.eyebrow")}</p>
                            <h2 id="quiddy-case-study-title">{t("caseStudy.dialog.title")}</h2>
                            <p
                                id="quiddy-case-study-description"
                                className="coastal-case-study-note__lede"
                            >
                                {t("caseStudy.dialog.intro")}
                            </p>
                        </div>

                        <dl className="coastal-case-study-note__facts">
                            {facts.map((fact) => (
                                <div key={fact.label}>
                                    <dt>{fact.label}</dt>
                                    <dd>{fact.value}</dd>
                                </div>
                            ))}
                        </dl>

                        <div
                            className="coastal-case-study-note__tech"
                            aria-label={t("caseStudy.technologyLabel")}
                        >
                            {quiddyTech.map((technology) => (
                                <span key={technology}>{technology}</span>
                            ))}
                        </div>
                    </section>

                    {notes.map((note, index) => (
                        <section
                            key={note.label}
                            className={`coastal-note coastal-case-study-note coastal-case-study-note--${index % 2 === 0 ? "left" : "right"}${note.media && note.media.length > 0 ? " coastal-case-study-note--with-media" : ""}`}
                        >
                            <div className="coastal-case-study-note__copy">
                                <p className="coastal-index">{note.label}</p>
                                <h3>{note.title}</h3>
                                <div className="coastal-case-study-note__body">
                                    {note.body.map((paragraph) => (
                                        <p key={paragraph}>{paragraph}</p>
                                    ))}
                                </div>

                                {note.highlights && (
                                    <ul className="coastal-case-study-note__highlights">
                                        {note.highlights.map((highlight) => (
                                            <li key={highlight}>{highlight}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {note.media && note.media.length > 0 && (
                                <div className="coastal-case-study-note__media">
                                    {note.media.map((media) => (
                                        <figure key={media.src}>
                                            <div className="coastal-case-study-note__image">
                                                <Image
                                                    src={media.src}
                                                    alt={media.alt}
                                                    fill
                                                    sizes="(min-width: 761px) 500px, 100vw"
                                                />
                                            </div>
                                            {media.caption && <figcaption>{media.caption}</figcaption>}
                                        </figure>
                                    ))}
                                </div>
                            )}
                        </section>
                    ))}

                    <section className="coastal-note coastal-case-study-note coastal-case-study-note--outcome">
                        <p className="coastal-index">{t("caseStudy.dialog.outcomeLabel")}</p>
                        <h3>{t("caseStudy.dialog.outcomeTitle")}</h3>
                        <p className="coastal-case-study-note__lede">
                            {t("caseStudy.dialog.outcomeBody")}
                        </p>
                        <div className="coastal-case-study-note__continuation">
                            <h4>{t("caseStudy.dialog.continuationLabel")}</h4>
                            <ul>
                                {continuation.map((item) => <li key={item}>{item}</li>)}
                            </ul>
                        </div>
                    </section>
                </div>
            </div>
        </CoastalProjectModal>
    );
}
