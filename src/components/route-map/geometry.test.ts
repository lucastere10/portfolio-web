import { describe, expect, it } from "vitest";
import { LINE_IDS, maxStops } from "../../content/route-map";
import {
  leadLength,
  leadPath,
  linePath,
  MAP,
  placeStops,
  tripPath,
  TRUNK,
  type Point,
} from "./geometry";

const pointsOf = (path: string): Point[] =>
  path
    .slice(1)
    .split("L")
    .map((point) => {
      const [x, y] = point.split(" ").map(Number);
      return { x, y };
    });

const expectOnlyMapTurns = (points: Point[]) =>
  points.slice(1).forEach((point, i) => {
    const dx = Math.abs(point.x - points[i].x);
    const dy = Math.abs(point.y - points[i].y);
    expect(dx < 0.01 || dy < 0.01 || Math.abs(dx - dy) < 0.01).toBe(true);
  });

describe("route map geometry", () => {
  it("keeps every stop inside the map and apart from its neighbours", () => {
    for (const [line, id] of LINE_IDS.entries()) {
      for (let count = 1; count <= maxStops(id); count++) {
        const stops = placeStops(line, count);
        expect(stops).toHaveLength(count);
        stops.forEach((stop, i) => {
          expect(stop.x).toBeLessThan(MAP.width);
          expect(Math.abs(stop.y)).toBeLessThan(MAP.height / 2);
          if (i === 0) return;
          const previous = stops[i - 1];
          expect(
            Math.hypot(stop.x - previous.x, stop.y - previous.y),
          ).toBeGreaterThan(55);
        });
      }
    }
  });

  it("ends every trip at its stop, turning only at 45 degrees", () => {
    for (const [line, id] of LINE_IDS.entries()) {
      for (const stop of placeStops(line, maxStops(id))) {
        const points = pointsOf(tripPath({ x: -70, y: -330 }, line, stop));
        const end = points.at(-1)!;
        expect(end.x).toBeCloseTo(stop.x);
        expect(end.y).toBeCloseTo(stop.y);
        expectOnlyMapTurns(points);
      }
    }
  });

  it("follows the question field from the trunk to the top of the screen", () => {
    /* From no room at all beside the field to a very wide screen. */
    for (const x of [0, -70, -330]) {
      expect(pointsOf(leadPath({ x, y: 0 }))).toEqual([
        { x, y: 0 },
        { x: TRUNK.server, y: 0 },
      ]);
      for (const y of [-2, -30, -350]) {
        const points = pointsOf(leadPath({ x, y }));
        expect(points[0]).toEqual({ x, y });
        expect(points.at(-1)).toEqual({ x: TRUNK.server, y: 0 });
        expectOnlyMapTurns(points);
        points.slice(1).forEach((point, i) => {
          expect(point.x).toBeGreaterThanOrEqual(points[i].x);
        });
        expect(leadLength({ x, y })).toBeGreaterThan(TRUNK.server - x);
      }
    }
  });

  it("gives every line its own first turn and its own end", () => {
    const lines = [0, 1, 2, 3, 4].map((line) => pointsOf(linePath(line)));
    const turns = lines.map((points) => `${points[1].x} ${points[1].y}`);
    const ends = lines.map((points) => points.at(-1)!.x);
    expect(new Set(turns).size).toBe(lines.length);
    expect(new Set(ends).size).toBe(lines.length);
  });

  it("places another number of stops along the same line", () => {
    const four = placeStops(4, 4);
    const five = placeStops(4, 5);
    expect(four[0]).toEqual(five[0]);
    expect(four.at(-1)).toEqual(five.at(-1));
  });
});
