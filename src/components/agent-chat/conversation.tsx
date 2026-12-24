"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { LineMark } from "@/components/route-map/line-stop";
import type { RouteStop } from "@/content/route-map";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { MessageContent } from "./message-content";
import type { ChatEntry } from "./use-agent-chat";

export function Conversation({
  messages,
  stops,
  nameOf,
  loading,
  onAsk,
  onVisit,
  className,
}: {
  messages: ChatEntry[];
  /** Pages the last answer leads to. */
  stops: RouteStop[];
  /** Name of a page, by path. */
  nameOf: (path: string) => string | undefined;
  loading: boolean;
  onAsk: (question: string) => void;
  onVisit: (key: string) => void;
  className?: string;
}) {
  const t = useTranslations("agent");
  const logRef = useRef<HTMLDivElement>(null);

  /* The current question goes to the top, with its answer right below. */
  useEffect(() => {
    const log = logRef.current;
    const questions = log?.querySelectorAll<HTMLElement>("[data-question]");
    const last = questions?.[questions.length - 1];
    if (log && last) log.scrollTop = last.offsetTop;
  }, [messages, loading]);

  return (
    <div
      ref={logRef}
      role="log"
      aria-label={t("messages")}
      aria-busy={loading}
      tabIndex={0}
      className={cn("relative overflow-y-auto overscroll-contain", className)}
    >
      <ol className="flex flex-col gap-3 pb-12">
        {messages.map((message) =>
          message.role === "user" ? (
            <li
              key={message.id}
              data-question
              className="pt-1 text-lg font-semibold [&:not(:first-child)]:mt-5"
            >
              <span className="sr-only">{t("you")}: </span>
              {message.content}
            </li>
          ) : (
            <li
              key={message.id}
              className="anim-fade-in-line max-w-[56ch] [overflow-wrap:anywhere]"
            >
              <MessageContent content={message.content} nameOf={nameOf} />
              {message.retry ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onAsk(message.retry ?? "")}
                  className="btn btn-secondary mt-3"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  {t("retry")}
                </button>
              ) : null}
            </li>
          ),
        )}
        {loading ? (
          <li className="text-muted-foreground">{t("thinking")}…</li>
        ) : stops.length > 0 ? (
          <li className="hidden xl:block">
            <span className="label">{t("related")}</span>
            <ul className="mt-1 flex flex-col items-start gap-1">
              {stops.map((stop) => (
                <li key={stop.key} className="flex items-center gap-2.5">
                  <LineMark line={stop.line} />
                  <Link
                    href={`/${stop.key}`}
                    onClick={() => onVisit(stop.key)}
                    className="link"
                  >
                    {stop.name}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ) : null}
      </ol>
      {/* A long answer fades out at the edge, so it is clear that it goes on. At
          the end of the scroll this only covers the padding. */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky bottom-0 -mt-12 h-12 bg-linear-to-t from-background to-transparent"
      />
    </div>
  );
}
