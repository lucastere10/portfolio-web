import type { Diagram } from "@/content/diagram";

/**
 * System diagrams drawn as a transit map: parts are stations, connections are
 * lines that only turn at 45 degrees. Two layouts share the same data: `wide`
 * follows the grid of the content, `tall` puts one station per row so the
 * labels fit next to it on a phone.
 */

type Node = Diagram["nodes"][number];
type Edge = Diagram["edges"][number];
type Point = { x: number; y: number };

export type Station = {
  node: Node;
  /** Center of the station, or of the capsule when it spans several rows. */
  center: Point;
  /** Distance between the ends of a capsule. 0 for a round station. */
  span: number;
  label: "below" | "above" | "right";
};

export type Track = {
  id: string;
  from: string;
  to: string;
  async: boolean;
  points: Point[];
  /** Where the direction mark goes. Two-way lines have none. */
  arrow: (Point & { angle: number }) | null;
};

export type DiagramLayout = {
  width: number;
  height: number;
  stations: Station[];
  tracks: Track[];
};

const lanes = (node: Node) => ({
  first: node.row,
  last: node.row + node.rowSpan - 1,
});

/** The lane where a line meets a node, as level as possible with the other. */
function meetingLane(node: Node, other: Node): number {
  const { first, last } = lanes(node);
  const target = lanes(other);
  if (first === last) return first;
  const middle = (target.first + target.last) / 2;
  if (middle >= first && middle <= last) return middle;
  return middle < first ? first : last;
}

function midpoint(points: Point[]): Track["arrow"] {
  const parts = points.slice(1).map((end, i) => {
    const start = points[i];
    return {
      start,
      end,
      length: Math.hypot(end.x - start.x, end.y - start.y),
    };
  });
  /* The longest stretch has the most room for the mark. */
  const part = parts.reduce((a, b) => (b.length > a.length ? b : a));
  return {
    x: (part.start.x + part.end.x) / 2,
    y: (part.start.y + part.end.y) / 2,
    angle:
      (Math.atan2(part.end.y - part.start.y, part.end.x - part.start.x) * 180) /
      Math.PI,
  };
}

const track = (edge: Edge, points: Point[]): Track => ({
  id: `${edge.from}-${edge.to}`,
  from: edge.from,
  to: edge.to,
  async: edge.async,
  points,
  arrow: edge.both ? null : midpoint(points),
});

function resolveEdges(diagram: Diagram) {
  const byId = new Map(diagram.nodes.map((node) => [node.id, node]));
  return diagram.edges.flatMap((edge) => {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    return from && to ? [{ edge, from, to }] : [];
  });
}

export function wideLayout(
  diagram: Diagram,
  size: { width: number; row: number; bend: number },
): DiagramLayout {
  const cols = Math.max(...diagram.nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...diagram.nodes.map((n) => n.row + n.rowSpan));
  const cell = size.width / cols;
  const x = (col: number) => (col + 0.5) * cell;
  const y = (lane: number) => (lane + 0.5) * size.row;
  const edges = resolveEdges(diagram);

  const stations = diagram.nodes.map((node): Station => {
    const { first, last } = lanes(node);
    /* A line going down from here would run through a label placed below. */
    const goesDown = edges.some(
      ({ from, to }) =>
        from.col === to.col &&
        (from === node || to === node) &&
        Math.max(from.row, to.row) > node.row,
    );
    return {
      node,
      center: { x: x(node.col), y: (y(first) + y(last)) / 2 },
      span: y(last) - y(first),
      label: goesDown || node.rowSpan > 1 ? "above" : "below",
    };
  });

  const tracks = edges.map(({ edge, from, to }) => {
    const start = { x: x(from.col), y: y(meetingLane(from, to)) };
    const end = { x: x(to.col), y: y(meetingLane(to, from)) };
    if (start.x === end.x || start.y === end.y)
      return track(edge, [start, end]);

    /* Turn where no label is: after the source when going up, before the
       target when going down. */
    const direction = Math.sign(end.x - start.x);
    const rise = Math.abs(end.y - start.y);
    const run = Math.min(rise, Math.abs(end.x - start.x) - size.bend);
    const goingDown = end.y > start.y;
    const turnOut = goingDown
      ? end.x - direction * (size.bend + run)
      : start.x + direction * size.bend;
    return track(edge, [
      start,
      { x: turnOut, y: start.y },
      { x: turnOut + direction * run, y: end.y },
      end,
    ]);
  });

  return { width: size.width, height: rows * size.row, stations, tracks };
}

export function tallLayout(
  diagram: Diagram,
  size: { lane: number; row: number },
): DiagramLayout {
  const edges = resolveEdges(diagram);
  /* Columns are the order of the flow, unless it turns back: then the order of
     the content is the only one that reads from start to end. */
  const turnsBack = edges.some(
    ({ edge, from, to }) => !edge.both && to.col < from.col,
  );
  const ordered = turnsBack
    ? diagram.nodes
    : [...diagram.nodes].sort((a, b) => a.col - b.col || a.row - b.row);
  const laneCount = Math.max(...ordered.map((n) => n.row + n.rowSpan));
  const position = new Map(ordered.map((node, i) => [node.id, i]));
  const x = (lane: number) => (lane + 0.5) * size.lane;
  const y = (row: number) => (row + 0.5) * size.row;
  const occupied = (row: number, lane: number) => {
    const { first, last } = lanes(ordered[row]);
    return lane >= first && lane <= last;
  };

  const stations = ordered.map((node, i): Station => {
    const { first, last } = lanes(node);
    return {
      node,
      center: { x: (x(first) + x(last)) / 2, y: y(i) },
      span: x(last) - x(first),
      label: "right",
    };
  });

  const tracks = edges.map(({ edge, from, to }) => {
    const fromRow = position.get(from.id) ?? 0;
    const toRow = position.get(to.id) ?? 0;
    const fromLane = meetingLane(from, to);
    const toLane = meetingLane(to, from);
    const start = { x: x(fromLane), y: y(fromRow) };
    const end = { x: x(toLane), y: y(toRow) };
    if (fromLane === toLane) return track(edge, [start, end]);

    /* Change lanes between two rows where neither lane has a station. */
    const step = Math.sign(toRow - fromRow);
    let change = fromRow;
    for (let row = fromRow; row !== toRow; row += step) {
      let free = true;
      for (let r = fromRow + step; r !== toRow; r += step) {
        const before = step > 0 ? r <= row : r >= row;
        if (occupied(r, before ? fromLane : toLane)) free = false;
      }
      if (free) {
        change = row;
        break;
      }
    }
    const half = Math.min(Math.abs(end.x - start.x), size.row) / 2;
    const middle = y(change + step / 2);
    return track(edge, [
      start,
      { x: start.x, y: middle - step * half },
      { x: end.x, y: middle + step * half },
      end,
    ]);
  });

  return {
    width: laneCount * size.lane,
    height: ordered.length * size.row,
    stations,
    tracks,
  };
}
