"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import type { LineId, RouteLine, RouteStop } from "@/content/route-map";
import { Link } from "@/i18n/navigation";
import { when } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  arrival,
  LEAD,
  lineBuild,
  TRAIN_DELAY,
  trunkArrival,
  TRUNK_BUILD,
} from "./build";
import {
  lineName,
  linePath,
  MAP,
  placeStops,
  SEARCH_HALF_HEIGHT,
  TRUNK,
  tripPath,
  type LabelSide,
  type StopPosition,
} from "./geometry";
import { LineMark } from "./line-stop";
import { TRAIN_HALF, useTrain, type TrainRun } from "./use-train";

export type RouteStatus = "idle" | "asking" | "answered" | "failed";

type Placed = RouteStop & { row: number; position: StopPosition };

/** Map units to CSS, from the center left of the map. */
const at = (x: number, y: number): CSSProperties => ({
  left: `calc(var(--u) * ${x})`,
  top: `calc(50% + var(--u) * ${y})`,
});

/** A line at rest is thin; the stretch being travelled is wide. */
const REST = 7;
const LIT = 15;

const LABEL: Record<LabelSide, string> = {
  below: "left-1/2 top-full mt-1.5 -translate-x-1/2 text-center",
  left: "right-full top-1/2 mr-2 -translate-y-1/2 text-right",
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
};

const NAME = {
  after: "ml-5 -translate-y-1/2",
  above: "-mt-3 -translate-x-full -translate-y-full",
};

function trainRun(status: RouteStatus, hasStop: boolean): TrainRun {
  if (status === "asking") {
    return { mode: "wait", from: TRUNK.agent, to: TRUNK.search };
  }
  if (status === "failed") {
    return { mode: "travel", from: 0, to: TRUNK.server, ms: 500 };
  }
  if (status === "answered") {
    /* An answer that leads to no page ends at the search. */
    return hasStop
      ? { mode: "travel", from: TRUNK.search, ms: 1700 }
      : { mode: "travel", from: TRUNK.search, to: TRUNK.search, ms: 1 };
  }
  return { mode: "travel", from: 0, ms: 2200 };
}

