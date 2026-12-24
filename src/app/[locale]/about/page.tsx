import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import portrait from "../../../../public/images/lucas-caldas-picture.jpg";
import { GITHUB_URL, LINKEDIN_URL } from "@/components/profile-links";
import { getAboutPage } from "@/content/pages";
import { resolveLocaleParam } from "@/content/locales";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  const locale = resolveLocaleParam(localeParam);
  const page = getAboutPage(locale);
  const t = await getTranslations({ locale, namespace: "nav" });
  const title = t("about");
  const description = page.metaDescription ?? "";
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/about"),
    openGraph: ogForPath(locale, "/about", { title, description }),
  };
}

export default async function AboutPage({ params }: Props) {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const page = getAboutPage(locale);
  const t = await getTranslations("about");

  return (
    <div data-screen data-enter="play" className="screen screen-last page">
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_24rem]">
        <Image
          src={portrait}
          alt={t("portraitAlt")}
          sizes="(min-width: 1024px) 20rem, 16rem"
          placeholder="blur"
          priority
          className="m-wipe-down aspect-[4/5] w-full max-w-[16rem] rounded-lg object-cover lg:max-w-none"
        />
        <div>
          <h1 className="title-1">{page.headline}</h1>
          <div className="mt-5 max-w-[50ch] space-y-3.5">
            {page.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/contact" className="btn btn-primary">
              {t("contact")}
            </Link>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >
              LinkedIn
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >
              GitHub
            </a>
          </div>
        </div>

        <section className="lg:col-start-2 xl:col-start-3">
          <h2 className="title-2">{t("focusAreas")}</h2>
          <dl className="m-each mt-3">
            {page.focusAreas.map(({ title, detail }) => (
              <div
                key={title}
                className="border-t border-border py-3 last:border-b"
              >
                <dt className="font-semibold">{title}</dt>
                <dd className="mt-0.5 text-[0.9375rem] text-muted-foreground">
                  {detail}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
