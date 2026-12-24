"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type ScenarioPreset = "happy" | "degraded" | "outage";

type ScenarioPresetBarProps = {
  value: ScenarioPreset;
  onChange: (preset: ScenarioPreset) => void;
};

const PRESETS: ScenarioPreset[] = ["happy", "degraded", "outage"];

export const SCENARIO_FACTORS: Record<
  ScenarioPreset,
  { speed: number; reliability: number; cost: number }
> = {
  happy: { speed: 1, reliability: 1, cost: 1 },
  degraded: { speed: 0.75, reliability: 0.78, cost: 1.26 },
  outage: { speed: 0.45, reliability: 0.46, cost: 1.85 },
};

export function ScenarioPresetBar({
  value,
  onChange,
}: Readonly<ScenarioPresetBarProps>) {
  const t = useTranslations("labDemo");

  return (
    <div role="group" aria-label={t("scenario")} className="lab-scenario">
      <p className="label mb-1.5">{t("scenario")}</p>
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-secondary p-1">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={value === preset}
            onClick={() => onChange(preset)}
            className={cn(
              "min-h-10 cursor-pointer rounded-md px-4 text-[0.9375rem] font-medium transition-colors",
              value === preset
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`presets.${preset}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
