import type { DiagramLayout } from "./layout";

const toPoints = (points: { x: number; y: number }[]) =>
  points.map(({ x, y }) => `${x},${y}`).join(" ");

/**
 * The lines of a diagram. A line at rest is thin and a lit one is wide. Lit
 * ones go on top, so they are never cut.
 */
export function DiagramTracks({
  tracks,
  width,
  isActive,
}: {
  tracks: DiagramLayout["tracks"];
  /** Of a lit line. */
  width: number;
  isActive: (track: DiagramLayout["tracks"][number]) => boolean;
}) {
  const ordered = [...tracks].sort(
    (a, b) => Number(isActive(a)) - Number(isActive(b)),
  );
  return (
    <>
      {ordered.map((track) => {
        const active = isActive(track);
        const stroke = active ? width : width * 0.55;
        return (
          <g key={track.id}>
            <polyline
              className={active ? "route" : "line"}
              strokeWidth={stroke}
              strokeDasharray={
                track.async ? `${width * 1.1} ${width * 0.6}` : undefined
              }
              points={toPoints(track.points)}
            />
            {track.arrow ? (
              <path
                d="M-0.32 -0.42 L0.36 0 L-0.32 0.42 Z"
                transform={`translate(${track.arrow.x} ${track.arrow.y}) rotate(${track.arrow.angle}) scale(${width * (active ? 0.8 : 1.4)})`}
                fill={active ? "var(--background)" : "var(--foreground)"}
                stroke={active ? "none" : "var(--background)"}
                strokeWidth={0.18}
                strokeLinejoin="round"
                paintOrder="stroke"
              />
            ) : null}
          </g>
        );
      })}
    </>
  );
}
