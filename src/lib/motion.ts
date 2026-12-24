import type { CSSProperties } from "react";

/**
 * Timing for the `m-` classes of globals.css: something is drawn across a
 * distance, and what is along the way shows up when the tip gets there.
 */

/** Share of the time it takes to cover a share of the way. The drawing slows
    down towards the end: this is the inverse of its curve in the CSS. */
export const timeFor = (share: number) =>
  1 - Math.cbrt(1 - Math.min(1, Math.max(0, share)));

/** Delay and duration, in seconds. */
export const when = (delay: number, duration?: number) =>
  ({
    "--d": `${Math.round(delay * 1000) / 1000}s`,
    ...(duration ? { "--t": `${duration}s` } : null),
  }) as CSSProperties;

/** When a stop of a list shows up: the line comes down stop by stop. */
export const stopTime = (order: number) => 0.15 + order * 0.14;
