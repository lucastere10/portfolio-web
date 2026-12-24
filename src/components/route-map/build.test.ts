import { describe, expect, it } from "vitest";
import {
  arrival,
  LEAD,
  lineBuild,
  TEXT,
  TRAIN_DELAY,
  trunkArrival,
} from "./build";
import { placeStops, TRUNK } from "./geometry";

const lines = [0, 1, 2, 3, 4];

describe("map entrance", () => {
  it("builds each line at its own time, after the search station", () => {
    const builds = lines.map(lineBuild);
    expect(new Set(builds.map(({ delay }) => delay)).size).toBe(lines.length);
    expect(new Set(builds.map(({ duration }) => duration)).size).toBe(
      lines.length,
    );
    for (const { delay } of builds) {
      expect(delay).toBeGreaterThan(trunkArrival(TRUNK.agent));
    }
  });

  it("shows the stops in the order the line reaches them", () => {
    for (const line of lines) {
      const { delay } = lineBuild(line);
      const times = placeStops(line, 5).map((stop) => arrival(line, stop));
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times[0]).toBeGreaterThan(delay);
    }
  });

  it("leaves the question field once it is almost drawn", () => {
    const { delay, duration } = TEXT.field;
    expect(LEAD.delay).toBeGreaterThan(delay + duration / 2);
    expect(LEAD.delay).toBeLessThan(delay + duration);
  });

  it("has every stop in place in just over three seconds", () => {
    const last = Math.max(
      ...lines.flatMap((line) =>
        placeStops(line, 5).map((stop) => arrival(line, stop)),
      ),
    );
    expect(last).toBeLessThan(3.2);
    expect(last).toBeGreaterThan(TRAIN_DELAY);
  });
});
