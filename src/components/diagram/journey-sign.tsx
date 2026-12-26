"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const ARROW =
  "inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground aria-disabled:cursor-default aria-disabled:opacity-40";

/**
 * The sign of the walkthrough: what the step says, and the controls. On a
 * computer it is above the map. On a phone it is below it and stays in sight
 * while the walkthrough runs, because both do not fit in one screen.
 */
export function JourneySign({
  highlight,
  steps,
  step,
  playing,
  onToggle,
  onStep,
}: {
  /** What the sign says with the map at rest. */
  highlight: string;
  steps: string[];
  step: number | null;
  playing: boolean;
  onToggle: () => void;
  /** Goes to a step. One after the last goes back to the map at rest. */
  onStep: (step: number) => void;
}) {
  const t = useTranslations("diagram");
  const running = step !== null;
  /* Paused in the middle there is more to see. At the end, only again. */
  const more = running && step < steps.length - 1;
  const first = step === 0;

  return (
    <div
      className={cn(
        "z-10 mt-5 flex flex-col gap-3 @3xl:order-first @3xl:mb-4 @3xl:mt-0 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:gap-10 low:@3xl:mb-2",
        running &&
          "@max-3xl:sticky @max-3xl:bottom-3 @max-3xl:-mx-3 @max-3xl:rounded-md @max-3xl:border @max-3xl:border-input @max-3xl:bg-background @max-3xl:p-3",
      )}
    >
      {/* All the texts take the same place, so nothing moves between steps. */}
      <div className="grid min-w-0 items-center">
        {[highlight, ...steps].map((text, i) => {
          const shown = i === (running ? step + 1 : 0);
          return (
            <p
              key={i}
              className={cn(
                "col-start-1 row-start-1 max-w-[68ch] text-[1.0625rem] leading-snug @3xl:text-[1.25rem]",
                !shown && "invisible",
                shown && running && "anim-fade-in-line",
              )}
            >
              {i > 0 ? (
                <span className="mb-0.5 block text-[0.9375rem] font-semibold text-brand">
                  {t("step", { current: i, total: steps.length })}
                </span>
              ) : null}
              {text}
            </p>
          );
        })}
      </div>

      {steps.length > 0 ? (
        <div className="flex shrink-0 flex-row-reverse items-center justify-between gap-1 @3xl:flex-row @3xl:justify-end">
          <span className={cn("flex", !running && "invisible")}>
            <button
              type="button"
              aria-disabled={first}
              onClick={() => {
                if (step) onStep(step - 1);
              }}
              className={ARROW}
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              <span className="sr-only">{t("previous")}</span>
            </button>
            <button
              type="button"
              onClick={() => onStep((step ?? -1) + 1)}
              className={ARROW}
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
              <span className="sr-only">{t("next")}</span>
            </button>
          </span>
          <button
            type="button"
            onClick={onToggle}
            className="btn btn-secondary min-w-[10.75rem]"
          >
            {playing ? (
              <Pause aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            )}
            {playing ? t("pause") : more ? t("resume") : t("play")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
