"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FlowChain } from "@/components/labs/flow-chain";
import { MetricCard } from "@/components/labs/metric-card";
import { NarrativeProgress } from "@/components/labs/narrative-progress";
import {
  SCENARIO_FACTORS,
  type ScenarioPreset,
  ScenarioPresetBar,
} from "@/components/labs/scenario-presets";
import { useLabAnalytics } from "@/components/labs/use-lab-analytics";
import type { LabDefinition } from "@/content/schemas";

const components = ["Cloud Run", "Pub/Sub", "Worker", "BigQuery"];

/** Message keys, in the same order as `components`. */
const componentKeys = ["cloudRun", "pubSub", "worker", "bigQuery"] as const;
const aspects = ["role", "tradeoff", "cost", "scale"] as const;

export function CloudArchitectureExplorerDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const [selected, setSelected] = useState(components[0]);
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.cloud");
  const factors = SCENARIO_FACTORS[preset];
  const index = components.indexOf(selected);
  const key = componentKeys[index];

  return (
    <div className="lab-demo m-each">
      <ScenarioPresetBar
        value={preset}
        onChange={(nextPreset) => {
          setPreset(nextPreset);
          track("preset_select", nextPreset);
        }}
      />
      <div>
        <p className="label mb-3">{t("pick")}</p>
        <FlowChain
          steps={[...components]}
          activeIndex={components.indexOf(selected)}
          orientation="horizontal"
          onSelect={(position) => {
            setSelected(components[position]);
            track("component_select", components[position]);
          }}
        />
      </div>

      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {aspects.map((aspect) => (
          <div key={aspect}>
            <dt className="label">{t(`aspects.${aspect}`)}</dt>
            <dd className="mt-1">{t(`${key}.${aspect}`)}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
        <MetricCard
          label={t("complexity")}
          value={`${Math.round((45 + index * 12) / factors.speed)}%`}
          tone={index > 1 ? "warning" : "neutral"}
        />
        <MetricCard
          label={t("costPressure")}
          value={`${Math.round((22 + index * 9) * factors.cost)}%`}
          tone={index > 2 || preset !== "happy" ? "warning" : "neutral"}
        />
      </div>

      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(index, lab.narrative.length - 1)}
      />
    </div>
  );
}
