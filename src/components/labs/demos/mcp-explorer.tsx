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
import { SimulationConsole } from "@/components/labs/simulation-console";
import { useLabAnalytics } from "@/components/labs/use-lab-analytics";
import type { LabDefinition } from "@/content/schemas";

const stages = ["agent", "server", "github", "jira", "database"] as const;
type Stage = (typeof stages)[number];

const HOP_LATENCY_MS: Record<Stage, number> = {
  agent: 31,
  server: 24,
  github: 63,
  jira: 57,
  database: 42,
};

export function McpExplorerDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const [selected, setSelected] = useState<Stage>(stages[0]);
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.mcp");
  const factors = SCENARIO_FACTORS[preset];
  const selectedIndex = stages.indexOf(selected);
  const logs = stages
    .slice(0, selectedIndex + 1)
    .map((stage) => t("log", { stage: t(`${stage}.title`) }));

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
          steps={stages.map((stage) => t(`${stage}.title`))}
          activeIndex={selectedIndex}
          orientation="horizontal"
          onSelect={(index) => {
            setSelected(stages[index]);
            track("stage_select", stages[index]);
          }}
        />
      </div>

      <p className="max-w-[72ch] text-lg">{t(`${selected}.body`)}</p>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
        <MetricCard
          label={t("stage")}
          value={t("of", { step: selectedIndex + 1, total: stages.length })}
          tone="neutral"
        />
        <MetricCard
          label={t("latency")}
          value={`${Math.round(HOP_LATENCY_MS[selected] / factors.speed)} ms`}
          tone="good"
        />
        <MetricCard
          label={t("trace")}
          value={`${Math.round((selectedIndex + 1) * 20 * factors.reliability)}%`}
          tone={selectedIndex > 2 ? "good" : "warning"}
        />
      </div>

      <SimulationConsole lines={logs} />
      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(selectedIndex, lab.narrative.length - 1)}
      />
    </div>
  );
}
