import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  Cabin,
  Geist_Mono,
  Hammersmith_One,
  IBM_Plex_Sans,
} from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import type { Metadata } from "next";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { ThemeProvider } from "@wrksz/themes/next";
import { ScreenMotion } from "@/components/layout/screen-motion";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { routing } from "@/i18n/routing";
import "../globals.css";

/** Text. Same family tree as the headings, with real weights. */
const cabin = Cabin({
  variable: "--font-cabin",
  subsets: ["latin"],
  display: "swap",
});

/** Headings. Drawn after Edward Johnston's lettering for the London Tube. */
const hammersmith = Hammersmith_One({
  variable: "--font-hammersmith",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

/** Only for the headline of the opening. */
const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: "600",
  display: "swap",
});

/** Only for code, logs and measurements. Never for labels or headings. */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const ogLocale = locale === "pt-BR" ? "pt_BR" : "en_US";
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    title: {
      default: t("titleDefault"),
      template: t("titleTemplate"),
    },
    description: t("description"),
    openGraph: {
      type: "website",
      locale: ogLocale,
      siteName: "Lucas Caldas",
    },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations({ locale, namespace: "nav" });

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      /* Smooth only inside a page: a new page starts at the top at once. */
      data-scroll-behavior="smooth"
      className={`${cabin.variable} ${hammersmith.variable} ${plex.variable} ${geistMono.variable} antialiased`}
    >
      <body className="flex min-h-svh flex-col bg-background text-foreground">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
            <Suspense fallback={null}>
              <PageViewTracker />
            </Suspense>
            <a
              href="#main"
              className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:inline-flex"
            >
              {t("skip")}
            </a>
            <ScreenMotion />
            <Nav />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
