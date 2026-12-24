"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { SystemDiagram } from "@/components/diagram/system-diagram";
import { LineStop } from "@/components/route-map/line-stop";
import type { LineId } from "@/content/route-map";
import type { WorkSummary } from "@/content/schemas";
import { Link } from "@/i18n/navigation";
import { trackSiteInteraction } from "@/lib/analytics/labs-analytics";
import { cn } from "@/lib/utils";

export type CaseLine = { line: LineId; name: string; items: WorkSummary[] };

/**
 * Every case as a station. The selected one opens next to the lines, or right
 * below its station on a narrow screen.
 */
export function CaseExplorer({
  lines,
  start,
}: {
  lines: CaseLine[];
  /** Slug of the case that starts open. */
  start: string;
}) {
  const [selected, setSelected] = useState(start);
  const [touched, setTouched] = useState(false);
  const panelId = useId();
  /** Where the pressed station was on screen, to keep it there. */
  const anchor = useRef<{ button: HTMLElement; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!anchor.current) return;
    const { button, top } = anchor.current;
    anchor.current = null;
    window.scrollBy({
      top: button.getBoundingClientRect().top - top,
      behavior: "instant",
    });
  }, [selected]);

  const cases = lines.flatMap(({ line, items }) =>
    items.map((item) => ({ line, item })),
  );
  const current = cases.find(({ item }) => item.slug === selected) ?? cases[0];
  return (
    <div className="mt-8 xl:mt-5 xl:grid xl:max-h-[40rem] xl:min-h-0 xl:grow xl:grid-rows-[minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)] xl:gap-x-8">
      <ul className="flex flex-col gap-8 [overflow-anchor:none] xl:justify-between xl:gap-3 xl:py-1">
        {lines.map(({ line, name, items }, group) => (
          <li key={line} data-line={line}>
            <h3 className="font-semibold">{name}</h3>
            <ul>
              {items.map((item, i) => {
                const active = item.slug === selected;
                return (
                  <li key={item.slug} className="group/stop relative">
                    <LineStop
                      y="1.25rem"
                      first={i === 0}
                      last={i === items.length - 1}
                      active={active}
                      order={group + i}
                    />
                    <button
                      type="button"
                      aria-expanded={active}
                      aria-controls={panelId}
                      onClick={(event) => {
                        const button = event.currentTarget;
                        const { top } = button.getBoundingClientRect();
                        anchor.current = { button, top };
                        setSelected(item.slug);
                        setTouched(true);
                        trackSiteInteraction("home-cases", "case_open", {
                          label: item.slug,
                        });
                      }}
                      className={cn(
                        "flex min-h-10 w-full cursor-pointer items-center justify-between gap-4 pl-10 text-left leading-snug transition-colors",
                        active
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.shortName ?? item.name}
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "h-5 w-5 shrink-0 transition-transform xl:hidden",
                          active && "rotate-180",
                        )}
                      />
                    </button>
                    {active ? (
                      <div className="pb-6 pl-10 pt-1 xl:hidden">
                        <CasePanel item={item} compact />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>

      <article
        id={panelId}
        data-line={current.line}
        className="m-fade hidden min-w-0 rounded-lg bg-surface p-6 xl:flex"
      >
        <div
          key={current.item.slug}
          className={cn(
            "flex w-full min-w-0 flex-col",
            /* Only after a click: the first case is there from the start. */
            touched && "anim-fade-in-line",
          )}
        >
          <CasePanel item={current.item} titled />
        </div>
      </article>
    </div>
  );
}

function CasePanel({
  item,
  titled = false,
  compact = false,
}: {
  item: WorkSummary;
  titled?: boolean;
  compact?: boolean;
}) {
  const t = useTranslations("home");

  return (
    <>
      <div className="flex flex-col items-start gap-5 xl:flex-row xl:items-center xl:justify-between xl:gap-10">
        <div>
          {titled ? <h4 className="title-2">{item.name}</h4> : null}
          <p
            className={cn(
              "max-w-[72ch] text-muted-foreground",
              titled && "mt-1",
            )}
          >
            {item.tagline}
          </p>
        </div>
        <Link
          href={`/work/${item.slug}`}
          className="btn btn-primary shrink-0 whitespace-nowrap"
        >
          {t("readCase")}
          <span className="sr-only">: {item.name}</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
      {item.diagram ? (
        <SystemDiagram
          diagram={item.diagram}
          autoplay
          compact={compact}
          fit
          brief={!compact}
          className="mt-8 grow xl:mt-4"
        />
      ) : null}
    </>
  );
}
