"use client";

import { useEffect, useRef, type RefObject } from "react";
import { TRUNK } from "./geometry";

/** Half the length of the train, in map units. */
export const TRAIN_HALF = 26;
/** From the center of the train to the center of the station it stops at: its
    front ends right before the station, which stays in sight. */
const GAP = 24;
const NOSE = TRAIN_HALF + GAP;

/** Where a run starts: the question field, or a point of the trunk. */
type Start = "field" | number;

/** What the train is doing. The numbers are places of the trunk, as in TRUNK. */
export type TrainRun =
  /** Goes from one point of the trip to the other. No `to` means the station at
      the end, where the train stays. */
  | { mode: "travel"; from: Start; to?: number; ms: number; delay?: number }
  /** Goes to `from`, then waits for the answer moving between two points. */
  | { mode: "wait"; from: number; to: number };

const ARRIVE_MS = 1100;
const WAIT_MS = 900;

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const between = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/**
 * Moves the train along the route and lights the route behind it. Writes to the
 * SVG directly: this runs every frame and React has nothing to re-render.
 *
 * Returns what to call when the start of the route changes shape, so a train
 * that already stopped stays right.
 */
export function useTrain({
  routeRef,
  trainRef,
  leadRef,
  trip,
  run,
  onArrive,
}: {
  routeRef: RefObject<SVGPathElement | null>;
  trainRef: RefObject<SVGGElement | null>;
  /** Length of the route before the first station. Changes with the field. */
  leadRef: RefObject<number>;
  /** A new trip or run starts over. */
  trip: string;
  run: TrainRun;
  onArrive: () => void;
}): RefObject<() => void> {
  const key = JSON.stringify(run);
  const repaint = useRef(() => {});
  const arrive = useRef(onArrive);
  useEffect(() => {
    arrive.current = onArrive;
  });

  useEffect(() => {
    const route = routeRef.current;
    const train = trainRef.current;
    if (!route || !train) return;
    const current = JSON.parse(key) as TrainRun;

    /* Distances along the route, with the field where it is now. */
    const at = (place: Start) =>
      place === "field" ? 0 : leadRef.current + place - TRUNK.server;
    const end = () =>
      current.to === undefined ? route.getTotalLength() : at(current.to);

    /* Up to the front of the train; the last bit, once it stops. */
    const light = (front: number, stopped = false) => {
      const distance = stopped ? front : Math.max(0, front - GAP);
      route.style.strokeDasharray = `${distance} ${route.getTotalLength() + 1}`;
    };
    /* The front of the train is what goes along with the light. */
    const place = (front: number) => {
      const distance = Math.max(0, front - NOSE);
      const point = route.getPointAtLength(distance);
      const behind = route.getPointAtLength(Math.max(0, distance - 1));
      const ahead = route.getPointAtLength(distance + 1);
      const angle =
        (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      train.setAttribute(
        "transform",
        `translate(${point.x} ${point.y}) rotate(${angle})`,
      );
    };
    const show = (visible: boolean) => {
      train.style.opacity = visible ? "1" : "0";
    };
    const paint = (step: () => void) => {
      repaint.current = step;
      step();
    };

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame = 0;
    let startedAt = 0;

    const tick = (now: number) => {
      startedAt ||= now;
      const elapsed = now - startedAt;

      if (current.mode === "travel") {
        const moving = elapsed - (current.delay ?? 0);
        if (!reduced && moving < 0) {
          frame = requestAnimationFrame(tick);
          return;
        }
        const progress = reduced ? 1 : Math.min(1, moving / current.ms);
        paint(() => {
          const distance = between(at(current.from), end(), ease(progress));
          light(distance, progress === 1);
          place(distance);
        });
        show(progress < 1 || current.to === undefined);
        if (progress === 1) {
          arrive.current();
          return;
        }
      } else if (reduced) {
        paint(() => light(at(current.to), true));
        show(false);
        return;
      } else if (elapsed < ARRIVE_MS) {
        const progress = ease(elapsed / ARRIVE_MS);
        paint(() => {
          const distance = at(current.from) * progress;
          light(distance);
          place(distance);
        });
        show(true);
      } else {
        const phase = ((elapsed - ARRIVE_MS) / WAIT_MS) % 2;
        const swing = ease(phase < 1 ? phase : 2 - phase);
        const first = elapsed < ARRIVE_MS + WAIT_MS;
        paint(() => {
          const distance = between(at(current.from), at(current.to), swing);
          light(first ? distance : at(current.to));
          place(distance);
        });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      repaint.current = () => {};
    };
  }, [key, trip, routeRef, trainRef, leadRef]);

  return repaint;
}
