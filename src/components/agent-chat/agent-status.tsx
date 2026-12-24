"use client";

import { useTranslations } from "next-intl";
import { useAgentHealth } from "@/hooks/use-agent-health";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Whether the agent can answer now, and where to read how it was built. */
export function AgentStatus({ className }: { className?: string }) {
  const t = useTranslations("agent");
  const { status } = useAgentHealth();
  const offline = status === "error" || status === "unreachable";
  const text =
    status === "ok"
      ? t("statusOk")
      : status === "starting"
        ? t("statusStarting")
        : status === "degraded"
          ? t("statusDegraded")
          : t("statusOffline");

  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-2.5 text-[0.9375rem] text-muted-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-2 w-2 shrink-0 -translate-y-px rounded-full",
          status === "ok"
            ? "bg-[var(--status-ok)]"
            : offline
              ? "bg-[var(--status-off)]"
              : "bg-[var(--status-warn)]",
        )}
      />
      <span role="status">{text}</span>
      {offline ? (
        <Link href="/contact" className="link">
          {t("contact")}
        </Link>
      ) : (
        <Link href="/projects/portfolio-agent" className="link">
          {t("howItWorks")}
        </Link>
      )}
    </p>
  );
}
