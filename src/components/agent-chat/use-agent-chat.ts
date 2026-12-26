"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { AgentChatResponse, UIChatMessage } from "@/lib/agent/types";
import { trackSiteInteraction } from "@/lib/analytics/labs-analytics";

const SESSION_KEY = "portfolio_agent_session_id";
/** Analytics surface name, kept so history stays comparable. */
const SURFACE = "hero-chat";

export type ChatEntry = UIChatMessage & {
  /** Set on a failed answer: the question to send again. */
  retry?: string;
};

/**
 * The conversation while the site is open, so going to a page of the answer and
 * back does not erase it. In memory only: a reload starts over.
 */
let kept: { messages: ChatEntry[]; response: AgentChatResponse | null } = {
  messages: [],
  response: null,
};

function readSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

async function fetchAgentChat(
  message: string,
  sessionId: string | null,
  attempt = 0,
): Promise<AgentChatResponse> {
  const res = await fetch("/api/agent/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, session_id: sessionId }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    const error = body.error ?? "Agent unavailable";

    // Retry once on cold start (common on the first message).
    if (
      attempt === 0 &&
      (res.status === 502 || error.includes("unavailable"))
    ) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return fetchAgentChat(message, sessionId, 1);
    }
    throw new Error(error);
  }

  return res.json() as Promise<AgentChatResponse>;
}

export function useAgentChat() {
  const t = useTranslations("agent");
  const [messages, setMessages] = useState<ChatEntry[]>(kept.messages);
  const [response, setResponse] = useState(kept.response);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(readSessionId);
  /* Number of the current question. An answer to an older one is ignored. */
  const current = useRef(0);

  useEffect(() => {
    /* A question without its answer yet is not worth keeping. */
    if (!loading) kept = { messages, response };
  }, [messages, response, loading]);

  const ask = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || loading) return;

      const turn = ++current.current;
      const session = sessionId ?? undefined;
      trackSiteInteraction(SURFACE, "message_sent", { session_id: session });

      setMessages((prev) => [
        // Asking again replaces the failed attempt instead of stacking up.
        ...prev.filter((m, i) => {
          const isFailure = m.retry === text;
          const asksFailure = m.role === "user" && prev[i + 1]?.retry === text;
          return !isFailure && !asksFailure;
        }),
        { id: `u-${Date.now()}`, role: "user", content: text },
      ]);
      setLoading(true);

      try {
        const data = await fetchAgentChat(text, sessionId);
        if (turn !== current.current) return;
        try {
          localStorage.setItem(SESSION_KEY, data.session_id);
        } catch {
          // Private mode: the session lasts until the page is closed.
        }
        setSessionId(data.session_id);
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: "assistant", content: data.message },
        ]);
        setResponse(data);
        trackSiteInteraction(SURFACE, "message_received", {
          label: data.tool_used,
          value: data.matches.length,
          session_id: data.session_id,
        });
      } catch (err) {
        if (turn !== current.current) return;
        const reason = err instanceof Error ? err.message : "unknown";
        trackSiteInteraction(SURFACE, "chat_error", {
          label: reason.slice(0, 64),
          session_id: session,
        });
        const content =
          reason === "Agent request timed out"
            ? t("errorTimeout")
            : reason === "Too many requests"
              ? t("errorRateLimited")
              : t("errorUnavailable");
        setMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: "assistant", content, retry: text },
        ]);
      } finally {
        if (turn === current.current) setLoading(false);
      }
    },
    [loading, sessionId, t],
  );

  /** Back to the start. The agent forgets what was said too. */
  const reset = useCallback(() => {
    current.current++;
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Private mode: there was nothing stored.
    }
    setSessionId(null);
    setMessages([]);
    setResponse(null);
    setLoading(false);
  }, []);

  return { messages, response, loading, sessionId, ask, reset };
}
