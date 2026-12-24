import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { CaseRow } from "@/components/work/case-row";
import { groupByLine } from "@/content/lines";
import { getHomePage } from "@/content/pages";
import { getAllWork } from "@/content/work";
import { resolveLocaleParam } from "@/content/locales";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  const locale = resolveLocaleParam(localeParam);
  const t = await getTranslations({ locale, namespace: "work" });
  const title = t("title");
  const description = t("intro");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/work"),
    openGraph: ogForPath(locale, "/work", { title, description }),
  };
}

export default async function WorkPage({ params }: Props) {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const t = await getTranslations("work");
  const names = getHomePage(locale).lines;

  return (
    <div data-screen data-enter="play" className="screen screen-last page">
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="mt-8 grid gap-x-16 gap-y-8 lg:grid-cols-2">
        {groupByLine(getAllWork(locale), ({ slug }) => `work/${slug}`).map(
          ({ line, items }, group) => (
            <section key={line} data-line={line}>
              <h2 className="title-3">{names[line]}</h2>
              <ul>
                {items.map((item, i) => (
                  <CaseRow
                    key={item.slug}
                    item={item}
                    first={i === 0}
                    last={i === items.length - 1}
                    order={group + i}
                  />
                ))}
              </ul>
            </section>
          ),
        )}
      </div>
    </div>
  );
}
