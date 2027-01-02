import { describe, expect, it } from "vitest";
import { collectRouteMapIssues, routeMapSchema } from "./route-map";

const map = routeMapSchema.parse({
  start: "work/a",
  lines: [
    { id: "agents", stops: ["work/a"] },
    { id: "payments", stops: ["work/b"] },
    { id: "products", stops: ["projects/c"] },
    { id: "data", stops: ["labs/d"] },
    { id: "backend", stops: ["labs/e"] },
  ],
});
const keys = ["work/a", "work/b", "projects/c", "labs/d", "labs/e"];
const names = {
  agents: "1",
  payments: "2",
  products: "3",
  data: "4",
  backend: "5",
};

describe("route map", () => {
  it("accepts a map where every page has one station", () => {
    expect(collectRouteMapIssues(map, keys, names)).toEqual([]);
  });

  it("reports pages and stations that do not match", () => {
    expect(
      collectRouteMapIssues(map, ["work/a", "work/z", ...keys.slice(2)], names),
    ).toEqual([
      "station without a page: work/b",
      "page without a station: work/z",
    ]);
  });

  it("refuses more stations than a line has room for", () => {
    const withStops = (id: string, count: number) => ({
      ...map,
      lines: map.lines.map((line) =>
        line.id === id
          ? {
              ...line,
              stops: Array.from({ length: count }, (_, i) => `labs/${i}`),
            }
          : line,
      ),
    });
    expect(routeMapSchema.safeParse(withStops("products", 6)).success).toBe(
      true,
    );
    expect(routeMapSchema.safeParse(withStops("products", 7)).success).toBe(
      false,
    );
    expect(routeMapSchema.safeParse(withStops("payments", 6)).success).toBe(
      false,
    );
  });

  it("reports repeated stations, lost start and unnamed lines", () => {
    const broken = {
      start: "work/x",
      lines: map.lines.map((line, i) =>
        i === 1 ? { ...line, stops: ["work/a", "work/b"] } : line,
      ),
    };
    expect(
      collectRouteMapIssues(broken, keys, { ...names, backend: "" }),
    ).toEqual([
      "station on the map twice: work/a",
      "opening route goes nowhere: work/x",
      "line without a name: backend",
    ]);
  });
});
