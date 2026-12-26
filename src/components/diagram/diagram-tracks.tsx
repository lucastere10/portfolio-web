import type { Ref } from "react";
import { cn } from "@/lib/utils";
import { dashOf } from "./journey";
import type { DiagramLayout } from "./layout";

const toPoints = (points: { x: number; y: number }[]) =>
  points.map(({ x, y }) => `${x},${y}`).join(" ");

/**
 * The lines of a diagram. A line at rest is thin, and grey while a walkthrough
 * has not got to it. The stretch being travelled is wide and goes on top, with
 * the length that `useJourney` gives it.
 */
export function DiagramTracks({
  tracks,
  width,
  isAhead,
  lit = [],
  litRef,
}: {
  tracks: DiagramLayout["tracks"];
  /** Of a lit line. */
  width: number;
  isAhead?: (track: string) => boolean;
  /** Lines the train takes now. */
  lit?: string[];
  litRef?: Ref<SVGGElement>;
}) {
  const { dash, gap } = dashOf(width);
  return (
    <>
      {tracks.map((track) => (
        <polyline
          key={track.id}
          className={cn("line", isAhead?.(track.id) && "line-ahead")}
          strokeWidth={width * 0.55}
          strokeDasharray={track.async ? `${dash} ${gap}` : undefined}
          points={toPoints(track.points)}
        />
      ))}
      <g ref={litRef}>
        {tracks
          .filter(({ id }) => lit.includes(id))
          .map((track) => (
            <polyline
              key={track.id}
              data-track={track.id}
              className="route"
              strokeWidth={width}
              /* Unlit until the train is there, so nothing flashes. */
              style={{ strokeDasharray: "0 99999" }}
              points={toPoints(track.points)}
            />
          ))}
      </g>
      {tracks.map((track) =>
        track.arrow ? (
          <path
            key={track.id}
            d="M-0.32 -0.42 L0.36 0 L-0.32 0.42 Z"
            transform={`translate(${track.arrow.x} ${track.arrow.y}) rotate(${track.arrow.angle}) scale(${width * 1.4})`}
            fill="var(--foreground)"
            stroke="var(--background)"
            strokeWidth={0.18}
            strokeLinejoin="round"
            paintOrder="stroke"
          />
        ) : null,
      )}
    </>
  );
}
