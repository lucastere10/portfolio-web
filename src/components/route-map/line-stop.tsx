import type { CSSProperties } from "react";
import type { LineId } from "@/content/route-map";
import { stopTime, when } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A list drawn as a line: goes first in an `<li className="group/stop relative">`
 * with a `data-line`. The station lights up with the item.
 */
export function LineStop({
  y,
  first,
  last,
  minor = false,
  active = false,
  order = 0,
}: {
  /** Center of the station, from the top of the item. */
  y: string;
  /** Ends of the line. */
  first: boolean;
  last: boolean;
  minor?: boolean;
  active?: boolean;
  /** Place in the line, for the entrance: the line comes down stop by stop. */
  order?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ "--y": y, ...when(stopTime(order)) } as CSSProperties}
      className="absolute inset-y-0 left-0 w-[1.625rem]"
    >
      <span
        className={cn(
          "m-grow-y absolute left-1/2 w-[0.3125rem] -translate-x-1/2 bg-line [--t:0.35s]",
          first ? "top-(--y)" : "top-0",
          last ? "bottom-[calc(100%-var(--y))]" : "bottom-0",
        )}
      />
      <span
        data-state={active ? "active" : "idle"}
        className={cn(
          "station m-arrive absolute left-1/2 top-(--y) -translate-x-1/2 -translate-y-1/2",
          "group-focus-within/stop:border-route group-focus-within/stop:bg-route group-hover/stop:border-route group-hover/stop:bg-route",
          minor ? "h-4 w-4" : "h-[1.625rem] w-[1.625rem]",
        )}
      />
    </span>
  );
}

/** A short piece of a line with one stop, to say which line something is on. */
export function LineMark({
  line,
  className,
}: {
  line: LineId;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      data-line={line}
      viewBox="0 0 36 16"
      className={cn("h-4 w-9 shrink-0", className)}
    >
      <path d="M0 8H36" className="line" strokeWidth={4.5} />
      <circle
        cx={18}
        cy={8}
        r={5.5}
        fill="var(--background)"
        stroke="var(--foreground)"
        strokeWidth={2.5}
      />
    </svg>
  );
}
