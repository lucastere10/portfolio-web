"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { Diagram } from "@/content/diagram";
import { cn } from "@/lib/utils";
import { TallMap, WideMap } from "./diagram-map";
import { buildJourney, stepMs } from "./journey";
import { JourneySign } from "./journey-sign";
import { tallLayout, wideLayout } from "./layout";

/** The walkthrough waits for the entrance of the diagram. */
const START_MS = 1400;

/** Units of the wide layout: the whole width is always 1200. */
const WIDE = { width: 1200, row: 142, bend: 44, line: 13 };
/** Units of the tall layout: 16 to one rem. */
const TALL = { lane: 38, row: 84, line: 9 };

export function SystemDiagram({
  diagram,
  autoplay = false,
  compact = false,
  fit = false,
  className,
}: {
  diagram: Diagram;
  /** Run the walkthrough once, the first time the diagram is on screen. */
  autoplay?: boolean;
  /** Only the sign, without the list of every step. */
  compact?: boolean;
  /** On a computer, takes the height its parent gives instead of its own. */
  fit?: boolean;
  className?: string;
}) {
  const t = useTranslations("diagram");
  const last = diagram.trace.length - 1;
  const hasTrace = last >= 0;
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  /** Someone asked for the walkthrough: a screen reader follows it. */
  const [asked, setAsked] = useState(false);
  const started = useRef(false);
  const figureRef = useRef<HTMLElement>(null);

  const wide = useMemo(() => wideLayout(diagram, WIDE), [diagram]);
  const tall = useMemo(() => tallLayout(diagram, TALL), [diagram]);
  const times = useMemo(
    () =>
      buildJourney(diagram, wide).map((ride, i) =>
        stepMs(ride, diagram.trace[i].text),
      ),
    [diagram, wide],
  );

  useEffect(() => {
    const figure = figureRef.current;
    if (!autoplay || !hasTrace || !figure) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        timer = setTimeout(() => {
          if (started.current) return;
          started.current = true;
          setPlaying(true);
          setStep(0);
        }, START_MS);
      },
      { threshold: 0.5 },
    );
    observer.observe(figure);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [autoplay, hasTrace]);

  useEffect(() => {
    if (step === null || !playing) return;
    const timer = setTimeout(() => {
      const more = step < last;
      setStep(more ? step + 1 : null);
      setPlaying(more);
    }, times[step]);
    return () => clearTimeout(timer);
  }, [step, playing, last, times]);

  /* On a phone the end of the step can be behind the sign. Only for who asked
     for the walkthrough: a page never scrolls on its own. */
  useEffect(() => {
    if (!asked || step === null) return;
    const stop = diagram.trace[step].nodes.at(-1);
    const station = figureRef.current?.querySelector<HTMLElement>(
      `[data-stop="${stop}"]`,
    );
    if (station?.offsetParent) station.scrollIntoView({ block: "nearest" });
  }, [asked, step, diagram.trace]);

  /** Shows a step, or the map at rest. */
  const show = (next: number | null) => {
    started.current = true;
    setAsked(true);
    setStep(next);
    if (next === null) setPlaying(false);
  };

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    show(step === null || step === last ? 0 : step + 1);
    setPlaying(true);
  };

  return (
    <figure
      ref={figureRef}
      className={cn("@container flex flex-col", className)}
    >
      <div
        role="img"
        aria-label={diagram.description}
        className={cn(
          "flex w-full flex-col justify-center",
          fit &&
            "xl:min-h-[13rem] xl:grow xl:items-center xl:[container-type:size]",
        )}
      >
        <WideMap
          diagram={diagram}
          layout={wide}
          line={WIDE.line}
          step={step}
          fit={fit}
        />
        <TallMap diagram={diagram} layout={tall} line={TALL.line} step={step} />
      </div>

      <JourneySign
        highlight={diagram.highlight}
        steps={diagram.trace.map(({ text }) => text)}
        step={step}
        playing={playing}
        onToggle={toggle}
        onStep={(next) => show(next > last ? null : next)}
      />
      <p className="sr-only" aria-live="polite">
        {asked && step !== null
          ? `${t("step", { current: step + 1, total: last + 1 })}. ${diagram.trace[step].text}`
          : null}
      </p>

      {hasTrace && !compact ? (
        <figcaption className="mt-5 low:mt-3">
          <ol className="grid gap-x-5 gap-y-3 @xl:grid-cols-2 @3xl:grid-cols-4">
            {diagram.trace.map(({ text }, i) => (
              <li key={text}>
                <button
                  type="button"
                  aria-pressed={step === i}
                  onClick={() => {
                    setPlaying(false);
                    show(step === i ? null : i);
                  }}
                  className={cn(
                    "group/step flex h-full w-full cursor-pointer flex-col text-left text-[0.9375rem] leading-normal transition-colors hover:text-foreground",
                    step === i ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mb-2 block h-1 w-full transition-colors",
                      step !== null && i <= step
                        ? "bg-route"
                        : "bg-track group-hover/step:bg-input",
                    )}
                  />
                  {text}
                </button>
              </li>
            ))}
          </ol>
        </figcaption>
      ) : null}
    </figure>
  );
}
