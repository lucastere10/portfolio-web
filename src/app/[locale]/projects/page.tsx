import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { ArrowUpRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { DiagramGlyph } from "@/components/diagram/diagram-glyph";
import { PageHeader } from "@/components/page-header";
import { ProjectCover } from "@/components/projects/project-cover";
import { LineStop } from "@/components/route-map/line-stop";
import { lineOf } from "@/content/lines";
import { getAllProjects } from "@/content/projects";
import { stopTime, when } from "@/lib/motion";
import { resolveLocaleParam } from "@/content/locales";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  const locale = resolveLocaleParam(localeParam);
  const t = await getTranslations({ locale, namespace: "projects" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/projects"),
    openGraph: ogForPath(locale, "/projects", { title, description }),
  };
}

export default async function ProjectsPage({ params }: Props) {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const t = await getTranslations("projects");
  const projects = getAllProjects(locale);
  const lines = projects.map(({ slug }) => lineOf(`projects/${slug}`));

  return (
    <div data-screen data-enter="play" className="screen screen-last page">
      <PageHeader title={t("title")} intro={t("intro")} />
      {/* On a computer the covers follow the height of the window, so that the
          whole list fits in one screen. */}
      <ul className="mt-6 [--cover:clamp(4.5rem,11.3svh,9rem)] low:mt-4">
        {projects.map((project, i) => (
          <li
            key={project.slug}
            data-line={lines[i]}
            style={when(stopTime(i))}
            className="group/stop relative"
          >
            <LineStop
              y="50%"
              first={lines[i] !== lines[i - 1]}
              last={lines[i] !== lines[i + 1]}
              order={i}
            />
            <div className="m-rise grid gap-x-10 gap-y-2 py-2.5 pl-11 md:grid-cols-[14rem_minmax(0,1fr)_9rem] md:items-center xl:grid-cols-[16rem_minmax(0,1fr)_auto_var(--cover)] xl:py-[0.6svh]">
              <div>
                <h2 className="title-2 !text-[1.375rem]">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="transition-colors hover:text-brand"
                  >
                    {project.name}
                  </Link>
                </h2>
                <p className="label">{project.category}</p>
              </div>
              <p className="max-w-[52ch] text-muted-foreground">
                {project.tagline}
              </p>
              <p className="flex flex-wrap gap-x-6 gap-y-1 md:col-start-2 xl:col-start-auto">
                {project.links.demo ? (
                  <a
                    href={project.links.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link inline-flex items-center gap-1"
                  >
                    {t("openDemo")}
                    <span className="sr-only">: {project.name}</span>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </a>
                ) : null}
                <Link href={`/projects/${project.slug}`} className="link">
                  {t("details")}
                  <span className="sr-only">: {project.name}</span>
                </Link>
              </p>
              <Link
                href={`/projects/${project.slug}`}
                tabIndex={-1}
                aria-hidden="true"
                className="hidden md:col-start-3 md:row-span-2 md:row-start-1 md:block xl:col-start-4 xl:row-span-1"
              >
                {project.cover ? (
                  <ProjectCover project={project} decorative sizes="12rem" />
                ) : project.diagram ? (
                  <span className="flex aspect-[16/10] items-center rounded-md border border-border px-[12%]">
                    <DiagramGlyph diagram={project.diagram} />
                  </span>
                ) : null}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