export function RouteMap({
  lines,
  route,
  status,
  highlight,
  onVisit,
  className,
  style,
}: {
  lines: RouteLine[];
  /** Stations the current answer leads to, best match first. */
  route: string[];
  status: RouteStatus;
  /** Line to bring forward, from the legend. */
  highlight: LineId | null;
  onVisit: (key: string) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const t = useTranslations("routeMap");
  const [preview, setPreview] = useState<string | null>(null);
  /** The trip whose train has already reached the station. */
  const [arrivedTrip, setArrivedTrip] = useState<string | null>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const trainRef = useRef<SVGGElement>(null);

  const stops = useMemo(() => {
    const all = new Map<string, Placed>();
    lines.forEach((line, index) => {
      const positions = placeStops(index, line.stops.length);
      line.stops.forEach((stop, i) =>
        all.set(stop.key, { ...stop, row: index, position: positions[i] }),
      );
    });
    return all;
  }, [lines]);

  const first = route.flatMap((key) => stops.get(key) ?? [])[0];
  const destination = first ?? [...stops.values()][0];
  const trip = `${status}:${route.join()}`;
  /* The trip the map opens with waits for the lines to be there. */
  const [openingTrip] = useState(trip);
  const run = trainRun(status, Boolean(first));
  useTrain(
    routeRef,
    trainRef,
    tripPath(destination.row, destination.position),
    run.mode === "travel" && trip === openingTrip
      ? { ...run, delay: TRAIN_DELAY * 1000 }
      : run,
    () => setArrivedTrip(trip),
  );

  const arrived =
    arrivedTrip === trip && (status === "idle" || status === "answered");
  /* With an answer on the map, the other names step back. */
  const answered = arrived && status === "answered" && Boolean(first);
  const hovered = preview ? stops.get(preview) : undefined;
  const lit = new Set(hovered ? [hovered.key] : arrived ? route : []);
  const sign = hovered ?? (arrived ? first : undefined);

  return (
    <div className={cn("[container-type:size]", className)} style={style}>
      <div
        className="absolute inset-y-0 left-(--lead) right-0"
        style={
          {
            "--u": `min(100cqw / ${MAP.width}, 100cqh / ${MAP.height})`,
            /* The map stays at the right margin. On a wide and low screen the
               line from the question field gets longer. */
            "--lead": `calc(100cqw - var(--u) * ${MAP.width})`,
          } as CSSProperties
        }
      >
        {/* From the question field to the map: at rest, and lit on top. */}
        <span
          aria-hidden="true"
          className="m-grow-x absolute right-full top-1/2 w-(--lead) -translate-y-1/2 bg-track"
          style={{
            height: `calc(var(--u) * ${REST})`,
            ...when(LEAD.delay, LEAD.duration),
          }}
        />
        <span
          aria-hidden="true"
          data-line={(hovered ?? destination).line}
          className="m-grow-x absolute right-full top-1/2 w-(--lead) -translate-y-1/2 bg-route"
          style={{
            height: `calc(var(--u) * ${LIT})`,
            ...when(TRAIN_DELAY - LEAD.duration, LEAD.duration),
          }}
        />
        <svg
          aria-hidden="true"
          viewBox={`0 ${-MAP.height / 2} ${MAP.width} ${MAP.height}`}
          className="absolute left-0 top-1/2 -translate-y-1/2 overflow-visible"
          style={{
            width: `calc(var(--u) * ${MAP.width})`,
            height: `calc(var(--u) * ${MAP.height})`,
          }}
        >
          <g strokeWidth={REST}>
            <path
              className="track m-draw"
              pathLength={1}
              style={when(TRUNK_BUILD.delay, TRUNK_BUILD.duration)}
              d={`M0 0H${TRUNK.search}`}
            />
            {lines.map((line, i) => (
              <path
                key={line.id}
                data-line={line.id}
                className="line m-draw transition-[stroke-width] duration-200"
                strokeWidth={highlight === line.id ? LIT : REST}
                pathLength={1}
                style={when(lineBuild(i).delay, lineBuild(i).duration)}
                d={linePath(i)}
              />
            ))}
          </g>

          <g
            className="transition-opacity duration-200"
            style={{ opacity: hovered ? 0 : 1 }}
          >
            {/* Only as far as the station of the answer. The other ones it
                mentions light up where they are: a wide line through this stop
                would look like the train went on. */}
            <path
              ref={routeRef}
              data-line={destination.line}
              d={tripPath(destination.row, destination.position)}
              className="route"
              strokeWidth={LIT}
              /* Unlit until the first run, so nothing flashes on load. */
              style={{ strokeDasharray: "0 9999" }}
            />
            <g ref={trainRef} style={{ opacity: 0 }}>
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

          {hovered ? (
            <path
              key={hovered.key}
              data-line={hovered.line}
              d={tripPath(hovered.row, hovered.position)}
              pathLength={1}
              className="route route-draw"
              strokeWidth={LIT}
            />
          ) : null}
        </svg>

        {/* The agent itself: what every question goes through. */}
        <div aria-hidden="true">
          <span
            className="station m-arrive absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2"
            style={{
              ...at(TRUNK.server, 0),
              ...when(trunkArrival(TRUNK.server)),
            }}
          />
          <span
            className="m-fade absolute mt-4 -translate-x-1/2 text-center text-[0.9375rem] leading-tight text-muted-foreground"
            style={{
              ...at(TRUNK.server, 0),
              ...when(trunkArrival(TRUNK.server)),
            }}
          >
            {t("server")}
          </span>
          <span
            className="station m-arrive absolute h-9 w-14 -translate-x-1/2 -translate-y-1/2 border-4"
            style={{
              ...at(TRUNK.agent, 0),
              ...when(trunkArrival(TRUNK.agent)),
            }}
          />
          <span
            className="m-fade absolute -mt-7 -translate-x-1/2 -translate-y-full whitespace-nowrap text-center text-[0.9375rem] leading-tight text-muted-foreground"
            style={{
              ...at(TRUNK.agent, 0),
              ...when(trunkArrival(TRUNK.agent)),
            }}
          >
            <span className="block text-[1.0625rem] font-semibold text-foreground">
              {t("agent")}
            </span>
            {t("agentDetail")}
          </span>
          <span
            className="station m-arrive absolute w-9 -translate-x-1/2 -translate-y-1/2 border-4"
            style={{
              ...at(TRUNK.search, 0),
              ...when(trunkArrival(TRUNK.search)),
              height: `calc(var(--u) * ${SEARCH_HALF_HEIGHT * 2})`,
            }}
          />
          <span
            className="m-fade absolute mt-3 -translate-x-1/2 text-center text-[0.9375rem] leading-tight text-muted-foreground"
            style={{
              ...at(TRUNK.search, SEARCH_HALF_HEIGHT),
              ...when(trunkArrival(TRUNK.search)),
            }}
          >
            <span className="block text-[1.0625rem] font-semibold text-foreground">
              {t("search")}
            </span>
            {t("searchDetail")}
          </span>
        </div>

        <nav aria-label={t("label")}>
          <ul>
            {lines.map((line, index) => (
              <li key={line.id} data-line={line.id}>
                <span
                  className={cn(
                    "m-fade absolute whitespace-nowrap text-[1.0625rem] font-semibold",
                    NAME[lineName(index).place],
                  )}
                  style={{
                    ...at(lineName(index).x, lineName(index).y),
                    /* Once the line gets to its last stop. */
                    ...when(
                      arrival(
                        index,
                        stops.get(line.stops.at(-1)!.key)!.position,
                      ),
                    ),
                  }}
                >
                  {line.name}
                </span>
                <ul>
                  {line.stops.map((stop) => {
                    const { position } = stops.get(stop.key)!;
                    const active = lit.has(stop.key);
                    /* Picked by the answer, in order: the first is where the
                       train is. */
                    const pick =
                      arrived && !hovered ? route.indexOf(stop.key) : -1;
                    const picked = pick >= 0;
                    return (
                      <li key={stop.key}>
                        <Link
                          href={`/${stop.key}`}
                          onClick={() => onVisit(stop.key)}
                          onPointerEnter={(event) => {
                            if (event.pointerType === "mouse") {
                              setPreview(stop.key);
                            }
                          }}
                          onPointerLeave={() => setPreview(null)}
                          onFocus={() => setPreview(stop.key)}
                          onBlur={() => setPreview(null)}
                          className="group absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
                          style={{
                            ...at(position.x, position.y),
                            ...when(arrival(index, position)),
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "station m-arrive relative",
                              stop.minor && !picked
                                ? "h-3.5 w-3.5"
                                : "h-[1.375rem] w-[1.375rem]",
                              active && !picked && "scale-125",
                              pick === 0 && "scale-125",
                            )}
                            style={{ "--n": pick } as CSSProperties}
                            data-state={
                              picked ? "picked" : active ? "active" : "idle"
                            }
                          />
                          <span
                            className={cn(
                              "m-fade absolute w-max max-w-[6rem] text-[0.9375rem] leading-[1.15] transition-colors",
                              LABEL[position.side],
                              active
                                ? "font-semibold text-foreground"
                                : stop.minor || answered
                                  ? "text-muted-foreground"
                                  : "text-foreground",
                            )}
                          >
                            {stop.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </nav>

        {/* The sign on the platform: where the lit route ends. */}
        {sign ? (
          <p
            key={sign.key}
            aria-hidden="true"
            className="anim-fade-in-line absolute bottom-[4%] left-[2.5%] w-[min(17rem,30%)] text-[0.9375rem] leading-snug text-muted-foreground"
          >
            <LineMark line={sign.line} className="mb-1.5 block" />
            <span className="block text-[1.0625rem] font-semibold text-foreground">
              {sign.name}
            </span>
            {sign.summary}
          </p>
        ) : null}
      </div>
    </div>
  );
}
