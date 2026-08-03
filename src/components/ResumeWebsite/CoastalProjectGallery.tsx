"use client";

import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { featuredProjects, type ProjectId } from "./projects-data";
import CoastalProjectModal from "./CoastalProjectModal";

const isExternalHref = (href: string) => href.startsWith("http");

export default function CoastalProjectGallery() {
    const t = useTranslations("Resume.projects");
    const [activeId, setActiveId] = useState<ProjectId | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement | null>(null);

    const activeProject = featuredProjects.find((project) => project.id === activeId) ?? null;

    const openProject = (projectId: ProjectId, trigger: HTMLButtonElement) => {
        triggerRef.current = trigger;
        setActiveId(projectId);
        setIsOpen(true);
    };

    return (
        <>
            <div className="coastal-project-grid coastal-project-grid--summaries">
                {featuredProjects.map((project, index) => {
                    const itemKey = `items.${project.id}`;
                    const period = t(`${itemKey}.period`);

                    return (
                        <article key={project.id} className="coastal-project-summary-card">
                            <div className="coastal-project-summary-card__content">
                                <div className="coastal-project-summary-card__heading">
                                    <span className="coastal-project__number">0{index + 1}</span>
                                    <time>{period}</time>
                                </div>
                                <h3>{t(`${itemKey}.title`)}</h3>
                                <p className="coastal-project-summary-card__role">{t(`${itemKey}.role`)}</p>
                                <p className="coastal-project-summary-card__tagline">{t(`${itemKey}.tagline`)}</p>
                                <div className="coastal-project-summary-card__footer">
                                    <div className="coastal-project-summary-card__tech" aria-label={project.tech.join(", ")}>
                                        {project.tech.slice(0, 3).map((technology) => (
                                            <span key={technology}>{technology}</span>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        className="coastal-button coastal-button--outline coastal-project-view-button"
                                        onClick={(event) => openProject(project.id, event.currentTarget)}
                                    >
                                        {t("viewDetailsCta")}
                                    </button>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>

            {activeProject && (
                <CoastalProjectModal
                    open={isOpen}
                    onClose={() => setIsOpen(false)}
                    onExited={() => setActiveId(null)}
                    closeLabel={t("close")}
                    titleId="coastal-project-sheet-title"
                    descriptionId="coastal-project-sheet-description"
                    restoreFocusRef={triggerRef}
                >
                    <div className="coastal-project-sheet__image">
                        <Image
                            src={activeProject.detailImage}
                            alt={t(`items.${activeProject.id}.title`)}
                            fill
                            sizes="(min-width: 761px) 440px, 1px"
                            className="coastal-project-image"
                        />
                    </div>

                    <div className="coastal-project-sheet__content">
                        <p className="coastal-index">
                            {t(`items.${activeProject.id}.role`)}
                            {` / ${t(`items.${activeProject.id}.period`)}`}
                        </p>
                        <h2 id="coastal-project-sheet-title">{t(`items.${activeProject.id}.title`)}</h2>
                        <p id="coastal-project-sheet-description" className="coastal-project-sheet__tagline">
                            {t(`items.${activeProject.id}.tagline`)}
                        </p>

                        <div className="coastal-project-sheet__details">
                            {(t.raw(`items.${activeProject.id}.detailBody`) as string[]).map((paragraph) => (
                                <p key={paragraph}>{paragraph}</p>
                            ))}
                        </div>

                        <div className="coastal-project-sheet__tech">
                            {activeProject.tech.map((technology) => <span key={technology}>{technology}</span>)}
                        </div>

                        {activeProject.actions && (
                            <div className="coastal-project-sheet__actions">
                                {activeProject.actions.map((action) => {
                                    const external = isExternalHref(action.href);
                                    return (
                                        <Link
                                            key={action.key}
                                            href={action.href}
                                            target={external ? "_blank" : undefined}
                                            rel={external ? "noreferrer" : undefined}
                                            className="coastal-button coastal-button--plain"
                                        >
                                            {t(`items.${activeProject.id}.actions.${action.key}`)}
                                            {external && <ExternalLink className="coastal-icon" aria-hidden="true" strokeWidth={1.8} />}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </CoastalProjectModal>
            )}
        </>
    );
}
