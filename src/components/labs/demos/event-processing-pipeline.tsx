"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ControlBar } from "@/components/labs/control-bar";
import { useStepPlayback } from "@/components/labs/demo-utils";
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

const STEP_COUNT = 5;

export function EventProcessingPipelineDemo({
  lab,
}: Readonly<{ lab: LabDefinition }>) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.eventPipeline");
  const factors = SCENARIO_FACTORS[preset];
  const { step, running, run, pause, reset } = useStepPlayback(
    STEP_COUNT,
    Math.round(800 / factors.speed),
  );

  const throughput = useMemo(
    () => Math.max(70, Math.round(step * 310 * factors.speed)),
    [factors.speed, step],
  );

  const pipeline = t.raw("steps") as string[];
  const logs = (t.raw("logs") as string[]).slice(0, step + 1);

  return (
    <div className="lab-demo m-each">
      <ScenarioPresetBar
        value={preset}
        onChange={(nextPreset) => {
          setPreset(nextPreset);
          track("preset_select", nextPreset);
        }}
      />
      <ControlBar
        isRunning={running}
        onRun={() => {
          track("control_run", preset);
          run();
        }}
        onPause={() => {
          track("control_pause", preset);
          pause();
        }}
        onReset={() => {
          track("control_reset", preset);
          reset();
        }}
        runLabel={t("run")}
      />

      <FlowChain steps={pipeline} activeIndex={step} orientation="horizontal" />

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
        <MetricCard
          label={t("throughput")}
          value={t("perMinute", { value: throughput })}
          tone="good"
        />
        <MetricCard
          label={t("lag")}
          value={`${Math.round(Math.max(22, 120 - step * 21) / factors.speed)} ms`}
          tone={step < 2 ? "warning" : "good"}
        />
        <MetricCard
          label={t("confidence")}
          value={`${68 + step * 7}%`}
          tone={step > 2 ? "good" : "warning"}
        />
      </div>

      <SimulationConsole lines={logs} />
      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(step, lab.narrative.length - 1)}
      />
    </div>
  );
}
