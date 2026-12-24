import type { Diagram } from "@/content/diagram";
import { cn } from "@/lib/utils";
import { DiagramTracks } from "./diagram-tracks";
import { wideLayout } from "./layout";

const RADIUS = 5.5;
const LINE = 5;
const MARGIN = RADIUS + 1.5;

/**
 * The diagram of a system reduced to its silhouette. Drawn from the same data
 * as the full diagram, so every case has a mark that is actually its shape.
 */
export function DiagramGlyph({
  diagram,
  className,
}: {
  diagram: Diagram;
  className?: string;
}) {
  const cols = Math.max(...diagram.nodes.map((n) => n.col)) + 1;
  const { stations, tracks } = wideLayout(diagram, {
    width: cols * 40,
    row: 24,
    bend: 8,
  });
  const xs = stations.map(({ center }) => center.x);
  const ys = stations.flatMap(({ center, span }) => [
    center.y - span / 2,
    center.y + span / 2,
  ]);
  const left = Math.min(...xs) - MARGIN;
  const top = Math.min(...ys) - MARGIN;

  return (
    <svg
      viewBox={`${left} ${top} ${Math.max(...xs) + MARGIN - left} ${Math.max(...ys) + MARGIN - top}`}
      className={cn("m-wipe h-auto w-full max-w-full", className)}
      aria-hidden="true"
      fill="none"
    >
      <DiagramTracks
        tracks={tracks.map((track) => ({ ...track, arrow: null }))}
        width={LINE}
        isActive={() => false}
      />
      {stations.map(({ node, center, span }) => {
        const key = node.id === diagram.key;
        return (
          <rect
            key={node.id}
            x={center.x - RADIUS}
            y={center.y - span / 2 - RADIUS}
            width={RADIUS * 2}
            height={span + RADIUS * 2}
            rx={RADIUS}
            strokeWidth={2}
            stroke="var(--foreground)"
            fill={key ? "var(--foreground)" : "var(--background)"}
          />
        );
      })}
    </svg>
  );
}
