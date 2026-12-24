import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getLabBySlug } from "@/content/labs";
import { resolveLocaleParam } from "@/content/locales";
import { getHomePage, getRouteMap } from "@/content/pages";
import { getFeaturedProjects } from "@/content/projects";
import { getAllWork } from "@/content/work";
import { AboutSection } from "@/components/home/about-section";
import { CasesSection } from "@/components/home/cases-section";
import { ContactSection } from "@/components/home/contact-section";
import { HomeHero } from "@/components/home/home-hero";
import { LabsSection } from "@/components/home/labs-section";
import { ProductsSection } from "@/components/home/products-section";
import { routing } from "@/i18n/routing";
import { ogForPath, pageAlternates } from "@/i18n/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params;
  const locale = resolveLocaleParam(localeParam);
  const t = await getTranslations({ locale, namespace: "meta" });
  const title = t("titleDefault");
  const description = t("description");
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates(locale, "/"),
    openGraph: ogForPath(locale, "/", { title, description }),
  };
}

export default async function HomePage({ params }: Props) {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const locale = resolveLocaleParam(localeParam);
  setRequestLocale(locale);

  const home = getHomePage(locale);
  const labs = home.labs.featuredSlugs.map((slug) => {
    const lab = getLabBySlug(slug, locale);
    if (!lab) throw new Error(`Home featured lab not found: ${slug}`);
    return lab;
  });
  const map = getRouteMap(locale);
  const nav = await getTranslations("nav");

  return (
    <>
      <HomeHero
        content={{
          role: home.role,
          headline: home.headline,
          agent: home.agent,
        }}
        lines={map.lines}
        start={map.start}
        next={home.cases.title}
      />
      <CasesSection
        content={home.cases}
        lineNames={home.lines}
        items={getAllWork(locale)}
        next={home.products.title}
      />
      <ProductsSection
        content={home.products}
        products={getFeaturedProjects(locale)}
        next={home.labs.title}
      />
      <LabsSection
        content={home.labs}
        lineNames={home.lines}
        labs={labs}
        next={nav("about")}
      />
      <AboutSection about={home.about} next={nav("contact")} />
      <ContactSection content={home.contact} />
    </>
  );
}
