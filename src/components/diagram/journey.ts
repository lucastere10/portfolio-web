import type { Diagram } from "@/content/diagram";
import type { DiagramLayout, Track } from "./layout";

/**
 * The walkthrough of a diagram as a train ride: each step of the content is a
 * list of stations, and this turns it into lengths along the lines. No screen
 * here: `use-journey.ts` moves the train.
 */

type Point = { x: number; y: number };

/** One line covered from end to end, in units along the run. */
type Hop = { track: string; from: number; to: number; reversed: boolean };

/** A ride without stopping. */
export type Run = {
  points: Point[];
  length: number;
  hops: Hop[];
  /** Stations along the way, and where they are. The first is the start. */
  stops: { id: string; at: number }[];
  /** The way in, when the train was already at the first station. Without it
      the train shows up there. */
  lead: Point[] | null;
  /** The next run leaves from the station this one gets to: the train goes in,
      instead of stopping in front of it. */
  turns: boolean;
};

export type JourneyStep = {
  runs: Run[];
  /** Stations in the order the train gets to them. */
  route: string[];
};

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export const pathLength = (points: Point[]) =>
  points
    .slice(1)
    .reduce((sum, point, i) => sum + distance(points[i], point), 0);

/** One path after the other, without repeating the point where they meet. */
export const join = (path: Point[], next: Point[]): Point[] => {
  const end = path.at(-1);
  return end && distance(end, next[0]) < 0.01
    ? [...path, ...next.slice(1)]
    : [...path, ...next];
};

const direction = (from: Point, to: Point): Point => {
  const length = distance(from, to) || 1;
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
};

/** Leaving by the side it came in: the train has to stop and turn back. */
function turnsBack(arriving: Point[], leaving: Point[]): boolean {
  const into = direction(arriving.at(-2)!, arriving.at(-1)!);
  const out = direction(leaving[0], leaving[1]);
  return into.x * out.x + into.y * out.y < -0.5;
}

/** The line between two stations. None against the arrow of a one-way line. */
function lineBetween(diagram: Diagram, tracks: Track[], a: string, b: string) {
  const edge = diagram.edges.find(
    ({ from, to, both }) =>
      (from === a && to === b) || (both && from === b && to === a),
  );
  const track =
    edge && tracks.find(({ from, to }) => from === edge.from && to === edge.to);
  if (!track) return null;
  const reversed = track.from !== a;
  return {
    track: track.id,
    reversed,
    points: reversed ? [...track.points].reverse() : track.points,
  };
}

export function buildJourney(
  diagram: Diagram,
  { tracks }: DiagramLayout,
): JourneyStep[] {
  /** The last run of all steps so far. */
  let last: Run | null = null;

  return diagram.trace.map(({ nodes: route }) => {
    const runs: Run[] = [];
    let run: Run | null = null;

    for (let i = 1; i < route.length; i++) {
      const line = lineBetween(diagram, tracks, route[i - 1], route[i]);
      if (!line) {
        /* The train leaves the map and comes in at the next station. */
        run = null;
        continue;
      }
      if (run && turnsBack(run.points, line.points)) {
        run.turns = true;
        run = null;
      }
      if (!run) {
        const before: Run | null = last;
        const here: boolean = before?.stops.at(-1)?.id === route[i - 1];
        run = {
          points: [],
          length: 0,
          hops: [],
          stops: [{ id: route[i - 1], at: 0 }],
          lead: here && runs.length === 0 ? before!.points : null,
          turns: false,
        };
        runs.push(run);
      }
      /* Lines can meet a wide station at different places: the train crosses
         it on the way. */
      const gap: number =
        run.points.length > 0
          ? distance(run.points.at(-1)!, line.points[0])
          : 0;
      const from: number = run.length + gap;
      const to: number = from + pathLength(line.points);
      run.points = join(run.points, line.points);
      run.length = to;
      run.hops.push({ track: line.track, from, to, reversed: line.reversed });
      run.stops.push({ id: route[i], at: to });
      last = run;
    }
    return { runs, route };
  });
}

/** Everything that a step already went by. */
export function travelled(steps: JourneyStep[], step: number) {
  const before = steps.slice(0, step);
  return {
    stations: new Set(before.flatMap(({ route }) => route)),
    tracks: new Set(
      before.flatMap(({ runs }) =>
        runs.flatMap(({ hops }) => hops.map(({ track }) => track)),
      ),
    ),
  };
}

