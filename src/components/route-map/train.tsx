import type { Ref } from "react";
import { TRAIN_HALF } from "./use-train";

/** The train of every map. What moves it writes the `transform` of the group. */
export function Train({
  ref,
  scale = 1,
}: {
  ref: Ref<SVGGElement>;
  scale?: number;
}) {
  return (
    <g ref={ref} style={{ opacity: 0 }}>
      <g transform={scale === 1 ? undefined : `scale(${scale})`}>
        <rect
          x={-TRAIN_HALF}
          y={-13}
          width={TRAIN_HALF * 2}
          height={26}
          rx={9}
          fill="var(--foreground)"
          stroke="var(--background)"
          strokeWidth={4}
        />
        {[-13, 0, 13].map((x) => (
          <rect
            key={x}
            x={x - 4}
            y={-4.5}
            width={8}
            height={9}
            rx={2}
            fill="var(--background)"
          />
        ))}
      </g>
    </g>
  );
}
