"use client";

import type { CSSProperties } from "react";
import type { Diagram } from "@/content/diagram";
import { Train } from "@/components/route-map/train";
import { TRAIN_HALF } from "@/components/route-map/use-train";
import { timeFor, when } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { DiagramTracks } from "./diagram-tracks";
import type { DiagramLayout, Station } from "./layout";
import { useJourney, type StationState } from "./use-journey";

/** How long the lines take to cross the diagram, in seconds. */
const BUILD = 0.9;

type MapProps = {
  diagram: Diagram;
  layout: DiagramLayout;
  /** Width of a lit line, in map units. */
  line: number;
  /** Step of the walkthrough. `null` is the map at rest. */
  step: number | null;
};

function StationLabel({
  node,
  state,
  detail,
}: Pick<Station, "node"> & {
  state: StationState;
  /** Classes of the second line. */
  detail?: string;
}) {
  return (
    <>
      <span
        className={cn(
          "block font-semibold leading-tight transition-colors",
          (state === "active" || state === "here") && "text-brand",
          state === "ahead" && "text-muted-foreground",
        )}
      >
        {node.label}
      </span>
      {node.detail ? (
        <span
          className={cn(
            "mt-0.5 block text-[0.9375rem] leading-snug text-muted-foreground",
            detail,
          )}
        >
          {node.detail}
        </span>
      ) : null}
    </>
  );
}

/** When the space it gets is too low for the labels, only the names stay. Three
    rows need more of it than two. */
const LOW = {
  two: {
    map: "[@container(max-height:13.6rem)]:[--label:2.875rem]",
    detail: "[@container(max-height:13.6rem)]:hidden",
  },
  three: {
    map: "[@container(max-height:18.75rem)]:[--label:2.875rem]",
    detail: "[@container(max-height:18.75rem)]:hidden",
  },
};

/** Follows the grid of the content, from left to right. */
export function WideMap({
  diagram,
  layout,
  line,
  step,
  fit,
}: MapProps & {
  /** Takes the height its parent gives instead of its own. */
  fit: boolean;
}) {
  const scale = 0.95;
  const { svgRef, trainRef, litRef, stationState, lit, isAhead } = useJourney({
    diagram,
    layout,
    step,
    line,
    half: TRAIN_HALF * scale,
  });
  const columns = Math.max(...diagram.nodes.map((n) => n.col)) + 1;
  const low =
    Math.max(...diagram.nodes.map((n) => n.row + n.rowSpan)) > 2
      ? LOW.three
      : LOW.two;
  /* From the first row to the last. The labels outside of them keep their size
     whatever the scale, so their room is apart: they never get to the sign. */
  const top = Math.min(
    ...layout.stations.map(({ center, span }) => center.y - span / 2),
  );
  const bottom = Math.max(
    ...layout.stations.map(({ center, span }) => center.y + span / 2),
  );
  const labelOnTop = layout.stations.some(
    ({ center, span, label }) =>
      label === "above" && center.y - span / 2 === top,
  );
  const above = labelOnTop ? "var(--label)" : "1.5rem";
  const rows = Math.max(1, bottom - top);
  const y = (value: number) =>
    `calc(${above} + var(--u) * ${Math.round((value - top) * 100) / 100})`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative hidden [--label:4.25rem] @3xl:block",
        fit && low.map,
      )}
      style={
        {
          "--u": fit
            ? `min(100cqw / ${layout.width}, (100cqh - ${above} - var(--label)) / ${rows}, 0.0625rem)`
            : `calc(100cqw / ${layout.width})`,
          width: `calc(var(--u) * ${layout.width})`,
          height: `calc(${above} + var(--u) * ${rows} + var(--label))`,
        } as CSSProperties
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        style={{ ...when(0, BUILD), top: y(0) }}
        className="m-wipe absolute inset-x-0 h-auto w-full overflow-visible"
      >
        <DiagramTracks
          tracks={layout.tracks}
          width={line}
          isAhead={isAhead}
          lit={lit}
          litRef={litRef}
        />
        <Train ref={trainRef} scale={scale} />
      </svg>
      {layout.stations.map(({ node, center, span, label }) => {
        const state = stationState(node.id);
        const strong = node.id === diagram.key;
        const place = (at: number) =>
          ({
            left: `calc(var(--u) * ${center.x})`,
            top: y(at),
            ...when(BUILD * timeFor(center.x / layout.width)),
          }) as CSSProperties;
        return (
          <div key={node.id}>
            <span
              className={cn(
                "station m-arrive absolute -translate-x-1/2 -translate-y-1/2",
                strong ? "w-9 border-4" : "w-7",
              )}
              data-state={state}
              style={{
                ...place(center.y),
                height: `calc(var(--u) * ${span} + ${strong ? 2.25 : 1.75}rem)`,
              }}
            />
            <span
              className={cn(
                "m-fade absolute w-max -translate-x-1/2 text-center",
                label === "above" ? "-mt-6 -translate-y-full" : "mt-6",
              )}
              style={{
                ...place(center.y + (label === "above" ? -span / 2 : span / 2)),
                maxWidth: `calc(var(--u) * ${(layout.width / columns) * 0.92})`,
              }}
            >
              <StationLabel
                node={node}
                state={state}
                detail={fit ? low.detail : undefined}
              />
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** One station per row, for a phone. Map units are 16 to one rem. */
export function TallMap({ diagram, layout, line, step }: MapProps) {
  const scale = 0.62;
  const { svgRef, trainRef, litRef, stationState, lit, isAhead } = useJourney({
    diagram,
    layout,
    step,
    line,
    half: TRAIN_HALF * scale,
  });

  return (
    <div
      aria-hidden="true"
      className="relative @3xl:hidden"
      style={{ height: `${layout.height / 16}rem` }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="m-wipe-down absolute left-0 top-0"
        style={{
          ...when(0, BUILD),
          width: `${layout.width / 16}rem`,
          height: `${layout.height / 16}rem`,
        }}
      >
        <DiagramTracks
          tracks={layout.tracks}
          width={line}
          isAhead={isAhead}
          lit={lit}
          litRef={litRef}
        />
        <Train ref={trainRef} scale={scale} />
      </svg>
      {layout.stations.map(({ node, center, span }) => {
        const state = stationState(node.id);
        const top = `${center.y / 16}rem`;
        const delay = when(BUILD * timeFor(center.y / layout.height));
        return (
          <div key={node.id}>
            <span
              /* The margins are the header, and the sign stuck to the bottom. */
              className="station m-arrive absolute h-7 -translate-x-1/2 -translate-y-1/2 scroll-mb-56 scroll-mt-24"
              data-state={state}
              data-stop={node.id}
              style={{
                ...delay,
                top,
                left: `${center.x / 16}rem`,
                width: `${span / 16 + 1.75}rem`,
              }}
            />
            <span
              className="m-fade absolute right-0 -translate-y-1/2"
              style={{
                ...delay,
                top,
                left: `${layout.width / 16 + 0.75}rem`,
              }}
            >
              <StationLabel node={node} state={state} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
