"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import type { RouteStop } from "@/content/route-map";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { RouteStatus } from "./route-map";

/** The route as a list of stops, for screens where the map would not fit. */
export function RouteStrip({
  stops,
  status,
  onVisit,
  className,
}: {
  /** Where the route ends, best match first. */
  stops: RouteStop[];
  status: RouteStatus;
  onVisit: (key: string) => void;
  className?: string;
}) {
  const t = useTranslations("routeMap");
  const steps = [
    { name: t("server"), detail: t("serverDetail") },
    { name: t("agent"), detail: t("agentDetail") },
    { name: t("search"), detail: t("searchDetail") },
  ];
  const arrived = status === "idle" || status === "answered";
  /* How many stretches of the line are lit. */
  const reached = arrived
    ? steps.length + stops.length
    : status === "failed"
      ? 0
      : steps.length - 1;
  const count = steps.length + (arrived ? stops.length : 0);

  const stretch = (index: number) =>
    index < count - 1 ? (
      <span
        aria-hidden="true"
        className="absolute left-[0.6875rem] top-3 h-full w-1 bg-track"
      >
        <span
          className="absolute inset-y-0 -left-0.5 w-2 origin-top bg-route transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{
            transform: `scaleY(${index < reached ? 1 : 0})`,
            transitionDelay: `${index * 180}ms`,
          }}
        />
      </span>
    ) : null;

  return (
    <ol className={cn("m-each", className)} data-line={stops[0]?.line}>
      {steps.map((step, i) => (
        <li key={step.name} className="relative pb-6 pl-12 last:pb-0">
          {stretch(i)}
          <span
            aria-hidden="true"
            className="station absolute left-0 top-0 h-[1.625rem] w-[1.625rem]"
          />
          <span
            className={cn(
              "block font-semibold leading-snug",
              i > reached && "text-muted-foreground",
            )}
          >
            {step.name}
          </span>
          <span className="block text-[0.9375rem] leading-snug text-muted-foreground">
            {step.detail}
          </span>
        </li>
      ))}
      {arrived
        ? stops.map((stop, i) => (
            <li
              key={stop.key}
              data-line={stop.line}
              className="relative pb-6 pl-12 last:pb-0"
            >
              {stretch(steps.length + i)}
              <span
                aria-hidden="true"
                className="station absolute left-0 top-0 h-[1.625rem] w-[1.625rem]"
                style={{ "--n": i } as CSSProperties}
                data-state="picked"
              />
              <Link
                href={`/${stop.key}`}
                onClick={() => onVisit(stop.key)}
                className="link font-semibold leading-snug"
              >
                {stop.name}
              </Link>
              <span className="mt-1 block text-[0.9375rem] leading-snug text-muted-foreground">
                {stop.summary}
              </span>
            </li>
          ))
        : null}
    </ol>
  );
}
