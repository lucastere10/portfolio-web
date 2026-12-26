"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import * as m from "motion/react-m";
import { LineMark } from "@/components/route-map/line-stop";
import type { RouteStop } from "@/content/route-map";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { MessageContent } from "./message-content";
import type { Turn } from "./turns";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Comes up into place. `order` is for things that arrive one by one. */
const arrive = (order = 0) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay: order * 0.09, ease: EASE },
});

/**
 * One question at a time: the question is the title, the answer has the room it
 * needs, and the pages it leads to stay in sight below it.
 */
export function Conversation({
  turns,
  stops,
  suggestions,
  nameOf,
  loading,
  onAsk,
  onVisit,
  onPreview,
  onReset,
  className,
}: {
  /** At least one. The last is the one on screen. */
  turns: Turn[];
  /** Pages the last answer leads to. */
  stops: RouteStop[];
  /** What to ask next. */
  suggestions: string[];
  /** Name of a page, by path. */
  nameOf: (path: string) => string | undefined;
  loading: boolean;
  onAsk: (question: string) => void;
  onVisit: (key: string) => void;
  /** A page of the list is under the mouse: the map shows the way to it. */
  onPreview: (key: string | null) => void;
  onReset: () => void;
  className?: string;
}) {
  const t = useTranslations("agent");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const turn = turns[turns.length - 1];
  const previous = turns.slice(0, -1).reverse();
  const { answer } = turn;

  /* A suggestion leaves the page when it is picked, and the focus with it. */
  useEffect(() => {
    if (!loading || document.activeElement instanceof HTMLInputElement) return;
    titleRef.current?.focus({ preventScroll: true });
  }, [turn.id, loading]);

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex shrink-0 items-start justify-between gap-6">
        <m.h2
          key={turn.id}
          {...arrive()}
          ref={titleRef}
          tabIndex={-1}
          className="line-clamp-3 text-[1.375rem] font-semibold leading-tight outline-none [overflow-wrap:anywhere]"
        >
          <span className="sr-only">{t("you")}: </span>
          {turn.question}
        </m.h2>
        <button
          type="button"
          onClick={onReset}
          className="-my-2 min-h-11 shrink-0 cursor-pointer text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {t("newConversation")}
        </button>
      </div>

      <div
        role="log"
        aria-label={t("messages")}
        aria-busy={loading}
        tabIndex={0}
        /* A new question starts from the top. */
        key={`log-${turn.id}`}
        className="relative mt-3 min-h-0 [scrollbar-width:thin] lg:max-h-[45svh] lg:overflow-y-auto lg:pr-3 lg:overscroll-contain xl:max-h-none"
      >
        {answer ? (
          <m.div
            {...arrive()}
            className="max-w-[56ch] pb-6 [overflow-wrap:anywhere]"
          >
            <MessageContent content={answer.content} nameOf={nameOf} />
            {answer.retry ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => onAsk(answer.retry ?? "")}
                className="btn btn-secondary mt-3"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                {t("retry")}
              </button>
            ) : null}
          </m.div>
        ) : (
          <m.p {...arrive(2)} className="pb-6 text-lg text-muted-foreground">
            {t("thinking")}…
          </m.p>
        )}
        {previous.length > 0 ? (
          <details className="pb-6">
            <summary className="label w-fit cursor-pointer hover:text-foreground">
              {t("previous", { count: previous.length })}
            </summary>
            <ol className="mt-3 flex flex-col gap-5">
              {previous.map(({ id, question, answer: earlier }) => (
                <li key={id} className="max-w-[56ch] [overflow-wrap:anywhere]">
                  <p className="font-semibold">{question}</p>
                  {earlier ? (
                    <MessageContent content={earlier.content} nameOf={nameOf} />
                  ) : null}
                </li>
              ))}
            </ol>
          </details>
        ) : null}
        {/* A long answer fades out at the edge, so it is clear that it goes on.
            At the end of the scroll this only covers the padding. */}
        <div
          aria-hidden="true"
          className="pointer-events-none sticky bottom-0 -mt-6 hidden h-6 bg-linear-to-t from-background to-transparent lg:block"
        />
      </div>

      {/* Between lg and xl the strip on the right already has these pages. */}
      {stops.length > 0 ? (
        <div className="shrink-0 border-t pt-2.5 lg:hidden xl:block">
          <h3 className="label">{t("related")}</h3>
          <ul className="mt-1">
            {stops.map((stop, i) => (
              <m.li key={stop.key} data-line={stop.line} {...arrive(i + 2)}>
                <Link
                  href={`/${stop.key}`}
                  onClick={() => onVisit(stop.key)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") onPreview(stop.key);
                  }}
                  onPointerLeave={() => onPreview(null)}
                  onFocus={() => onPreview(stop.key)}
                  onBlur={() => onPreview(null)}
                  className="group flex min-h-11 items-center gap-3 xl:min-h-9 low:min-h-8"
                >
                  <LineMark line={stop.line} />
                  <span className="link min-w-0 group-hover:text-brand group-hover:decoration-current">
                    {stop.name}
                  </span>
                  <span className="ml-auto shrink-0 text-[0.9375rem] text-muted-foreground">
                    {t(`types.${stop.key.split("/")[0] as PageType}`)}
                  </span>
                </Link>
              </m.li>
            ))}
          </ul>
        </div>
      ) : null}

      {!loading && suggestions.length > 0 ? (
        <m.div
          key={`next-${turn.id}`}
          {...arrive(stops.length + 3)}
          className={cn(
            "mt-2 shrink-0 border-t pt-2",
            /* On a low screen the answer needs this room more. */
            stops.length > 3 && "low:hidden",
          )}
        >
          <h3 className="sr-only">{t("next")}</h3>
          <ul className="flex flex-col items-start">
            {suggestions.map((question) => (
              <li key={question} className="low:[&:not(:first-child)]:hidden">
                <button
                  type="button"
                  onClick={() => onAsk(question)}
                  className="link min-h-11 cursor-pointer text-left xl:min-h-9 low:min-h-8"
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </m.div>
      ) : null}
    </div>
  );
}

type PageType = "work" | "projects" | "labs";
