import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { BackLink } from "@/components/detail/detail-layout";
import { LabViewTracker } from "@/components/labs/lab-view-tracker";
import { lineOf } from "@/content/lines";
import type { LabDefinition } from "@/content/schemas";

type LabShellProps = {
  lab: LabDefinition;
  children: ReactNode;
};

export async function LabShell({ lab, children }: LabShellProps) {
  const t = await getTranslations("labs");
  const line = lineOf(`labs/${lab.slug}`);

  return (
    <div
      data-line={line}
      data-screen
      data-enter="play"
      className="screen screen-last page"
    >
      <LabViewTracker labSlug={lab.slug} />
      <BackLink href="/labs" label={t("back")} />
      <header className="mb-6 mt-2 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <div>
          <h1 className="title-1">{lab.title}</h1>
          <p className="lead mt-2 max-w-[70ch] text-muted-foreground">
            {lab.summary}
          </p>
        </div>
        <div className="text-[0.9375rem] lg:max-w-[28rem]">
          <p className="label">{t("demonstrates")}</p>
          <p>{lab.demonstrates.join(", ")}</p>
          <p className="mt-1 text-muted-foreground low:hidden">
            {t("simulated")}
          </p>
        </div>
      </header>
      {children}
    </div>
  );
}
