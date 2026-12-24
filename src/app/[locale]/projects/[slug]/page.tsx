import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import {
  BackLink,
  Columns,
  Fact,
  Facts,
  NextLink,
  RichText,
  TextList,
  TextSection,
} from "@/components/detail/detail-layout";
import { NextScreen } from "@/components/layout/next-screen";
import { SystemDiagram } from "@/components/diagram/system-diagram";
import { ProjectCover } from "@/components/projects/project-cover";
import { lineOf } from "@/content/lines";
import { resolveLocaleParam } from "@/content/locales";
import {
  getNextProject,
  getProjectBySlug,
  getProjectSlugs,
} from "@/content/projects";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string; slug: string }> };

/** The one project whose demo is part of this site. */
const AGENT_SLUG = "portfolio-agent";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam, slug } = await params;
  const locale = resolveLocaleParam(localeParam);
  const project = getProjectBySlug(slug, locale);
  if (!project) return {};
  const title = project.name;
  const description = `${project.name}: ${project.tagline}`;
  return {
    title,
    description,
    alternates: pageAlternates(locale, `/projects/${slug}`),
    openGraph: ogForPath(locale, `/projects/${slug}`, { title, description }),
  };
}

export function generateStaticParams() {
  const slugs = getProjectSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug })),
  );
}

export default async function ProjectPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const project = getProjectBySlug(slug, locale);
  if (!project) notFound();

  const t = await getTranslations("projects");
  const next = getNextProject(slug, locale);
  const statusLabel = {
    live: t("statusLive"),
    "in-progress": t("statusInProgress"),
    archived: t("statusArchived"),
  }[project.status];
  const { demo, github, repo } = project.links;
  const overview = (
    <p className="mt-5 max-w-[48ch] text-lg">{project.overview}</p>
  );

  return (
    <article data-line={lineOf(`projects/${slug}`)}>
      <section data-screen data-enter="play" className="screen page">
        <BackLink href="/projects" label={t("back")} />
        <header className="mt-2 grid gap-x-16 gap-y-8 lg:grid-cols-2 lg:items-center">
          <div>
            <h1 className="title-1">{project.name}</h1>
            <p className="lead mt-2 max-w-[60ch] text-muted-foreground">
              {project.tagline}
            </p>
            {project.cover ? overview : null}
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
              {demo ? (
                <a
                  href={demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  {t("openDemo")}
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </a>
              ) : null}
              {slug === AGENT_SLUG ? (
                <Link href="/#agent" className="btn btn-primary">
                  {t("askAgent")}
                </Link>
              ) : null}
              {github ? (
                <a
                  href={github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                >
                  {repo ? t("githubWeb") : t("github")}
                </a>
              ) : null}
              {repo ? (
                <a
                  href={repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                >
                  {t("githubApi")}
                </a>
              ) : null}
            </div>
          </div>
          {project.cover ? (
            <ProjectCover
              project={project}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="m-wipe-down max-w-[46rem] lg:max-h-[calc(100svh-15rem)] lg:w-auto lg:justify-self-end"
            />
          ) : (
            overview
          )}
        </header>
        {project.diagram ? (
          <div className="mt-6 flex rounded-lg bg-surface p-5 xl:max-h-[34rem] xl:grow xl:p-6">
            <SystemDiagram diagram={project.diagram} fit className="grow" />
          </div>
        ) : null}
        <NextScreen to="details" label={t("details")} />
      </section>

      <section id="details" data-screen className="screen screen-last page">
        <Facts>
          <Fact label={t("status")}>{statusLabel}</Fact>
          <div className="lg:mr-auto">
            <dt className="label">{t("stack")}</dt>
            <dd className="mt-0.5">{project.stack.join(", ")}</dd>
          </div>
        </Facts>
        <Columns className="xl:grid-cols-4">
          <TextSection title={t("highlights")}>
            <TextList items={project.highlights} />
          </TextSection>
          <TextSection title={t("features")}>
            <TextList items={project.features} />
          </TextSection>
          <TextSection title={t("technical")}>
            <p>
              <RichText text={project.technicalNotes} />
            </p>
          </TextSection>
          {project.learnings?.length ? (
            <TextSection title={t("learnings")}>
              <TextList items={project.learnings} />
            </TextSection>
          ) : null}
        </Columns>
        {next ? (
          <NextLink
            href={`/projects/${next.slug}`}
            label={t("next")}
            name={next.name}
          />
        ) : null}
      </section>
    </article>
  );
}
