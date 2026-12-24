"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Play, Square } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Diagram } from "@/content/diagram";
import { timeFor, when } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { DiagramTracks } from "./diagram-tracks";
import { tallLayout, wideLayout, type Station } from "./layout";

const STEP_MS = 3000;
/** The walkthrough waits for the entrance of the diagram. */
const START_MS = 1400;
/** How long the lines take to cross the diagram, in seconds. */
const BUILD = 0.9;

/** Units of the wide layout: the whole width is always 1200. */
const WIDE = { width: 1200, row: 142, bend: 44, line: 13 };
/** Units of the tall layout: 16 to one rem. */
const TALL = { lane: 38, row: 84, line: 9 };

type StationState = "active" | "key" | "idle";

function StationLabel({
  node,
  state,
}: Pick<Station, "node"> & {
  state: StationState;
}) {
  return (
    <>
      <span
        className={cn(
          "block font-semibold leading-tight transition-colors",
          state === "active" && "text-brand",
        )}
      >
        {node.label}
      </span>
      {node.detail ? (
        <span className="mt-0.5 block text-[0.9375rem] leading-snug text-muted-foreground">
          {node.detail}
        </span>
      ) : null}
    </>
  );
}

export function SystemDiagram({
  diagram,
  autoplay = false,
  compact = false,
  fit = false,
  brief = false,
  className,
}: {
  diagram: Diagram;
  /** Run the walkthrough once, the first time the diagram is on screen. */
  autoplay?: boolean;
  /** One caption that follows the walkthrough, instead of every step. */
  compact?: boolean;
  /** On a computer, takes the height its parent gives instead of its own. */
  fit?: boolean;
  /** Only the steps in the caption, without the text about the key station. */
  brief?: boolean;
  className?: string;
}) {
  const t = useTranslations("diagram");
  const hasTrace = diagram.trace.length > 0;
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);
  const figureRef = useRef<HTMLElement>(null);

  const wide = useMemo(() => wideLayout(diagram, WIDE), [diagram]);
  const tall = useMemo(() => tallLayout(diagram, TALL), [diagram]);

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
      const more = step + 1 < diagram.trace.length;
      setStep(more ? step + 1 : null);
      setPlaying(more);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [step, playing, diagram.trace.length]);

  const running = step !== null;
  const current = running ? diagram.trace[step] : null;
  const active = useMemo(
    () => new Set(current ? current.nodes : []),
    [current],
  );
  const isActive = (edge: { from: string; to: string }) =>
    active.has(edge.from) && active.has(edge.to);
  const stateOf = (id: string): StationState =>
    active.has(id) ? "active" : id === diagram.key ? "key" : "idle";

  const playButton = hasTrace ? (
    <button
      type="button"
      onClick={() => {
        started.current = true;
        setPlaying(!playing);
        setStep(playing ? null : 0);
      }}
      className="btn btn-secondary shrink-0 self-start @2xl:self-center"
    >
      {playing ? (
        <Square aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
      ) : (
        <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
      )}
      {playing ? t("stop") : t("play")}
    </button>
  ) : null;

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
        <div
          aria-hidden="true"
          className="relative hidden @3xl:block"
          style={
            {
              "--u": fit
                ? `min(100cqw / ${wide.width}, (100cqh - 2.5rem) / ${wide.height}, 0.0625rem)`
                : `calc(100cqw / ${wide.width})`,
              width: `calc(var(--u) * ${wide.width})`,
              /* Room for the labels above the first row and below the last. */
              height: `calc(var(--u) * ${wide.height} + 1.5rem)`,
            } as CSSProperties
          }
        >
          <svg
            viewBox={`0 0 ${wide.width} ${wide.height}`}
            style={when(0, BUILD)}
            className="m-wipe absolute inset-x-0 top-0 h-auto w-full overflow-visible"
          >
            <DiagramTracks
              tracks={wide.tracks}
              width={WIDE.line}
              isActive={isActive}
            />
          </svg>
          {wide.stations.map(({ node, center, span, label }) => {
            const state = stateOf(node.id);
            const strong = node.id === diagram.key;
            const place = (y: number) =>
              ({
                left: `calc(var(--u) * ${center.x})`,
                top: `calc(var(--u) * ${y})`,
                ...when(BUILD * timeFor(center.x / wide.width)),
              }) as CSSProperties;
            return (
              <div key={node.id}>
                <span
                  className={cn(
                    "station m-arrive absolute -translate-x-1/2 -translate-y-1/2",
                    strong ? "w-9 border-4" : "w-7",
                  )}
                  data-state={state}
                  style={{
                    ...place(center.y),
                    height: `calc(var(--u) * ${span} + ${strong ? 2.25 : 1.75}rem)`,
                  }}
                />
                <span
                  className={cn(
                    "m-fade absolute w-max -translate-x-1/2 text-center",
                    label === "above" ? "-mt-6 -translate-y-full" : "mt-6",
                  )}
                  style={{
                    ...place(
                      center.y + (label === "above" ? -span / 2 : span / 2),
                    ),
                    maxWidth: `calc(var(--u) * ${(wide.width / (Math.max(...diagram.nodes.map((n) => n.col)) + 1)) * 0.92})`,
                  }}
                >
                  <StationLabel node={node} state={state} />
                </span>
              </div>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="relative @3xl:hidden"
          style={{ height: `${tall.height / 16}rem` }}
        >
          <svg
            viewBox={`0 0 ${tall.width} ${tall.height}`}
            className="m-wipe-down absolute left-0 top-0"
            style={{
              ...when(0, BUILD),
              width: `${tall.width / 16}rem`,
              height: `${tall.height / 16}rem`,
            }}
          >
            <DiagramTracks
              tracks={tall.tracks}
              width={TALL.line}
              isActive={isActive}
            />
          </svg>
          {tall.stations.map(({ node, center, span }) => {
            const state = stateOf(node.id);
            const top = `${center.y / 16}rem`;
            const delay = when(BUILD * timeFor(center.y / tall.height));
            return (
              <div key={node.id}>
                <span
                  className="station m-arrive absolute h-7 -translate-x-1/2 -translate-y-1/2"
                  data-state={state}
                  style={{
                    ...delay,
                    top,
                    left: `${center.x / 16}rem`,
                    width: `${span / 16 + 1.75}rem`,
                  }}
                />
                <span
                  className="m-fade absolute right-0 -translate-y-1/2"
                  style={{
                    ...delay,
                    top,
                    left: `${tall.width / 16 + 0.75}rem`,
                  }}
                >
                  <StationLabel node={node} state={state} />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <figcaption
        className={cn(
          brief ? "mt-5 flex flex-col gap-4 @3xl:flex-row @3xl:gap-8" : "mt-5",
        )}
      >
        {brief ? null : (
          <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-10">
            <p
              className={cn(
                "max-w-[72ch] leading-normal",
                compact && "min-h-[4.5em]",
              )}
            >
              {compact && current ? current.text : diagram.highlight}
            </p>
            {playButton}
          </div>
        )}
        {hasTrace && !compact ? (
          <ol
            className={cn(
              "grid grow gap-x-5 gap-y-3 @xl:grid-cols-2 @3xl:grid-cols-4",
              !brief && "mt-4",
            )}
          >
            {diagram.trace.map(({ text }, i) => (
              <li key={text}>
                <button
                  type="button"
                  aria-pressed={step === i}
                  onClick={() => {
                    started.current = true;
                    setPlaying(false);
                    setStep(step === i ? null : i);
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
        ) : null}
        {brief ? playButton : null}
      </figcaption>
    </figure>
  );
}
