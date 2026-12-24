"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@wrksz/themes/client";
import { trackLabsEvent } from "@/lib/analytics/labs-analytics";
import { Link, usePathname } from "@/i18n/navigation";
import {
  GITHUB_URL,
  GitHubIcon,
  LINKEDIN_URL,
  LinkedInIcon,
} from "@/components/profile-links";
import { cn } from "@/lib/utils";

const ICON_BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground cursor-pointer";

const trackNav = (href: string) =>
  trackLabsEvent({ labSlug: "nav", action: "nav_click", label: href });
const trackExternal = (label: string) =>
  trackLabsEvent({ labSlug: "nav", action: "external_link", label });

export function Nav() {
  const pathname = usePathname();
  const locale = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations("nav");
  /* The menu belongs to the page it was opened on, so navigating closes it. */
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuPath(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const links = [
    { href: "/work" as const, label: t("work") },
    { href: "/projects" as const, label: t("projects") },
    { href: "/labs" as const, label: t("labs") },
    { href: "/about" as const, label: t("about") },
    { href: "/contact" as const, label: t("contact") },
  ];
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const otherLocale = locale === "pt-BR" ? "en" : "pt-BR";

  return (
    <header className="sticky top-0 z-40 w-full bg-background shadow-[0_1px_0_var(--border)]">
      <div className="page flex h-(--header-height) items-center justify-between gap-4">
        <Link
          href="/"
          className="-mx-2 rounded-md px-2 py-2 font-display text-xl tracking-[-0.01em] text-foreground transition-colors hover:text-brand"
        >
          {t("brand")}
        </Link>

        <div className="flex items-center gap-1">
          <nav
            aria-label={t("main")}
            className="mr-3 hidden items-center gap-1 md:flex"
          >
            {links.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => trackNav(href)}
                  className={cn(
                    "rounded-md px-3 py-2 text-base font-medium transition-colors",
                    active
                      ? "text-foreground underline decoration-brand decoration-2 underline-offset-8"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <Link
            href={pathname}
            locale={otherLocale}
            hrefLang={otherLocale}
            lang={otherLocale}
            aria-label={t("switchLanguage")}
            className={cn(ICON_BUTTON, "text-[0.9375rem] font-medium")}
          >
            {otherLocale === "pt-BR" ? "PT" : "EN"}
          </Link>
          <button
            type="button"
            aria-label={t("toggleTheme")}
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            className={ICON_BUTTON}
          >
            <Moon aria-hidden="true" className="h-5 w-5 dark:hidden" />
            <Sun aria-hidden="true" className="hidden h-5 w-5 dark:block" />
          </button>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            onClick={() => trackExternal("github")}
            className={cn(ICON_BUTTON, "hidden md:inline-flex")}
          >
            <GitHubIcon />
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            onClick={() => trackExternal("linkedin")}
            className={cn(ICON_BUTTON, "-mr-3 hidden md:inline-flex")}
          >
            <LinkedInIcon />
          </a>
          <button
            type="button"
            aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuPath(menuOpen ? null : pathname)}
            className={cn(ICON_BUTTON, "-mr-2.5 text-foreground md:hidden")}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="h-6 w-6" />
            ) : (
              <Menu aria-hidden="true" className="h-6 w-6" />
            )}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!menuOpen}
        className="border-t border-border bg-background md:hidden"
      >
        <nav aria-label={t("main")} className="page flex flex-col py-4">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              onClick={() => {
                trackNav(href);
                setMenuPath(null);
              }}
              className={cn(
                "py-3 text-xl font-semibold",
                isActive(href) ? "text-brand" : "text-foreground",
              )}
            >
              {label}
            </Link>
          ))}
          <div className="mt-4 flex gap-6 border-t border-border pt-5">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackExternal("github")}
              className="link py-1"
            >
              GitHub
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackExternal("linkedin")}
              className="link py-1"
            >
              LinkedIn
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
