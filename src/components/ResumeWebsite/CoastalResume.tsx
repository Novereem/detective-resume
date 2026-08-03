"use client";

import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import EmailLink from "./EmailLink";
import CoastalCaseStudyDialog from "./CoastalCaseStudyDialog";
import CoastalCanvas from "./CoastalCanvas";
import CoastalChrome from "./CoastalChrome";
import CoastalProjectGallery from "./CoastalProjectGallery";
import CoastalStory from "./CoastalStory";

const technicalSkills = [
    "C# / .NET",
    "PHP / Laravel",
    "TypeScript / React",
    "React Native",
    "Flutter / Dart",
    "PostgreSQL / SQL",
    "Docker",
    "Git / GitHub",
    "GitLab CI/CD",
];

const softSkillBullets = ["softSkillBullet1", "softSkillBullet2", "softSkillBullet3", "softSkillBullet4"] as const;

const experienceGroups = [
    {
        labelKey: "internshipsHeading",
        entries: [
            { key: "ijsfontein", bullets: ["Bullet1", "Bullet2", "Bullet3"] },
            { key: "deventit", bullets: ["Bullet1", "Bullet2"] },
        ],
    },
    {
        labelKey: "partTimeHeading",
        entries: [
            { key: "aldi", bullets: ["Bullet1"] },
            { key: "sah", bullets: ["Bullet1"] },
        ],
    },
] as const;

const quiddyTech = ["Flutter", "Laravel", "PostgreSQL", "Laravel Reverb", "GitLab CI/CD"];

