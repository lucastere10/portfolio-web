import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diagramSchema, type Diagram } from "../../content/diagram";
import {
  buildJourney,
  dashes,
  litRange,
  pathLength,
  pointAt,
  stepMs,
  tracksOf,
  travelled,
  travelMs,
} from "./journey";
import { tallLayout, wideLayout } from "./layout";

const WIDE = { width: 900, row: 100, bend: 40 };

const node = (id: string, col: number, row: number) => ({
  id,
  col,
  row,
  label: id,
});

const make = (trace: string[][]): Diagram =>
  diagramSchema.parse({
    key: "api",
    description: "d",
    highlight: "h",
    nodes: [
      node("sale", 0, 0),
      node("api", 1, 0),
      node("db", 1, 1),
      node("session", 2, 0),
    ],
    edges: [
      { from: "sale", to: "api" },
      { from: "api", to: "db", both: true },
      { from: "api", to: "session" },
    ],
    trace: trace.map((nodes) => ({ nodes, text: "one two three" })),
  });

const journey = (trace: string[][]) => {
  const diagram = make(trace);
  return buildJourney(diagram, wideLayout(diagram, WIDE));
};

describe("diagram journey", () => {
  it("rides through the stations of a step without stopping", () => {
    const [step] = journey([["sale", "api", "session"]]);
    expect(step.runs).toHaveLength(1);
    expect(step.runs[0].stops).toEqual([
      { id: "sale", at: 0 },
      { id: "api", at: 300 },
      { id: "session", at: 600 },
    ]);
  });

  it("goes and comes back on a two-way line, and stops to turn", () => {
    const [step] = journey([["api", "db", "api", "session"]]);
    expect(step.runs.map(({ turns }) => turns)).toEqual([true, false]);
    expect(step.runs[1].hops.map(({ track }) => track)).toEqual([
      "api-db",
      "api-session",
    ]);
    expect(step.runs[1].hops[0].reversed).toBe(true);
    expect(tracksOf(step)).toEqual(["api-db", "api-session"]);
  });

  it("never rides against the arrow of a one-way line", () => {
    const [step] = journey([["sale", "api", "sale", "api"]]);
    expect(step.runs).toHaveLength(2);
    expect(step.runs[0].turns).toBe(false);
    expect(step.runs.flatMap(({ hops }) => hops)).toEqual([
      { track: "sale-api", from: 0, to: 300, reversed: false },
      { track: "sale-api", from: 0, to: 300, reversed: false },
    ]);
  });

  it("goes on from the station where the last step ended", () => {
    const steps = journey([
      ["sale", "api"],
      ["api", "db"],
      ["sale", "api"],
    ]);
    expect(steps.map(({ runs }) => Boolean(runs[0].lead))).toEqual([
      false,
      true,
      false,
    ]);
  });

  it("knows what is behind the train", () => {
    const steps = journey([
      ["sale", "api"],
      ["api", "db"],
    ]);
    expect(travelled(steps, 0).tracks.size).toBe(0);
    expect([...travelled(steps, 1).tracks]).toEqual(["sale-api"]);
    expect([...travelled(steps, 1).stations]).toEqual(["sale", "api"]);
  });

  it("lights a line up to the train, from the side it came in", () => {
    const [step] = journey([["sale", "api", "db", "api"]]);
    expect(litRange(step, "sale-api", 300, 0, 120)).toEqual([0, 120]);
    expect(litRange(step, "api-db", 100, 0, 120)).toEqual([0, 0]);
    expect(litRange(step, "api-db", 100, 0, 340)).toEqual([0, 40]);
    /* On the way back it is already lit from end to end. */
    expect(litRange(step, "api-db", 100, 1, 20)).toEqual([0, 100]);

    const [back] = journey([["db", "api"]]);
    expect(litRange(back, "api-db", 100, 0, 30)).toEqual([70, 100]);
  });

  it("keeps the dashes of an asynchronous line in place", () => {
    expect(dashes([0, 0])).toBe("0 99999");
    expect(dashes([10, 40])).toBe("0 10 30 99999");
    const pattern = { dash: 10, gap: 5 };
    expect(dashes([0, 28], pattern)).toBe("0 0 10 5 10 99999");
    expect(dashes([18, 40], pattern)).toBe("0 18 7 5 10 99999");
  });

  it("turns the train around a corner without a spin", () => {
    const corner = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    expect(pointAt(corner, 50)).toMatchObject({ x: 50, y: 0, angle: 0 });
    expect(pointAt(corner, 99.99).angle).toBeCloseTo(45, 0);
    expect(pointAt(corner, 100.01).angle).toBeCloseTo(45, 0);
    expect(pointAt(corner, 150)).toMatchObject({ x: 100, y: 50, angle: 90 });

    const back = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 0 },
    ];
    expect(Math.abs(pointAt(back, 99.99).angle) % 180).toBeCloseTo(0);
  });

  it("gives time to read, and to see where the train stopped", () => {
    const [short, long] = journey([
      ["sale", "api"],
      ["api", "db", "api", "session"],
    ]);
    const text = "a b c d e f g h i j k l m n o p";
    expect(stepMs(short, text)).toBe(1200 + 16 * 280);
    expect(stepMs(long, "a")).toBe(travelMs(long) + 1200);
  });
});

/* The real ones: a step that the train cannot do is a mistake in the content. */
const published = ["content/work", "content/projects"].flatMap((folder) =>
  readdirSync(folder)
    .map((slug) => `${folder}/${slug}/meta.json`)
    .filter((file) => existsSync(file))
    .map((file) => ({
      file,
      meta: JSON.parse(readFileSync(file, "utf8")).diagram,
    }))
    .filter(({ meta }) => meta),
);

describe.each(published)("journey of $file", ({ meta }) => {
  const diagram = diagramSchema.parse({
    ...meta,
    description: "d",
    highlight: "h",
    nodes: meta.nodes.map((item: { id: string }) => ({
      ...item,
      label: item.id,
    })),
    trace: meta.trace.map((nodes: string[]) => ({ nodes, text: "text" })),
  });

  it.each([
    ["wide", wideLayout(diagram, { width: 1200, row: 142, bend: 44 })],
    ["tall", tallLayout(diagram, { lane: 38, row: 84 })],
  ])("rides every step on the %s map", (_, layout) => {
    for (const { runs, route } of buildJourney(diagram, layout)) {
      expect(runs.length).toBeGreaterThan(0);
      expect(runs[0].stops[0].id).toBe(route[0]);
      expect(runs.at(-1)!.stops.at(-1)!.id).toBe(route.at(-1));
      for (const run of runs) {
        expect(pathLength(run.points)).toBeCloseTo(run.length);
        for (const { id, at } of run.stops) {
          const { center, span } = layout.stations.find(
            ({ node }) => node.id === id,
          )!;
          const point = pointAt(run.points, at);
          /* At the station, or somewhere along a wide one. */
          expect(
            Math.hypot(point.x - center.x, point.y - center.y),
          ).toBeLessThanOrEqual(span / 2 + 0.01);
        }
      }
    }
  });
});
