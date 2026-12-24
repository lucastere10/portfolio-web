"use client";

import { useTranslations } from "next-intl";
import { trackLabsEvent } from "@/lib/analytics/labs-analytics";
import { Link } from "@/i18n/navigation";
import { GITHUB_URL, LINKEDIN_URL } from "@/components/profile-links";

export function Footer() {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  const pages = [
    { href: "/work" as const, label: nav("work") },
    { href: "/projects" as const, label: nav("projects") },
    { href: "/labs" as const, label: nav("labs") },
    { href: "/about" as const, label: nav("about") },
    { href: "/contact" as const, label: nav("contact") },
  ];
  const external = [
    { href: GITHUB_URL, label: "GitHub", id: "github" },
    { href: LINKEDIN_URL, label: "LinkedIn", id: "linkedin" },
  ];
  const linkClass =
    "inline-block py-2 text-band-muted transition-colors hover:text-band-foreground focus-visible:outline-band-foreground";

  return (
    <footer className="bg-band text-[0.9375rem] text-band-foreground">
      <div className="page flex flex-col gap-x-10 gap-y-4 py-8 lg:h-(--footer-height) lg:flex-row lg:items-center lg:py-0">
        <p className="mr-auto text-band-muted">
          <span className="mr-3 font-display text-lg text-band-foreground">
            {nav("brand")}
          </span>
          {t("role")}, {t("place")}
        </p>
        <nav aria-label={t("nav")}>
          <ul className="flex flex-wrap gap-x-6">
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() =>
                    trackLabsEvent({
                      labSlug: "footer",
                      action: "nav_click",
                      label: href,
                    })
                  }
                  className={linkClass}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul aria-label={t("elsewhere")} className="flex gap-x-6">
          {external.map(({ href, label, id }) => (
            <li key={id}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackLabsEvent({
                    labSlug: "footer",
                    action: "external_link",
                    label: id,
                  })
                }
                className={linkClass}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
