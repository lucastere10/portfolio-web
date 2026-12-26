"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import { AgentStatus } from "@/components/agent-chat/agent-status";
import { Conversation } from "@/components/agent-chat/conversation";
import { QuestionForm } from "@/components/agent-chat/question-form";
import { questionsLeft, toTurns } from "@/components/agent-chat/turns";
import { useAgentChat } from "@/components/agent-chat/use-agent-chat";
import { NextScreen } from "@/components/layout/next-screen";
import { TEXT } from "@/components/route-map/build";
import { RouteMap, type RouteStatus } from "@/components/route-map/route-map";
import { RouteStrip } from "@/components/route-map/route-strip";
import type { LineId, RouteLine } from "@/content/route-map";
import type { HomePage } from "@/content/schemas";
import { when } from "@/lib/motion";
import { answerStops } from "@/lib/agent/answer-stops";
import { matchKey } from "@/lib/agent/match-key";
import { Headline, LineLegend } from "./opening-text";
import {
  trackContentLinkClick,
  trackSiteInteraction,
} from "@/lib/analytics/labs-analytics";
import { cn } from "@/lib/utils";

const loadFeatures = () =>
  import("@/components/agent-chat/motion-features").then(
    (features) => features.default,
  );

/** The question field changes place, and the rest makes room for it. */
const MOVE = { duration: 0.65, ease: [0.22, 1, 0.36, 1] } as const;
/** What leaves goes up, with the field. What comes back comes from there. */
const ABOVE = {
  initial: { opacity: 0, y: -24 },
  animate: { opacity: 1, y: 0, transition: { ...MOVE, delay: 0.15 } },
  exit: { opacity: 0, y: -24, transition: { duration: 0.2 } },
};
const BELOW = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { ...MOVE, delay: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

/**
 * The opening: ask the agent, and watch the question go through its real parts
 * until it reaches the pages that answer it. With the first question the title
 * leaves, the field goes to the top and the whole column is the conversation.
 */
export function HomeHero({
  content,
  lines,
  start,
  next,
}: {
  content: Pick<HomePage, "role" | "headline" | "agent">;
  lines: RouteLine[];
  /** Station shown before the first question. */
  start: string;
  /** Name of the part of the page below. */
  next: string;
}) {
  const t = useTranslations("agent");
  const nav = useTranslations("nav");
  const map = useTranslations("routeMap");
  const inputId = useId();
  const { messages, response, loading, sessionId, ask, reset } = useAgentChat();
  const openedOnce = useRef(false);
  const fieldRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** Line of the legend under the mouse. */
  const [highlight, setHighlight] = useState<LineId | null>(null);
  /** Station under the mouse, on the map or in the pages of the answer. */
  const [preview, setPreview] = useState<string | null>(null);
  /** Back from a conversation: the entrance does not play again. */
  const [returned, setReturned] = useState(false);

  const turns = useMemo(() => toTurns(messages), [messages]);
  const talking = turns.length > 0;

  const failed = Boolean(messages.at(-1)?.retry);
  const status: RouteStatus = loading
    ? "asking"
    : failed
      ? "failed"
      : response
        ? "answered"
        : "idle";

  const stopByKey = useMemo(
    () =>
      new Map(
        lines.flatMap((line) => line.stops.map((stop) => [stop.key, stop])),
      ),
    [lines],
  );
  const route =
    status === "answered" && response
      ? answerStops(
          response.message,
          response.matches.map(matchKey),
          new Map([...stopByKey].map(([key, { name }]) => [key, name])),
        )
      : [start];
  const stops = route.flatMap((key) => stopByKey.get(key) ?? []);

  const handleAsk = useCallback(
    (question: string) => {
      if (!openedOnce.current) {
        openedOnce.current = true;
        trackSiteInteraction("hero-chat", "chat_opened", {
          session_id: sessionId ?? undefined,
        });
      }
      /* What was under the mouse may leave without telling. */
      setHighlight(null);
      setPreview(null);
      /* On a phone, the suggestions are further down than the answer. */
      if (window.scrollY > 0) window.scrollTo({ top: 0 });
      void ask(question);
    },
    [ask, sessionId],
  );

  const handleReset = () => {
    trackSiteInteraction("hero-chat", "conversation_reset", {
      value: turns.length,
      session_id: sessionId ?? undefined,
    });
    setPreview(null);
    setReturned(true);
    reset();
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  const handleVisit = (key: string) => {
    const match =
      status === "answered"
        ? response?.matches.find((item) => matchKey(item) === key)
        : undefined;
    const slug = key.slice(key.indexOf("/") + 1);
    if (match) {
      trackSiteInteraction("hero-chat", "match_click", {
        label: slug,
        value: Math.round(match.score * 100),
        session_id: sessionId ?? undefined,
      });
    }
    trackContentLinkClick(`/${key}`, slug);
  };

  const sections: Record<string, string> = {
    "/work": nav("work"),
    "/projects": nav("projects"),
    "/labs": nav("labs"),
    "/about": nav("about"),
    "/contact": nav("contact"),
  };
  const nameOf = (path: string) =>
    sections[path] ?? stopByKey.get(path.slice(1))?.name;

  return (
    <section
      id="agent"
      data-screen
      data-enter={returned ? undefined : "play"}
      className="screen overflow-x-clip"
    >
      <div
        className={cn(
          "page grid gap-x-16 lg:grid-cols-[minmax(0,31rem)_minmax(0,1fr)] xl:grow xl:grid-cols-[31rem_minmax(0,1fr)] xl:gap-x-0",
          talking && "lg:mb-auto lg:pt-4 xl:pt-0",
        )}
      >
        <LazyMotion features={loadFeatures} strict>
          <MotionConfig reducedMotion="user">
            <div
              className={cn(
                "relative grid grid-cols-[minmax(0,1fr)] content-start xl:content-stretch",
                talking
                  ? "xl:grid-rows-[auto_minmax(0,1fr)] xl:pt-4 low:pt-1.5"
                  : "lg:content-center xl:grid-rows-[1fr_auto_1fr]",
              )}
            >
              {talking ? (
                <>
                  <h1 className="sr-only">{content.headline.join(" ")}</h1>
                  <label htmlFor={inputId} className="sr-only">
                    {content.agent.label}
                  </label>
                </>
              ) : null}

              <AnimatePresence initial={false} mode="popLayout">
                {talking ? null : (
                  <m.div key="intro" {...ABOVE} className="xl:self-end">
                    <p
                      className="m-rise text-lg text-muted-foreground"
                      style={when(TEXT.role)}
                    >
                      {content.role}
                    </p>
                    <div className="mt-2">
                      <Headline
                        sentences={content.headline}
                        start={TEXT.headline}
                      />
                    </div>
                    <LineLegend
                      label={map("legend")}
                      lines={lines}
                      start={TEXT.legend}
                      onHighlight={setHighlight}
                      className="mt-5 flex flex-wrap gap-x-6 gap-y-2 low:mt-3 low:gap-y-1"
                    />
                    <label
                      htmlFor={inputId}
                      style={when(TEXT.label)}
                      className="m-rise mb-2.5 mt-6 low:mt-4 block text-balance text-lg font-semibold"
                    >
                      {content.agent.label}
                    </label>
                  </m.div>
                )}
              </AnimatePresence>

              <m.div
                layout="position"
                transition={MOVE}
                className="relative z-10"
              >
                <QuestionForm
                  id={inputId}
                  formRef={fieldRef}
                  inputRef={inputRef}
                  onAsk={handleAsk}
                  busy={loading}
                  placeholder={t(talking ? "placeholderNext" : "placeholder")}
                  style={when(TEXT.field.delay, TEXT.field.duration)}
                  className="m-wipe"
                />
              </m.div>

              <AnimatePresence initial={false} mode="popLayout">
                {talking ? (
                  <m.div key="conversation" {...BELOW} className="xl:relative">
                    <Conversation
                      turns={turns}
                      stops={status === "answered" ? stops : []}
                      suggestions={
                        failed
                          ? []
                          : questionsLeft(
                              content.agent.questions,
                              turns,
                              /* Many pages already are a lot to choose from. */
                              stops.length > 3 ? 1 : 2,
                            )
                      }
                      nameOf={nameOf}
                      loading={loading}
                      onAsk={handleAsk}
                      onVisit={handleVisit}
                      onPreview={setPreview}
                      onReset={handleReset}
                      className="pt-6 xl:absolute xl:inset-0 low:pt-3.5"
                    />
                  </m.div>
                ) : (
                  <m.div key="start" {...BELOW} className="pt-4">
                    <h2 className="sr-only">{t("suggestions")}</h2>
                    <ul className="flex flex-col items-start">
                      {content.agent.questions.map((question, i) => (
                        <li
                          key={question}
                          style={when(
                            TEXT.questions.delay + i * TEXT.questions.step,
                            TEXT.questions.duration,
                          )}
                          className="m-wipe"
                        >
                          <button
                            type="button"
                            onClick={() => handleAsk(question)}
                            className="link min-h-11 cursor-pointer py-1.5 text-left"
                          >
                            {question}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <AgentStatus className="m-fade mt-3 [--d:1.4s]" />
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </MotionConfig>
        </LazyMotion>

        <RouteStrip
          stops={stops}
          status={status}
          onVisit={handleVisit}
          className={cn(
            "mt-10 [--after:1.1s] lg:mt-0 xl:hidden",
            /* On a phone the conversation has the pages itself. */
            talking ? "max-lg:hidden" : "lg:self-center",
          )}
        />
      </div>

      <RouteMap
        lines={lines}
        route={route}
        status={status}
        highlight={highlight}
        preview={preview}
        onPreview={setPreview}
        fieldRef={fieldRef}
        talking={talking}
        returned={returned}
        onVisit={handleVisit}
        className="absolute bottom-[3.75rem] right-[var(--gutter)] top-3 hidden low:top-0 xl:block"
        /* Starts where the question field ends. */
        style={{ left: "calc(var(--gutter) + 31rem)" }}
      />
      <NextScreen to="cases" label={next} />
    </section>
  );
}
