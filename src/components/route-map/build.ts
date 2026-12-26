import { timeFor } from "../../lib/motion";
import { type Point, TRUNK, lineLength, lengthTo } from "./geometry";

/**
 * When each part of the opening shows up, in seconds. The text comes first and
 * ends in the question field. The trunk of the map leaves from there, and from
 * the search station the five lines are built at the same time, each one at its
 * own moment.
 */
export const TEXT = {
  role: 0,
  headline: 0.05,
  /** The first line of the legend; the others follow. */
  legend: 0.4,
  label: 0.55,
  field: { delay: 0.6, duration: 0.55 },
  /** The first question; the others follow. */
  questions: { delay: 1, step: 0.12, duration: 0.6 },
};

/** From the question field to the first station. */
export const LEAD = { delay: 1, duration: 0.3 };
/** From the first station to the search. */
export const TRUNK_BUILD = { delay: 1.2, duration: 0.4 };
/** Same order as the lines, from top to bottom. */
const STARTS = [1.5, 1.75, 1.6, 1.9, 1.7];
/** Map units per second, on average. */
const PACE = 1200;

/** The train leaves when the lines are already ahead of it. */
export const TRAIN_DELAY = 2;

const round = (seconds: number) => Math.round(seconds * 1000) / 1000;

export function lineBuild(line: number) {
  return {
    delay: STARTS[line],
    duration: round(0.4 + lineLength(line) / PACE),
  };
}

/** When a line gets to one of its points. */
export function arrival(line: number, point: Point): number {
  const { delay, duration } = lineBuild(line);
  return round(
    delay + duration * timeFor(lengthTo(line, point) / lineLength(line)),
  );
}

/** When the trunk gets to one of the parts of the agent. */
export const trunkArrival = (x: number): number =>
  round(
    TRUNK_BUILD.delay +
      TRUNK_BUILD.duration *
        timeFor((x - TRUNK.server) / (TRUNK.search - TRUNK.server)),
  );
