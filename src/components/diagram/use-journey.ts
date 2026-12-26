"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Diagram } from "@/content/diagram";
import {
  buildJourney,
  dashes,
  dashOf,
  join,
  litRange,
  PACE,
  pathLength,
  pointAt,
  runMs,
  tracksOf,
  travelled,
} from "./journey";
import type { DiagramLayout } from "./layout";

/** What a station says about the ride. At rest, only the key one stands out. */
export type StationState =
  | "idle"
  | "key"
  /** Not there yet. */
  | "ahead"
  /** In a step before this one. */
  | "passed"
  /** In this step. */
  | "active"
  /** Where the train stopped. */
  | "here";

/** From the center of a station to the front of the train that stops there, in
    rem: the station, its ring and some air. */
const PLATFORM = 1.5;
/** Half a station, in rem. */
const STATION = 0.875;
const FADE_MS = 180;

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/**
 * Takes the train through one step of the walkthrough and lights the line
 * behind it. Writes to the SVG directly: this runs every frame, and React only
 * hears about it when the train gets to a station.
 */
export function useJourney({
  diagram,
  layout,
  step,
  line,
  half,
}: {
  diagram: Diagram;
  layout: DiagramLayout;
  /** Step being shown. `null` is the map at rest. */
  step: number | null;
  /** Width of a lit line, in map units. */
  line: number;
  /** Half the length of the train, in map units. */
  half: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const trainRef = useRef<SVGGElement>(null);
  const litRef = useRef<SVGGElement>(null);
  /** Step whose last station has the train in front of it. */
  const parked = useRef<number | null>(null);
  const [progress, setProgress] = useState<{
    step: number | null;
    reached: string[];
    done: boolean;
  }>({ step: null, reached: [], done: false });

  const steps = useMemo(() => buildJourney(diagram, layout), [diagram, layout]);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const train = trainRef.current;
    if (!svg || !train) return;
    const follows = step !== null && parked.current === step - 1;
    parked.current = null;
    train.style.opacity = "0";
    if (step === null) return;

    const { runs, route } = steps[step];
    const lines = [...(litRef.current?.children ?? [])].map((element) => {
      const { track = "" } = (element as SVGElement).dataset;
      const { points, async } = layout.tracks.find(({ id }) => id === track)!;
      return {
        element: element as SVGElement,
        track,
        length: pathLength(points),
        pattern: async ? dashOf(line) : undefined,
      };
    });

    /* Stations have a size of their own, whatever the scale of the map. */
    const scale = svg.getBoundingClientRect().width / layout.width || 1;
    const rem =
      parseFloat(getComputedStyle(document.documentElement).fontSize) / scale;
    const nose = half + PLATFORM * rem;

    const rides = runs.map((run, i) => {
      const lead = i === 0 && follows ? run.lead : null;
      const points = lead ? join(lead, run.points) : run.points;
      const appears = !lead && !runs[i - 1]?.turns;
      return {
        ...run,
        points,
        /* Where the run starts along `points`. */
        origin: pathLength(points) - run.length,
        start: lead ? -nose : 0,
        end: run.turns ? run.length : run.length - nose,
        appears,
        leaves: !run.turns && i < runs.length - 1,
      };
    });

    const paint = (index: number, share: number, opacity: number) => {
      const ride = rides[index];
      const stopped = share === 1;
      const center = ride.start + (ride.end - ride.start) * ease(share);
      /* Up to the front of the train; the last bit, once it stops. A train
         that is still showing up has not lit anything. */
      const front = stopped ? ride.length : center + half * opacity;
      for (const { element, track, length, pattern } of lines) {
        element.style.strokeDasharray = dashes(
          litRange(steps[step], track, length, index, front),
          pattern,
        );
      }
      const { x, y, angle } = pointAt(ride.points, ride.origin + center);
      train.setAttribute("transform", `translate(${x} ${y}) rotate(${angle})`);
      train.style.opacity = String(opacity);
      return { index, front, done: stopped && index === rides.length - 1 };
    };

    let told = "";
    const tell = ({ index, front, done }: ReturnType<typeof paint>) => {
      const reached = [
        route[0],
        ...runs.flatMap(({ stops }, i) =>
          stops
            .filter(
              ({ at }) =>
                i < index || (i === index && front >= at - STATION * rem),
            )
            .map(({ id }) => id),
        ),
      ];
      if (done) parked.current = step;
      const news = `${reached.join()} ${done}`;
      if (news !== told) {
        told = news;
        setProgress({ step, reached, done });
      }
    };

    if (rides.length === 0) return;
    /* No ride: the train is already there. */
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let startedAt = 0;
    const tick = (now: number) => {
      if (still) {
        tell(paint(rides.length - 1, 1, 1));
        return;
      }
      startedAt ||= now;
      let time = now - startedAt - PACE.start;
      let index = 0;
      while (
        index < rides.length - 1 &&
        time >= runMs(rides[index]) + PACE.halt
      ) {
        time -= runMs(rides[index]) + PACE.halt;
        index++;
      }
      const ride = rides[index];
      const ms = runMs(ride);
      const share = Math.min(1, Math.max(0, time / ms));
      const opacity =
        ride.leaves && time > ms
          ? Math.max(0, 1 - (time - ms) / PACE.halt)
          : ride.appears
            ? Math.min(1, Math.max(0, time / FADE_MS))
            : 1;
      tell(paint(index, share, opacity));
      if (share < 1 || index < rides.length - 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    paint(0, 0, rides[0].appears ? 0 : 1);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step, steps, layout, line, half]);

  const before = useMemo(() => travelled(steps, step ?? 0), [steps, step]);
  const mine = progress.step === step ? progress : null;

  const stationState = (id: string): StationState => {
    if (step === null) return id === diagram.key ? "key" : "idle";
    const { route, runs } = steps[step];
    const done = mine?.done || runs.length === 0;
    if (done && route.at(-1) === id) return "here";
    if (mine?.reached.includes(id) || route[0] === id) return "active";
    return before.stations.has(id) ? "passed" : "ahead";
  };

  return {
    svgRef,
    trainRef,
    litRef,
    stationState,
    /** Lines the train takes in this step. */
    lit: step === null ? [] : tracksOf(steps[step]),
    isAhead: (track: string) => step !== null && !before.tracks.has(track),
  };
}
