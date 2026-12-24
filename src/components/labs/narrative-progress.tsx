"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type NarrativeProgressProps = {
  items: string[];
  activeIndex: number;
};

export function NarrativeProgress({
  items,
  activeIndex,
}: NarrativeProgressProps) {
  const t = useTranslations("labs");

  return (
    <section>
      <h2 className="label">{t("narrative")}</h2>
      <ol className="mt-2 grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const reached = index <= activeIndex;
          return (
            <li
              key={item}
              aria-current={index === activeIndex ? "step" : undefined}
              className={cn(
                "text-[0.9375rem] leading-normal transition-colors",
                reached ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mb-2 block h-1 rounded-full transition-colors",
                  reached ? "bg-route" : "bg-border",
                )}
              />
              {item}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
