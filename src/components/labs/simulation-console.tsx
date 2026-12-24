"use client";

import { useTranslations } from "next-intl";

type SimulationConsoleProps = {
  lines: string[];
};

export function SimulationConsole({ lines }: SimulationConsoleProps) {
  const t = useTranslations("labDemo");

  return (
    <div className="lab-console">
      <p className="label mb-2">{t("events")}</p>
      <div
        role="log"
        aria-label={t("events")}
        tabIndex={0}
        className="flex h-32 flex-col gap-1 overflow-auto rounded-md bg-surface px-4 py-3"
      >
        {lines.map((line, index) => (
          <p
            key={`${line}-${index}`}
            className="anim-fade-in-line font-mono text-[0.8125rem] leading-relaxed"
          >
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