/** Lines of a step, each one once. */
export const tracksOf = ({ runs }: JourneyStep): string[] => [
  ...new Set(runs.flatMap(({ hops }) => hops.map(({ track }) => track))),
];

/** How much of a line is lit, in its own direction, when the front of the train
    is at `front` of a run. */
export function litRange(
  { runs }: JourneyStep,
  track: string,
  length: number,
  runIndex: number,
  front: number,
): [number, number] {
  for (const [i, { hops }] of runs.entries()) {
    if (i > runIndex) break;
    for (const hop of hops) {
      if (hop.track !== track) continue;
      const covered =
        i < runIndex ? length : Math.min(length, Math.max(0, front - hop.from));
      if (covered <= 0) continue;
      return hop.reversed ? [length - covered, length] : [0, covered];
    }
  }
  return [0, 0];
}

/** Dashes of an asynchronous line, from the width of a lit one. */
export const dashOf = (width: number) => ({
  dash: width * 1.1,
  gap: width * 0.6,
});

/** `stroke-dasharray` that shows only a stretch of a line. A dashed one keeps
    its dashes where they are. */
export function dashes(
  [start, end]: [number, number],
  pattern?: { dash: number; gap: number },
): string {
  if (end <= start) return "0 99999";
  const drawn: [number, number][] = [];
  if (pattern) {
    const period = pattern.dash + pattern.gap;
    for (let at = 0; at < end; at += period) {
      const from = Math.max(start, at);
      const to = Math.min(end, at + pattern.dash);
      if (to > from) drawn.push([from, to]);
    }
  } else {
    drawn.push([start, end]);
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  let cursor = 0;
  const parts = [0];
  for (const [from, to] of drawn) {
    parts.push(round(from - cursor), round(to - from));
    cursor = to;
  }
  return [...parts, 99999].join(" ");
}

/** How far from a corner the train starts to turn. */
const TURN = 14;

/** Center and angle of the train. It is the same from both ends, so an angle
    and its opposite are one: it never spins to go back. */
export function pointAt(
  points: Point[],
  at: number,
): Point & { angle: number } {
  const angles = points
    .slice(1)
    .map(
      (end, i) =>
        (Math.atan2(end.y - points[i].y, end.x - points[i].x) * 180) / Math.PI,
    );
  const lengths = points.slice(1).map((end, i) => distance(points[i], end));
  let left = Math.max(0, at);
  let i = 0;
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
  left = Math.min(left, lengths[i]);
  const share = lengths[i] ? left / lengths[i] : 0;

  const turnTo = (other: number, amount: number) => {
    let turn = other - angles[i];
    while (turn > 90.01) turn -= 180;
    while (turn < -90.01) turn += 180;
    return angles[i] + turn * amount;
  };
  let angle = angles[i];
  const reach = Math.min(TURN, lengths[i] / 2);
  if (i > 0 && left < reach) {
    angle = turnTo(angles[i - 1], 0.5 - left / reach / 2);
  } else if (i < lengths.length - 1 && lengths[i] - left < reach) {
    angle = turnTo(angles[i + 1], 0.5 - (lengths[i] - left) / reach / 2);
  }
  return {
    x: points[i].x + (points[i + 1].x - points[i].x) * share,
    y: points[i].y + (points[i + 1].y - points[i].y) * share,
    angle,
  };
}

/* ── Pace ────────────────────────────────────────────── */

export const PACE = {
  /** A run, and each line of it. In ms, the same on every layout. */
  run: 420,
  hop: 420,
  /** Between two runs of a step. */
  halt: 160,
  /** From the click, or from the end of the reading, to the first move. */
  start: 120,
};

export const runMs = ({ hops }: Run) => PACE.run + PACE.hop * hops.length;

export const travelMs = ({ runs }: JourneyStep) =>
  runs.reduce((sum, run) => sum + runMs(run) + PACE.halt, PACE.start);

/** How long a step stays: time to read it, and never less than a moment after
    the train stops. */
export function stepMs(step: JourneyStep, text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1200 + words * 280, travelMs(step) + 1200);
}
