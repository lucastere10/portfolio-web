import { describe, expect, it } from "vitest";
import { diagramSchema } from "../../content/diagram";
import { tallLayout, wideLayout } from "./layout";

const node = (id: string, col: number, row: number, rowSpan = 1) => ({
  id,
  col,
  row,
  rowSpan,
  label: id,
});

/* api -> cards has to change lanes without crossing the stations of log or pix. */
const diagram = diagramSchema.parse({
  key: "gate",
  description: "d",
  highlight: "h",
  nodes: [
    node("gate", 0, 0, 2),
    node("api", 1, 0),
    node("log", 1, 1),
    node("pix", 2, 0),
    node("cards", 2, 1),
  ],
  edges: [
    { from: "gate", to: "api", both: true },
    { from: "api", to: "log" },
    { from: "api", to: "pix" },
    { from: "api", to: "cards" },
  ],
  trace: [],
});

describe("diagram layout", () => {
  it("levels the line with a station that spans rows", () => {
    const { tracks } = wideLayout(diagram, { width: 900, row: 100, bend: 40 });
    const line = tracks.find((track) => track.id === "gate-api")!;
    expect(line.points).toHaveLength(2);
    expect(line.points[0].y).toBe(line.points[1].y);
    expect(line.arrow).toBeNull();
  });

  it("moves the label away from a line that goes down", () => {
    const { stations } = wideLayout(diagram, {
      width: 900,
      row: 100,
      bend: 40,
    });
    const label = Object.fromEntries(
      stations.map((station) => [station.node.id, station.label]),
    );
    expect(label).toMatchObject({ gate: "above", api: "above", log: "below" });
  });

  it("changes lanes only between rows that are free in the tall layout", () => {
    const { tracks, stations } = tallLayout(diagram, { lane: 40, row: 80 });
    const track = tracks.find((item) => item.id === "api-cards")!;
    const crossed = stations.filter(
      ({ node: { id }, center }) =>
        !["api", "cards"].includes(id) &&
        track.points.slice(1).some((end, i) => {
          const start = track.points[i];
          const within = (center.y - start.y) * (center.y - end.y) < 0;
          const vertical = start.x === end.x;
          return within && vertical && center.x === start.x;
        }),
    );
    expect(crossed).toEqual([]);
  });
});
