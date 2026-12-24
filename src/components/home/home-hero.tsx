"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AgentStatus } from "@/components/agent-chat/agent-status";
import { Conversation } from "@/components/agent-chat/conversation";
import { QuestionForm } from "@/components/agent-chat/question-form";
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

/**
 * The opening: ask the agent, and watch the question go through its real parts
 * until it reaches the pages that answer it.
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
  const { messages, response, loading, sessionId, ask } = useAgentChat();
  const openedOnce = useRef(false);
  /** Line of the legend under the mouse. */
  const [highlight, setHighlight] = useState<LineId | null>(null);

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
      void ask(question);
    },
    [ask, sessionId],
  );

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
      data-enter="play"
      className="screen overflow-x-clip"
    >
      <div className="page grid gap-x-16 lg:grid-cols-[minmax(0,31rem)_minmax(0,1fr)] xl:grow xl:grid-cols-[31rem_minmax(0,1fr)] xl:grid-rows-[1fr_auto_1fr] xl:gap-x-0">
        <div className="lg:col-start-1 xl:self-end">
          <p
            className="m-rise text-lg text-muted-foreground"
            style={when(TEXT.role)}
          >
            {content.role}
          </p>
          <div className="mt-2">
            <Headline sentences={content.headline} start={TEXT.headline} />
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
        </div>

        <QuestionForm
          id={inputId}
          onAsk={handleAsk}
          busy={loading}
          style={when(TEXT.field.delay, TEXT.field.duration)}
          className="m-wipe relative z-10 lg:col-start-1"
        />

        <div className="lg:col-start-1 xl:relative">
          {messages.length === 0 ? (
            <div className="pt-4">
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
            </div>
          ) : (
            <Conversation
              messages={messages}
              stops={status === "answered" ? stops : []}
              nameOf={nameOf}
              loading={loading}
              onAsk={handleAsk}
              onVisit={handleVisit}
              className="mt-5 max-h-[60svh] xl:absolute xl:inset-x-0 xl:bottom-0 xl:top-4 xl:mt-0 xl:max-h-none"
            />
          )}
        </div>

        <RouteStrip
          stops={stops}
          status={status}
          onVisit={handleVisit}
          className="mt-10 [--after:1.1s] lg:col-start-2 lg:row-start-1 lg:row-end-4 lg:mt-0 lg:self-center xl:hidden"
        />
      </div>

      <RouteMap
        lines={lines}
        route={route}
        status={status}
        highlight={highlight}
        onVisit={handleVisit}
        className="absolute bottom-[3.75rem] right-[var(--gutter)] top-3 hidden low:top-0 xl:block"
        /* Starts where the question field ends, and shares its center. */
        style={{ left: "calc(var(--gutter) + 31rem)" }}
      />
      <NextScreen to="cases" label={next} />
    </section>
  );
}
