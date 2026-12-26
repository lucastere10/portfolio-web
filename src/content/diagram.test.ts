import { describe, expect, it } from "vitest";
import {
  collectDiagramIssues,
  diagramLocaleSchema,
  diagramMetaSchema,
  resolveDiagram,
} from "./diagram";

const meta = diagramMetaSchema.parse({
  key: "b",
  nodes: [
    { id: "a", col: 0, row: 0 },
    { id: "b", col: 1, row: 0 },
  ],
  edges: [{ from: "a", to: "b" }],
  trace: [["a"], ["a", "b"]],
});

const locale = diagramLocaleSchema.parse({
  description: "A chama B.",
  highlight: "B decide.",
  nodes: { a: { label: "A" }, b: { label: "B", detail: "decide" } },
  trace: ["A recebe.", "A chama B."],
});

describe("diagram", () => {
  it("merges structure and text", () => {
    const diagram = resolveDiagram("demo", meta, locale);
    expect(diagram?.nodes[1]).toMatchObject({ id: "b", label: "B", col: 1 });
    expect(diagram?.trace[1]).toEqual({
      nodes: ["a", "b"],
      text: "A chama B.",
    });
  });

  it("accepts an entry without a diagram", () => {
    expect(collectDiagramIssues(undefined, undefined)).toEqual([]);
    expect(resolveDiagram("demo", undefined, undefined)).toBeUndefined();
  });

  it("rejects structure without text, and text without structure", () => {
    expect(collectDiagramIssues(meta, undefined)).toHaveLength(1);
    expect(collectDiagramIssues(undefined, locale)).toHaveLength(1);
  });

  it("reports nodes, edges and steps that do not match", () => {
    const issues = collectDiagramIssues(
      {
        ...meta,
        key: "x",
        edges: [{ from: "a", to: "y", both: false, async: false }],
      },
      {
        ...locale,
        nodes: { a: { label: "A" }, z: { label: "Z" } },
        trace: ["só um"],
      },
    );
    expect(issues).toEqual([
      'unknown key node "x"',
      'edge points to unknown node "y"',
      'node "b" has no label',
      'label for unknown node "z"',
      'trace goes from "a" to "b" without a line',
      "trace steps differ between meta.json and text",
    ]);
  });

  it("reports a step that goes where there is no line", () => {
    const nodes = [...meta.nodes, { id: "c", col: 2, row: 0, rowSpan: 1 }];
    const issues = collectDiagramIssues(
      {
        ...meta,
        nodes,
        trace: [
          ["a", "b", "a"],
          ["a", "c"],
        ],
      },
      { ...locale, nodes: { ...locale.nodes, c: { label: "C" } } },
    );
    expect(issues).toEqual(['trace goes from "a" to "c" without a line']);
  });
});
