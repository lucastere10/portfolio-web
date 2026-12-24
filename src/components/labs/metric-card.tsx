import { cn } from "@/lib/utils";

type MetricCardProps = {
  label: string;
  value: string;
  tone?: "neutral" | "good" | "warning" | "critical";
};

/** One simulated reading. The colour only repeats what the value says. */
export function MetricCard({
  label,
  value,
  tone = "neutral",
}: MetricCardProps) {
  return (
    <div className="border-t border-border pt-2">
      <p className="label">{label}</p>
      <p
        key={value}
        className={cn(
          "anim-metric-pop text-xl font-semibold tabular-nums",
          tone === "warning" && "text-[var(--status-warn)]",
          tone === "critical" && "text-destructive",
        )}
      >
        {value}
      </p>
    </div>
  );
}
