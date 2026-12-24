import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import {
  BackLink,
  Columns,
  Fact,
  Facts,
  NextLink,
  TextList,
  TextSection,
} from "@/components/detail/detail-layout";
import { NextScreen } from "@/components/layout/next-screen";
import { SystemDiagram } from "@/components/diagram/system-diagram";
import { LineMark } from "@/components/route-map/line-stop";
import { lineOf } from "@/content/lines";
import { getHomePage } from "@/content/pages";
import { getNextWork, getWorkBySlug, getWorkSlugs } from "@/content/work";
import { resolveLocaleParam } from "@/content/locales";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam, slug } = await params;
  const locale = resolveLocaleParam(localeParam);
  const resolved = getWorkBySlug(slug, locale);
  if (!resolved) return {};
  const title = resolved.name;
  const description = resolved.impact;
  return {
    title,
    description,
    alternates: pageAlternates(locale, `/work/${slug}`),
    openGraph: ogForPath(locale, `/work/${slug}`, { title, description }),
  };
}

export function generateStaticParams() {
  const slugs = getWorkSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug })),
  );
}

export default async function CaseStudyPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const item = getWorkBySlug(slug, locale);
  if (!item) notFound();

  const t = await getTranslations("work");
  const next = getNextWork(slug, locale);
  const line = lineOf(`work/${slug}`);

  return (
    <article data-line={line}>
      <section data-screen data-enter="play" className="screen page">
        <BackLink href="/work" label={t("back")} />
        <header className="mt-2">
          <h1 className="title-1">{item.name}</h1>
          <p className="lead mt-2 max-w-[80ch] text-muted-foreground">
            {item.impact}
          </p>
        </header>
        {item.diagram ? (
          <div className="mt-6 flex rounded-lg bg-surface p-5 xl:max-h-[40rem] xl:grow xl:p-6">
            <SystemDiagram diagram={item.diagram} fit className="grow" />
          </div>
        ) : null}
        <NextScreen to="problem" label={t("context")} />
      </section>

      <section id="problem" data-screen className="screen page">
        <Facts>
          <Fact label={t("line")}>
            <span className="flex items-center gap-2.5">
              <LineMark line={line} />
              {getHomePage(locale).lines[line]}
            </span>
          </Fact>
          <Fact label={t("stack")}>{item.stack.join(", ")}</Fact>
          {item.metrics?.map(({ label, value }) => (
            <Fact key={label} label={label}>
              {value}
            </Fact>
          ))}
        </Facts>
        <Columns className="xl:grid-cols-[1fr_1fr_1.3fr]">
          <TextSection title={t("context")}>
            <p>{item.context}</p>
          </TextSection>
          <TextSection title={t("challenges")}>
            <TextList items={item.challenges} />
          </TextSection>
          <TextSection title={t("decisions")}>
            <div className="space-y-4">
              {item.decisions.map(({ title, reasoning }) => (
                <div key={title}>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-0.5 text-muted-foreground">{reasoning}</p>
                </div>
              ))}
            </div>
          </TextSection>
        </Columns>
        <NextScreen to="result" label={t("implementation")} />
      </section>

      <section id="result" data-screen className="screen screen-last page">
        <Columns className="xl:grid-cols-3">
          <TextSection title={t("implementation")}>
            <p>{item.implementation}</p>
          </TextSection>
          <TextSection title={t("tradeoffs")}>
            <p>{item.tradeoffs}</p>
          </TextSection>
          <TextSection title={t("learnings")}>
            <TextList items={item.learnings} />
          </TextSection>
        </Columns>
        {next ? (
          <NextLink
            href={`/work/${next.slug}`}
            label={t("next")}
            name={next.name}
          />
        ) : null}
      </section>
    </article>
  );
}
