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

export function RetryFailureSimulatorDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.retry");
  const factors = SCENARIO_FACTORS[preset];
  const { step, running, run, pause, reset } = useStepPlayback(
    STEP_COUNT,
    Math.round(850 / factors.speed),
  );

  const metrics = useMemo(() => {
    if (step <= 1) {
      return {
        retries: "1/2",
        dlq: "0",
        alert: "alertNo" as const,
        tone: "warning" as const,
      };
    }
    if (step <= 2) {
      return {
        retries: "2/2",
        dlq: "0",
        alert: "alertNo" as const,
        tone: "warning" as const,
      };
    }
    if (step <= 3) {
      return {
        retries: "2/2",
        dlq: "1",
        alert: "alertPending" as const,
        tone: "critical" as const,
      };
    }

    return {
      retries: preset === "outage" ? "4/4" : "2/2",
      dlq: preset === "happy" ? "1" : preset === "degraded" ? "4" : "9",
      alert: "alertSent" as const,
      tone: "critical" as const,
    };
  }, [preset, step]);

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

      <FlowChain
        steps={t.raw("steps") as string[]}
        activeIndex={step}
        orientation="horizontal"
      />
      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
        <MetricCard
          label={t("retries")}
          value={metrics.retries}
          tone={metrics.tone}
        />
        <MetricCard
          label={t("dlq")}
          value={metrics.dlq}
          tone={step >= 3 ? "critical" : "neutral"}
        />
        <MetricCard
          label={t("alert")}
          value={t(metrics.alert)}
          tone={step >= 4 ? "critical" : "warning"}
        />
      </div>

      <SimulationConsole
        lines={(t.raw("logs") as string[]).slice(0, step + 1)}
      />
      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(step, lab.narrative.length - 1)}
      />
    </div>
  );
}
