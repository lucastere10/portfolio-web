import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { NextScreen } from "@/components/layout/next-screen";
import { LineMark } from "@/components/route-map/line-stop";
import { lineOf } from "@/content/lines";
import { when } from "@/lib/motion";
import type { HomePage, LabDefinition } from "@/content/schemas";
import { Link } from "@/i18n/navigation";

export async function LabsSection({
  content,
  lineNames,
  labs,
  next,
}: {
  content: HomePage["labs"];
  lineNames: HomePage["lines"];
  labs: LabDefinition[];
  next: string;
}) {
  const t = await getTranslations("home");

  return (
    <section id="labs" data-screen className="screen page">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="title-1">{content.title}</h2>
          <p className="mt-2 max-w-[44ch] text-muted-foreground">
            {content.body}
          </p>
          <Link href="/labs" className="link mt-4 inline-block">
            {t("allLabs")}
          </Link>
        </div>
        <ul className="lg:col-span-7 lg:col-start-6 xl:col-span-8 xl:col-start-5">
          {labs.map((lab, i) => (
            <li
              key={lab.slug}
              style={when(i * 0.16)}
              className="m-wipe border-t border-border last:border-b"
            >
              <Link
                href={`/labs/${lab.slug}`}
                className="group flex items-start justify-between gap-6 py-5"
              >
                <span>
                  <span className="title-3 block transition-colors group-hover:text-brand">
                    {lab.title}
                  </span>
                  <span className="mt-1 block max-w-[56ch] text-muted-foreground">
                    {lab.summary}
                  </span>
                  <span className="label mt-3 flex items-center gap-2.5">
                    <LineMark line={lineOf(`labs/${lab.slug}`)} />
                    {lineNames[lineOf(`labs/${lab.slug}`)]}
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-1.5 h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-brand"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <NextScreen to="about" label={next} className="hidden lg:flex" />
    </section>
  );
}
