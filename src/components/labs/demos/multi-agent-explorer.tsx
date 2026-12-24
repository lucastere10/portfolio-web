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
import { useLabAnalytics } from "@/components/labs/use-lab-analytics";
import type { LabDefinition } from "@/content/schemas";

const STEP_COUNT = 5;

export function MultiAgentExplorerDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.multi");
  const factors = SCENARIO_FACTORS[preset];
  const { step, running, run, pause, reset } = useStepPlayback(
    STEP_COUNT,
    Math.round(1000 / factors.speed),
  );

  const comparison = useMemo(() => {
    const traditionalLead = Math.max(0, step - (preset === "happy" ? 1 : 0));
    return {
      traditionalLead,
      speedGain: Math.max(8, Math.round(step * 18 * factors.speed)),
      parallelism: Math.max(
        1,
        Math.round(Math.min(1 + step, STEP_COUNT) * factors.reliability),
      ),
    };
  }, [factors.reliability, factors.speed, preset, step]);

  function handlePresetChange(nextPreset: ScenarioPreset) {
    setPreset(nextPreset);
    track("preset_select", nextPreset);
  }

  return (
    <div className="lab-demo m-each">
      <ScenarioPresetBar value={preset} onChange={handlePresetChange} />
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

      <div className="grid gap-10 sm:grid-cols-2 xl:grid-cols-3">
        <section>
          <h2 className="title-3 mb-3">{t("traditional")}</h2>
          <FlowChain
            steps={t.raw("traditionalSteps") as string[]}
            activeIndex={comparison.traditionalLead}
          />
        </section>
        <section>
          <h2 className="title-3 mb-3">{t("agentic")}</h2>
          <FlowChain
            steps={t.raw("agenticSteps") as string[]}
            activeIndex={step}
          />
        </section>
        <div className="grid content-start gap-x-6 gap-y-5 sm:col-span-2 sm:grid-cols-3 xl:col-span-1 xl:grid-cols-1">
          <MetricCard
            label={t("pace")}
            value={t("faster", { value: comparison.speedGain })}
            tone="good"
          />
          <MetricCard
            label={t("parallelism")}
            value={t("tasks", { value: comparison.parallelism })}
            tone="good"
          />
          <MetricCard
            label={t("confidence")}
            value={`${Math.max(44, Math.round((82 + step * 3) * factors.reliability))}%`}
            tone={step > 2 ? "good" : "neutral"}
          />
        </div>
      </div>

      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(step, lab.narrative.length - 1)}
      />
    </div>
  );
}
