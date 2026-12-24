"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { MetricCard } from "@/components/labs/metric-card";
import { NarrativeProgress } from "@/components/labs/narrative-progress";
import {
  type ScenarioPreset,
  ScenarioPresetBar,
} from "@/components/labs/scenario-presets";
import { useLabAnalytics } from "@/components/labs/use-lab-analytics";
import type { LabDefinition } from "@/content/schemas";
import { cn } from "@/lib/utils";

export function DataDriftDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const [drift, setDrift] = useState(25);
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.drift");

  const metrics = useMemo(() => {
    const accuracy = Math.max(45, 96 - drift * 0.5);
    const precision = Math.max(38, 93 - drift * 0.58);
    const recall = Math.max(35, 91 - drift * 0.62);

    return { accuracy, precision, recall };
  }, [drift]);

  const retrain = drift > 55;
  const stage = retrain ? 3 : drift > 45 ? 2 : drift > 25 ? 1 : 0;

  function applyPreset(nextPreset: ScenarioPreset) {
    setPreset(nextPreset);
    track("preset_select", nextPreset);

    if (nextPreset === "happy") {
      setDrift(20);
    }
    if (nextPreset === "degraded") {
      setDrift(48);
    }
    if (nextPreset === "outage") {
      setDrift(82);
    }
  }

  return (
    <div className="lab-demo m-each">
      <ScenarioPresetBar value={preset} onChange={applyPreset} />
      <div className="lab-controls">
        <label htmlFor="drift" className="mb-2 block font-semibold">
          {t("level", { value: drift })}
        </label>
        <input
          id="drift"
          name="drift"
          type="range"
          min={0}
          max={100}
          value={drift}
          onChange={(e) => {
            const nextDrift = Number(e.target.value);
            setDrift(nextDrift);
            track("drift_change", `${Math.round(nextDrift / 10) * 10}`);
          }}
          className="w-full accent-[var(--brand)]"
        />
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
        <MetricCard
          label={t("accuracy")}
          value={`${metrics.accuracy.toFixed(1)}%`}
          tone={metrics.accuracy < 70 ? "critical" : "good"}
        />
        <MetricCard
          label={t("precision")}
          value={`${metrics.precision.toFixed(1)}%`}
          tone={metrics.precision < 70 ? "critical" : "good"}
        />
        <MetricCard
          label={t("recall")}
          value={`${metrics.recall.toFixed(1)}%`}
          tone={metrics.recall < 70 ? "critical" : "good"}
        />
      </div>

      <p
        role="status"
        className={cn("max-w-[72ch] text-lg", retrain && "text-destructive")}
      >
        {retrain ? t("retrain") : t("stable")}
      </p>

      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(stage, lab.narrative.length - 1)}
      />
    </div>
  );
}
