"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MetricCard } from "@/components/labs/metric-card";
import { NarrativeProgress } from "@/components/labs/narrative-progress";
import {
  SCENARIO_FACTORS,
  type ScenarioPreset,
  ScenarioPresetBar,
} from "@/components/labs/scenario-presets";
import { useLabAnalytics } from "@/components/labs/use-lab-analytics";
import type { LabDefinition } from "@/content/schemas";

const levels = [100, 1000, 10000] as const;

export function AutoscalingSimulatorDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const [traffic, setTraffic] = useState<number>(1000);
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.autoscaling");
  const locale = useLocale();
  const format = (value: number) => value.toLocaleString(locale);
  const factors = SCENARIO_FACTORS[preset];

  const state = useMemo(() => {
    const instances = Math.max(2, Math.round((traffic / 700) * factors.cost));
    const latency = Math.round((95 + traffic / 120) / factors.speed);
    const cost = ((traffic / 280) * factors.cost).toFixed(2);

    return { instances, latency, cost };
  }, [factors.cost, factors.speed, traffic]);

  const stage = traffic === 100 ? 0 : traffic === 1000 ? 2 : 3;

  return (
    <div className="lab-demo m-each">
      <ScenarioPresetBar
        value={preset}
        onChange={(nextPreset) => {
          setPreset(nextPreset);
          track("preset_select", nextPreset);
        }}
      />
      <div className="lab-controls">
        <label htmlFor="traffic" className="mb-2 block font-semibold">
          {t("traffic", { value: format(traffic) })}
        </label>
        <input
          id="traffic"
          name="traffic"
          type="range"
          min={0}
          max={2}
          step={1}
          value={levels.indexOf(traffic as (typeof levels)[number])}
          onChange={(e) => {
            const nextTraffic = levels[Number(e.target.value)];
            setTraffic(nextTraffic);
            track("traffic_change", `${nextTraffic}`);
          }}
          className="w-full accent-[var(--brand)]"
        />
        <div className="mt-1 flex justify-between text-[0.875rem] tabular-nums text-muted-foreground">
          {levels.map((level) => (
            <span key={level}>{format(level)} req/s</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
        <MetricCard
          label={t("instances")}
          value={`${state.instances}`}
          tone={state.instances > 8 ? "warning" : "good"}
        />
        <MetricCard
          label={t("latency")}
          value={`${state.latency} ms`}
          tone={state.latency > 150 ? "warning" : "good"}
        />
        <MetricCard
          label={t("cost")}
          value={`US$ ${state.cost}`}
          tone={traffic >= 10000 ? "warning" : "neutral"}
        />
      </div>

      <p className="max-w-[72ch] text-lg">
        {t("reading", {
          traffic: format(traffic),
          instances: state.instances,
        })}
      </p>

      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(stage, lab.narrative.length - 1)}
      />
    </div>
  );
}
