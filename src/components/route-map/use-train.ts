"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Half the length of the train, in map units. */
export const TRAIN_HALF = 26;
/** From the center of the train to the center of the station it stops at: its
    front ends right before the station, which stays in sight. */
const GAP = 24;
const NOSE = TRAIN_HALF + GAP;

/** What the train is doing. Distances are map units along the trip. */
export type TrainRun =
  /** Goes from one point of the trip to the other. No `to` means the station at
      the end, where the train stays. */
  | { mode: "travel"; from: number; to?: number; ms: number; delay?: number }
  /** Goes to `from`, then waits for the answer moving between two points. */
  | { mode: "wait"; from: number; to: number };

const ARRIVE_MS = 700;
const WAIT_MS = 900;

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Moves the train along the route and lights the route behind it. Writes to the
 * SVG directly: this runs every frame and React has nothing to re-render.
 */
export function useTrain(
  routeRef: RefObject<SVGPathElement | null>,
  trainRef: RefObject<SVGGElement | null>,
  /** Geometry of the current trip. A new trip or run starts over. */
  path: string,
  run: TrainRun,
  onArrive: () => void,
) {
  const key = JSON.stringify(run);
  const arrive = useRef(onArrive);
  useEffect(() => {
    arrive.current = onArrive;
  });

  useEffect(() => {
    const route = routeRef.current;
    const train = trainRef.current;
    if (!route || !train) return;
    const current = JSON.parse(key) as TrainRun;
    const total = route.getTotalLength();

    /* Up to the front of the train; the last bit, once it stops. */
    const light = (front: number, stopped = false) => {
      const distance = stopped ? front : Math.max(0, front - GAP);
      route.style.strokeDasharray = `${distance} ${total + 1}`;
    };
    /* The front of the train is what goes along with the light. */
    const place = (front: number) => {
      const distance = Math.max(0, front - NOSE);
      const point = route.getPointAtLength(distance);
      const behind = route.getPointAtLength(Math.max(0, distance - 1));
      const ahead = route.getPointAtLength(Math.min(total, distance + 1));
      const angle =
        (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      train.setAttribute(
        "transform",
        `translate(${point.x} ${point.y}) rotate(${angle})`,
      );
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
        const to = current.to ?? total;
        const moving = elapsed - (current.delay ?? 0);
        if (!reduced && moving < 0) {
          frame = requestAnimationFrame(tick);
          return;
        }
        const progress = reduced ? 1 : Math.min(1, moving / current.ms);
        const distance = current.from + (to - current.from) * ease(progress);
        light(distance, progress === 1);
        place(distance);
        const parked = current.to === undefined;
        train.style.opacity = progress < 1 || parked ? "1" : "0";
        if (progress === 1) {
          arrive.current();
          return;
        }
      } else if (reduced) {
        light(current.to, true);
        train.style.opacity = "0";
        return;
      } else if (elapsed < ARRIVE_MS) {
        const distance = current.from * ease(elapsed / ARRIVE_MS);
        light(distance);
        place(distance);
        train.style.opacity = "1";
      } else {
        const phase = ((elapsed - ARRIVE_MS) / WAIT_MS) % 2;
        const swing = ease(phase < 1 ? phase : 2 - phase);
        light(
          elapsed < ARRIVE_MS + WAIT_MS
            ? current.from + (current.to - current.from) * swing
            : current.to,
        );
        place(current.from + (current.to - current.from) * swing);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, path, routeRef, trainRef]);
}
