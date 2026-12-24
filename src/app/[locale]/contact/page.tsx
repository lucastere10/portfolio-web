import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { ContactForm } from "@/components/contact-form";
import { GITHUB_URL, LINKEDIN_URL } from "@/components/profile-links";
import { getContactPage } from "@/content/pages";
import { resolveLocaleParam } from "@/content/locales";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  const locale = resolveLocaleParam(localeParam);
  const page = getContactPage(locale);
  const title = page.title;
  const description = page.metaDescription ?? "";
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/contact"),
    openGraph: ogForPath(locale, "/contact", { title, description }),
  };
}

export default async function ContactPage({ params }: Props) {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const page = getContactPage(locale);
  const t = await getTranslations("contact");

  return (
    <div data-screen data-enter="play" className="screen screen-last page">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <h1 className="title-1">{page.headline}</h1>
          <p className="lead mt-3 max-w-[42ch] text-muted-foreground">
            {page.intro}
          </p>
          <p className="mt-8">
            <span className="label block">{page.directReachLabel}</span>
            <a
              href={`mailto:${page.email}`}
              className="link mt-1 inline-block break-all text-lg"
            >
              {page.email}
            </a>
          </p>
          <p className="mt-6">
            <span className="label block">{t("elsewhere")}</span>
            <span className="mt-1 flex gap-6 text-lg">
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
            </span>
          </p>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
