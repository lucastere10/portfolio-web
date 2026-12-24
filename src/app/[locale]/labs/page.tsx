import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { LineStop } from "@/components/route-map/line-stop";
import { groupByLine } from "@/content/lines";
import { getHomePage } from "@/content/pages";
import { getAllLabs } from "@/content/labs";
import { stopTime, when } from "@/lib/motion";
import { resolveLocaleParam } from "@/content/locales";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  const locale = resolveLocaleParam(localeParam);
  const t = await getTranslations({ locale, namespace: "labs" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/labs"),
    openGraph: ogForPath(locale, "/labs", { title, description }),
  };
}

export default async function LabsPage({ params }: Props) {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const t = await getTranslations("labs");
  const names = getHomePage(locale).lines;

  return (
    <div data-screen data-enter="play" className="screen screen-last page">
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="mt-8 grid gap-x-16 gap-y-8 lg:grid-cols-2">
        {groupByLine(getAllLabs(locale), ({ slug }) => `labs/${slug}`).map(
          ({ line, items }, group) => (
            <section key={line} data-line={line}>
              <h2 className="title-3">{names[line]}</h2>
              <ul>
                {items.map((lab, i) => (
                  <li
                    key={lab.slug}
                    style={when(stopTime(group + i))}
                    className="group/stop relative"
                  >
                    <LineStop
                      y="1.5rem"
                      first={i === 0}
                      last={i === items.length - 1}
                      minor
                      order={group + i}
                    />
                    <Link
                      href={`/labs/${lab.slug}`}
                      className="m-rise group flex items-start justify-between gap-6 py-3 pl-10"
                    >
                      <div>
                        <h3 className="font-semibold leading-snug transition-colors group-hover:text-brand">
                          {lab.title}
                        </h3>
                        <p className="mt-0.5 max-w-[60ch] text-muted-foreground">
                          {lab.summary}
                        </p>
                      </div>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-brand"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
        )}
      </div>
    </div>
  );
}
