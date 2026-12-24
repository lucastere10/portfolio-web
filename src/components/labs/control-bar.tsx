"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

type ControlBarProps = {
  isRunning: boolean;
  onRun: () => void;
  onPause?: () => void;
  onReset: () => void;
  runLabel?: string;
};

export function ControlBar({
  isRunning,
  onRun,
  onPause,
  onReset,
  runLabel,
}: ControlBarProps) {
  const t = useTranslations("labDemo");

  return (
    <div className="lab-controls flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onRun}
        disabled={isRunning}
        className="btn btn-primary"
      >
        <Play aria-hidden="true" className="h-4 w-4" />
        {runLabel ?? t("run")}
      </button>
      {onPause ? (
        <button
          type="button"
          onClick={onPause}
          disabled={!isRunning}
          className="btn btn-secondary"
        >
          <Pause aria-hidden="true" className="h-4 w-4" />
          {t("pause")}
        </button>
      ) : null}
      <button type="button" onClick={onReset} className="btn btn-secondary">
        <RotateCcw aria-hidden="true" className="h-4 w-4" />
        {t("reset")}
      </button>
    </div>
  );
}
