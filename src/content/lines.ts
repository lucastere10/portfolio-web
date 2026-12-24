import "server-only";

import fs from "node:fs";
import path from "node:path";
import {
  routeMapSchema,
  type LineId,
  type RouteMapConfig,
} from "@/content/route-map";

const MAP_PATH = path.join(
  process.cwd(),
  "content",
  "pages",
  "home",
  "map.json",
);

export function readRouteMap(): RouteMapConfig {
  return routeMapSchema.parse(JSON.parse(fs.readFileSync(MAP_PATH, "utf8")));
}

/** The line a page belongs to, by path: "work/ai-agents-adk". */
export function lineOf(key: string): LineId {
  const line = readRouteMap().lines.find(({ stops }) => stops.includes(key));
  if (!line) throw new Error(`Page without a station: ${key}`);
  return line.id;
}

/** Splits a list by line, in the order of the map. Empty lines are left out. */
export function groupByLine<T>(
  items: T[],
  keyOf: (item: T) => string,
): { line: LineId; items: T[] }[] {
  return readRouteMap()
    .lines.map(({ id, stops }) => ({
      line: id,
      items: items.filter((item) => stops.includes(keyOf(item))),
    }))
    .filter((group) => group.items.length > 0);
}
