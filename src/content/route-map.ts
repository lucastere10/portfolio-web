import { z } from "zod";

/**
 * The home map: every case, project and lab is a station on one of five lines.
 * The order of the stops is editorial and lives in content/pages/home/map.json.
 */

/** Every line has its own colour, in src/app/globals.css. */
export const LINE_IDS = [
  "agents",
  "payments",
  "products",
  "data",
  "backend",
] as const;

export type LineId = (typeof LINE_IDS)[number];

/** The labels of a line have to fit side by side. The one with the personal
    projects is the longest, and has room for two more. */
export const maxStops = (line: LineId): number => (line === "products" ? 7 : 5);

const stopKeySchema = z.string().regex(/^(work|projects|labs)\/[a-z0-9-]+$/);

export const routeMapSchema = z.object({
  /** Where the opening route goes. */
  start: stopKeySchema,
  lines: z
    .array(
      z
        .object({
          id: z.enum(LINE_IDS),
          stops: z.array(stopKeySchema).min(1),
        })
        .refine(({ id, stops }) => stops.length <= maxStops(id), {
          error: "more stations than the line has room for",
        }),
    )
    .length(LINE_IDS.length),
});

export type RouteMapConfig = z.infer<typeof routeMapSchema>;

export type RouteStop = {
  /** Same as the path of the page: "work/ai-agents-adk". */
  key: string;
  line: LineId;
  label: string;
  name: string;
  summary: string;
  /** Labs are simulations, so they get a smaller stop than real systems. */
  minor: boolean;
};

export type RouteLine = { id: LineId; name: string; stops: RouteStop[] };

/** Every way the map can disagree with the content. Empty when they match. */
export function collectRouteMapIssues(
  map: RouteMapConfig,
  contentKeys: string[],
  lineNames: Record<string, string>,
): string[] {
  const issues: string[] = [];
  const stops = map.lines.flatMap((line) => line.stops);
  const known = new Set(contentKeys);

  for (const key of new Set(stops)) {
    if (!known.has(key)) issues.push(`station without a page: ${key}`);
    if (stops.filter((stop) => stop === key).length > 1) {
      issues.push(`station on the map twice: ${key}`);
    }
  }
  for (const key of contentKeys) {
    if (!stops.includes(key)) issues.push(`page without a station: ${key}`);
  }
  if (!stops.includes(map.start)) {
    issues.push(`opening route goes nowhere: ${map.start}`);
  }
  for (const line of map.lines) {
    if (!lineNames[line.id]) issues.push(`line without a name: ${line.id}`);
  }
  return issues;
}
