import { getTranslations } from "next-intl/server";
import { when } from "@/lib/motion";
import type { HomePage } from "@/content/schemas";
import { Link } from "@/i18n/navigation";

/** End of the line. Sits right on top of the footer, in the same band. */
export async function ContactSection({
  content,
}: {
  content: HomePage["contact"];
}) {
  const t = await getTranslations("home");

  return (
    <section
      id="contact"
      data-screen
      className="screen screen-last overflow-x-clip bg-band py-20 text-band-foreground"
    >
      <div className="page">
        <div className="relative flex flex-col gap-8 pl-14 sm:pl-20 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
          {/* The line arrives from the left edge of the screen and stops here. */}
          <span
            aria-hidden="true"
            style={when(0, 0.5)}
            className="m-grow-x absolute right-[calc(100%-1.25rem)] top-[0.95rem] h-3 w-[calc(var(--gutter)+1.25rem)] bg-[#d9434e] sm:top-[1.625rem]"
          />
          <span
            aria-hidden="true"
            style={when(0.3)}
            className="m-arrive absolute left-0 top-[0.3rem] h-10 w-10 rounded-full border-[0.375rem] border-band-foreground bg-band sm:top-4"
          />
          <div className="m-wipe" style={when(0.35)}>
            <h2 className="display">{content.title}</h2>
            <p className="lead mt-4 max-w-[44ch] text-band-muted">
              {content.body}
            </p>
          </div>
          <Link
            href="/contact"
            style={when(0.7)}
            className="m-fade btn min-h-14 self-start rounded-full bg-band-foreground px-8 text-lg text-band hover:bg-band-muted focus-visible:outline-band-foreground lg:self-auto"
          >
            {t("ctaContact")}
          </Link>
        </div>
      </div>
    </section>
  );
}
