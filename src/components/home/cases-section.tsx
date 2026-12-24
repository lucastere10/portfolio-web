import { getTranslations } from "next-intl/server";
import { NextScreen } from "@/components/layout/next-screen";
import { groupByLine } from "@/content/lines";
import type { HomePage, WorkSummary } from "@/content/schemas";
import { Link } from "@/i18n/navigation";
import { CaseExplorer } from "./case-explorer";
import { SectionHeading } from "./section-heading";

export async function CasesSection({
  content,
  lineNames,
  items,
  next,
}: {
  content: HomePage["cases"];
  lineNames: HomePage["lines"];
  items: WorkSummary[];
  next: string;
}) {
  const t = await getTranslations("home");
  const lines = groupByLine(items, ({ slug }) => `work/${slug}`).map(
    ({ line, items }) => ({ line, name: lineNames[line], items }),
  );

  return (
    <section id="cases" data-screen className="screen page">
      <SectionHeading
        title={content.title}
        body={content.body}
        action={
          <Link href="/work" className="link">
            {t("allCases")}
          </Link>
        }
      />
      <CaseExplorer lines={lines} start={items[0].slug} />
      <NextScreen to="products" label={next} className="hidden lg:flex" />
    </section>
  );
}
