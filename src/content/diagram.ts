import { z } from "zod";

/**
 * System diagrams.
 *
 * Structure (positions, edges, which node matters most) is locale-agnostic and
 * lives in meta.json. Every word a visitor reads lives in the locale MDX.
 */

const diagramNodeMetaSchema = z.object({
  id: z.string().min(1),
  /** Position along the flow, left to right (top to bottom on small screens). */
  col: z.number().int().nonnegative(),
  /** Position across the flow. */
  row: z.number().int().nonnegative(),
  /** How many rows the node covers, for a node every path goes through. */
  rowSpan: z.number().int().positive().default(1),
});

const diagramEdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  /** Request and response travel on the same line. */
  both: z.boolean().default(false),
  /** Queue, schedule or polling: drawn dashed. */
  async: z.boolean().default(false),
});

export const diagramMetaSchema = z.object({
  /** The one node that carries the main architectural decision. */
  key: z.string().min(1),
  nodes: z.array(diagramNodeMetaSchema).min(2),
  edges: z.array(diagramEdgeSchema).min(1),
  /** Where the train goes at each step of the walkthrough, station by station.
      A station can come up twice. Against the arrow of a one-way line there is
      no ride: the train leaves the map and comes in at the next station. */
  trace: z.array(z.array(z.string().min(1)).min(1)).optional(),
});

export const diagramLocaleSchema = z.object({
  /** Text alternative: must describe the flow without the picture. */
  description: z.string().min(1),
  /** One sentence about the key node. */
  highlight: z.string().min(1),
  nodes: z.record(
    z.string(),
    z.object({ label: z.string().min(1), detail: z.string().optional() }),
  ),
  trace: z.array(z.string().min(1)).optional(),
});

export const diagramSchema = z.object({
  key: z.string(),
  description: z.string(),
  highlight: z.string(),
  nodes: z.array(
    diagramNodeMetaSchema.extend({
      label: z.string(),
      detail: z.string().optional(),
    }),
  ),
  edges: z.array(diagramEdgeSchema),
  trace: z.array(z.object({ text: z.string(), nodes: z.array(z.string()) })),
});

export type DiagramMeta = z.infer<typeof diagramMetaSchema>;
export type DiagramLocale = z.infer<typeof diagramLocaleSchema>;
export type Diagram = z.infer<typeof diagramSchema>;

/** Every way structure and translation can disagree. Empty when they match. */
export function collectDiagramIssues(
  meta: DiagramMeta | undefined,
  locale: DiagramLocale | undefined,
): string[] {
  if (!meta && !locale) return [];
  if (!meta) return ["diagram text without diagram structure in meta.json"];
  if (!locale) return ["diagram structure without diagram text"];

  const issues: string[] = [];
  const ids = new Set(meta.nodes.map((node) => node.id));

  if (ids.size !== meta.nodes.length) issues.push("duplicate diagram node id");
  if (!ids.has(meta.key)) issues.push(`unknown key node "${meta.key}"`);

  for (const edge of meta.edges) {
    for (const end of [edge.from, edge.to]) {
      if (!ids.has(end)) issues.push(`edge points to unknown node "${end}"`);
    }
  }
  for (const id of ids) {
    if (!locale.nodes[id]) issues.push(`node "${id}" has no label`);
  }
  for (const id of Object.keys(locale.nodes)) {
    if (!ids.has(id)) issues.push(`label for unknown node "${id}"`);
  }
  for (const step of meta.trace ?? []) {
    for (const id of step) {
      if (!ids.has(id)) issues.push(`trace goes to unknown node "${id}"`);
    }
    for (const [i, to] of step.entries()) {
      const from = step[i - 1];
      if (from === undefined || !ids.has(from) || !ids.has(to)) continue;
      const joined = meta.edges.some(
        (edge) =>
          (edge.from === from && edge.to === to) ||
          (edge.from === to && edge.to === from),
      );
      if (!joined) {
        issues.push(`trace goes from "${from}" to "${to}" without a line`);
      }
    }
  }
  if ((meta.trace?.length ?? 0) !== (locale.trace?.length ?? 0)) {
    issues.push("trace steps differ between meta.json and text");
  }
  return issues;
}

export function resolveDiagram(
  slug: string,
  meta: DiagramMeta | undefined,
  locale: DiagramLocale | undefined,
): Diagram | undefined {
  const issues = collectDiagramIssues(meta, locale);
  if (issues.length > 0) {
    throw new Error(`Invalid diagram for ${slug}: ${issues.join("; ")}`);
  }
  if (!meta || !locale) return undefined;

  return diagramSchema.parse({
    key: meta.key,
    description: locale.description,
    highlight: locale.highlight,
    nodes: meta.nodes.map((node) => ({ ...node, ...locale.nodes[node.id] })),
    edges: meta.edges,
    trace: (meta.trace ?? []).map((nodes, i) => ({
      nodes,
      text: locale.trace?.[i] ?? "",
    })),
  });
}