export default function CoastalResume() {
    const t = useTranslations("Resume");
    const [isCaseStudyOpen, setIsCaseStudyOpen] = useState(false);
    const caseStudyTriggerRef = useRef<HTMLButtonElement | null>(null);

    const labels = [
        t("nav.about"),
        t("nav.skills"),
        t("nav.projects"),
        t("projects.otherProjects.title"),
        t("nav.experience"),
        t("nav.education"),
        t("nav.contact"),
    ];

    return (
        <main className="coastal-site coastal-site--resume">
            <CoastalCanvas />
            <CoastalChrome homeLabel={t("nav.backToHomeShort")} />

            <CoastalStory
                labels={labels}
                ariaLabel="Quick résumé"
                previousSectionLabel={t("nav.previousSection")}
                nextSectionLabel={t("nav.nextSection")}
            >
                <div className="coastal-resume-section coastal-about">
                    <div>
                        <p className="coastal-index">01 / {t("about.heading")}</p>
                        <h2>{t("about.snapshotText")}</h2>
                    </div>
                    <div className="coastal-about__body">
                        <p>{t("about.body1")}</p>
                        <p>{t("about.body2")}</p>
                        <p>{t("about.body3")}</p>
                    </div>
                    <div className="coastal-profile">
                        <Image
                            src="/resume-images/posed.jpg"
                            alt={t("about.portraitAlt")}
                            fill
                            sizes="(max-width: 760px) 32vw, 224px"
                        />
                    </div>
                </div>

                <div className="coastal-resume-section">
                    <div className="coastal-section-heading">
                        <p className="coastal-index">02 / {t("skills.heading")}</p>
                        <h2>{t("skills.heading")}</h2>
                    </div>
                    <div className="coastal-skills-notes">
                        <article className="coastal-note coastal-skills-note coastal-skills-note--technical">
                            <p className="coastal-index">{t("skills.hardSkillsHeading")}</p>
                            <div className="coastal-skills coastal-skills--note">
                                {technicalSkills.map((skill) => <span key={skill}>{skill}</span>)}
                            </div>
                        </article>

                        <article className="coastal-note coastal-skills-note coastal-skills-note--process">
                            <p className="coastal-index">{t("skills.softSkillsHeading")}</p>
                            <ul className="coastal-list coastal-skills-note__bullets">
                                {softSkillBullets.map((bullet) => (
                                    <li key={bullet}>{t(`skills.${bullet}`)}</li>
                                ))}
                            </ul>
                        </article>
                    </div>
                </div>

                <div className="coastal-resume-section coastal-project-showcase">
                    <div className="coastal-section-heading">
                        <p className="coastal-index">03 / {t("projects.caseStudy.label")}</p>
                        <h2>{t("projects.sectionTitle")}</h2>
                    </div>
                    <article className="coastal-note coastal-case-study">
                        <div className="coastal-case-study__intro">
                            <p className="coastal-index">{t("projects.caseStudy.label")}</p>
                            <p>{t("projects.caseStudy.summary")}</p>
                            <div className="coastal-case-study__facts">
                                <div>
                                    <h4>{t("projects.caseStudy.scopeLabel")}</h4>
                                    <p>{t("projects.caseStudy.scopeBody")}</p>
                                </div>
                                <div>
                                    <h4>{t("projects.caseStudy.goalLabel")}</h4>
                                    <p>{t("projects.caseStudy.goalBody")}</p>
                                </div>
                            </div>
                        </div>
                        <div className="coastal-case-study__footer">
                            <div className="coastal-case-study__tags" aria-label={t("projects.caseStudy.technologyLabel")}>
                                {quiddyTech.map((technology) => <span key={technology}>{technology}</span>)}
                            </div>
                            <button
                                ref={caseStudyTriggerRef}
                                type="button"
                                className="coastal-button coastal-button--outline coastal-case-study__button"
                                aria-haspopup="dialog"
                                onClick={() => setIsCaseStudyOpen(true)}
                            >
                                {t("projects.caseStudy.openCaseStudyCta")}
                            </button>
                        </div>
                        <div className="coastal-case-study__details">
                            <section>
                                <h4>{t("projects.caseStudy.challengeLabel")}</h4>
                                <p>{t("projects.caseStudy.challengeBody")}</p>
                            </section>
                            <section>
                                <h4>{t("projects.caseStudy.contributionLabel")}</h4>
                                <p>{t("projects.caseStudy.contributionBody")}</p>
                            </section>
                            <section>
                                <h4>{t("projects.caseStudy.deliveryLabel")}</h4>
                                <p>{t("projects.caseStudy.deliveryBody")}</p>
                            </section>
                        </div>
                    </article>
                    <CoastalCaseStudyDialog
                        open={isCaseStudyOpen}
                        onClose={() => setIsCaseStudyOpen(false)}
                        triggerRef={caseStudyTriggerRef}
                    />
                </div>

                <div className="coastal-resume-section coastal-other-projects">
                    <div className="coastal-section-heading">
                        <p className="coastal-index">04 / {t("projects.otherProjects.label")}</p>
                        <h2>{t("projects.otherProjects.title")}</h2>
                    </div>
                    <CoastalProjectGallery />
                </div>

                <div className="coastal-resume-section">
                    <div className="coastal-section-heading">
                        <p className="coastal-index">05 / {t("nav.experience")}</p>
                        <h2>{t("experience.heading")}</h2>
                    </div>
                    <div className="coastal-experience-groups">
                        {experienceGroups.map((group) => (
                            <article key={group.labelKey} className="coastal-note coastal-experience-note">
                                <p className="coastal-index">{t(`experience.${group.labelKey}`)}</p>
                                <div className="coastal-experience-note__entries">
                                    {group.entries.map((entry) => (
                                        <section key={entry.key} className="coastal-experience-entry">
                                            <span>{t(`experience.${entry.key}Period`)}</span>
                                            <h4>{t(`experience.${entry.key}Title`)}</h4>
                                            <p>{t(`experience.${entry.key}Subtitle`)}</p>
                                            <ul>
                                                {entry.bullets.map((bullet) => (
                                                    <li key={bullet}>{t(`experience.${entry.key}${bullet}`)}</li>
                                                ))}
                                            </ul>
                                        </section>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>
                </div>

                <div className="coastal-resume-section">
                    <div className="coastal-section-heading">
                        <p className="coastal-index">06 / {t("nav.education")}</p>
                        <h2>{t("education.heading")}</h2>
                    </div>
                    <div className="coastal-timeline coastal-timeline--education">
                        <article>
                            <span>{t("education.fontysPeriod")}</span>
                            <h3>{t("education.fontysTitle")}</h3>
                            <p>{t("education.fontysSubtitle")}</p>
                            <ul>
                                <li>{t("education.fontysBullet1")}</li>
                                <li>{t("education.fontysBullet2")}</li>
                            </ul>
                        </article>
                        <article>
                            <span>{t("education.havoPeriod")}</span>
                            <h3>{t("education.havoTitle")}</h3>
                            <p>{t("education.havoSubtitle")}</p>
                            <ul><li>{t("education.havoBullet1")}</li></ul>
                        </article>
                    </div>
                </div>

                <div className="coastal-resume-section coastal-contact">
                    <p className="coastal-index">07 / {t("contact.heading")}</p>
                    <h2>{t("contact.title")}</h2>
                    <article className="coastal-note coastal-contact-note">
                        <div className="coastal-contact-note__copy">
                            <p>{t("contact.body1")}</p>
                            <p>{t("contact.body2")}</p>
                        </div>
                        <div className="coastal-actions">
                            <EmailLink className="coastal-button coastal-button--primary">{t("contact.emailCta")}</EmailLink>
                            <Link className="coastal-button coastal-button--plain" href="https://www.linkedin.com/in/noah-overeem-2028231b5" target="_blank" rel="noreferrer">
                                {t("contact.linkedinLabel")} <ExternalLink className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />
                            </Link>
                            <Link className="coastal-button coastal-button--plain" href="https://www.github.com/Novereem/" target="_blank" rel="noreferrer">
                                {t("contact.githubLabel")} <ExternalLink className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />
                            </Link>
                        </div>
                    </article>
                </div>
            </CoastalStory>
        </main>
    );
}
