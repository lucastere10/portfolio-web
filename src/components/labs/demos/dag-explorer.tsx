"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import {
  Background,
  Controls,
  Position,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { MetricCard } from "@/components/labs/metric-card";
import { NarrativeProgress } from "@/components/labs/narrative-progress";
import {
  SCENARIO_FACTORS,
  type ScenarioPreset,
  ScenarioPresetBar,
} from "@/components/labs/scenario-presets";
import { useLabAnalytics } from "@/components/labs/use-lab-analytics";
import type { LabDefinition } from "@/content/schemas";

const taskOrder = ["extract", "transform", "validate", "load"] as const;

type TaskStatus = "idle" | "running" | "failed" | "done";

const STATUS_COLOR: Record<TaskStatus, string> = {
  idle: "var(--input)",
  running: "var(--status-warn)",
  failed: "var(--destructive)",
  done: "var(--status-ok)",
};

const NARROW = "(max-width: 40rem)";

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function DagExplorerDemo({ lab }: { lab: LabDefinition }) {
  const [preset, setPreset] = useState<ScenarioPreset>("happy");
  const [failedTask, setFailedTask] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const track = useLabAnalytics(lab.slug);
  const t = useTranslations("labDemo.dag");
  const factors = SCENARIO_FACTORS[preset];
  /* A row of four tasks is unreadable on a phone, so there it stacks. */
  const narrow = useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );

  const nodes: Node[] = useMemo(
    () =>
      taskOrder.map((task, index) => {
        const status: TaskStatus =
          failedTask === task
            ? "failed"
            : index === activeIndex
              ? "running"
              : index < activeIndex
                ? "done"
                : "idle";
        return {
          id: task,
          position: narrow ? { x: 0, y: index * 90 } : { x: index * 240, y: 0 },
          data: { label: `${t(`tasks.${task}`)}: ${t(`status.${status}`)}` },
          sourcePosition: narrow ? Position.Bottom : Position.Right,
          targetPosition: narrow ? Position.Top : Position.Left,
          style: {
            width: 210,
            border: `2px solid ${STATUS_COLOR[status]}`,
            borderRadius: 6,
            padding: 12,
            fontSize: 14,
            background: "var(--background)",
            color: "var(--foreground)",
          },
        };
      }),
    [activeIndex, failedTask, narrow, t],
  );

  const edges: Edge[] = [
    { id: "e1", source: "extract", target: "transform", animated: true },
    { id: "e2", source: "transform", target: "validate", animated: true },
    { id: "e3", source: "validate", target: "load", animated: true },
  ];

  function failTask(task: "transform" | "validate") {
    setFailedTask(task);
    setActiveIndex(taskOrder.indexOf(task));
    track("task_fail", task);
  }

  function rerun() {
    if (failedTask) {
      setActiveIndex(
        taskOrder.indexOf(failedTask as (typeof taskOrder)[number]) + 1,
      );
      track("task_rerun", failedTask);
      setFailedTask(null);
      return;
    }

    setActiveIndex((prev) => (prev >= 3 ? 3 : prev + 1));
    track("task_advance", taskOrder[Math.min(activeIndex + 1, 3)]);
  }

  function reset() {
    setFailedTask(null);
    setActiveIndex(0);
    track("control_reset", preset);
  }

  return (
    <div className="lab-demo m-each">
      <ScenarioPresetBar
        value={preset}
        onChange={(nextPreset) => {
          setPreset(nextPreset);
          track("preset_select", nextPreset);
          if (nextPreset === "outage") {
            setFailedTask("transform");
            setActiveIndex(1);
          }
          if (nextPreset === "degraded") {
            setFailedTask(null);
            setActiveIndex(1);
          }
          if (nextPreset === "happy") {
            setFailedTask(null);
            setActiveIndex(0);
          }
        }}
      />
      <div className="lab-controls flex flex-wrap gap-2">
        <button type="button" onClick={rerun} className="btn btn-primary">
          {failedTask ? t("retry") : t("advance")}
        </button>
        <button
          type="button"
          onClick={() => failTask("transform")}
          className="btn btn-secondary"
        >
          {t("failTransform")}
        </button>
        <button
          type="button"
          onClick={() => failTask("validate")}
          className="btn btn-secondary"
        >
          {t("failValidate")}
        </button>
        <button type="button" onClick={reset} className="btn btn-secondary">
          {t("reset")}
        </button>
      </div>

      <div className="h-96 overflow-hidden rounded-md sm:h-56 border border-border bg-surface">
        <ReactFlow
          key={narrow ? "stacked" : "row"}
          nodes={nodes}
          edges={edges}
          fitView
          zoomOnScroll={false}
          preventScrolling={false}
        >
          <Controls showInteractive={false} />
          <Background gap={18} size={1} />
        </ReactFlow>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
        <MetricCard
          label={t("activeTask")}
          value={t(`tasks.${taskOrder[Math.min(activeIndex, 3)]}`)}
          tone="neutral"
        />
        <MetricCard
          label={t("retries")}
          value={failedTask ? "1" : "0"}
          tone={failedTask ? "warning" : "good"}
        />
        <MetricCard
          label={t("health")}
          value={
            failedTask
              ? t("degraded")
              : preset === "outage"
                ? t("critical")
                : t("healthy")
          }
          tone={
            failedTask || preset === "outage"
              ? "critical"
              : factors.reliability < 0.8
                ? "warning"
                : "good"
          }
        />
      </div>

      <NarrativeProgress
        items={lab.narrative}
        activeIndex={Math.min(activeIndex, lab.narrative.length - 1)}
      />
    </div>
  );
}
