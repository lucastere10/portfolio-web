/**
 * Geometry of the home map, in map units. The trunk (question, server, agent,
 * search) runs along y = 0 and five lines leave the search station. Each line
 * has a course of its own: where it leaves, where it turns and where it ends.
 * Everything scales by one factor, so angles never change.
 */

export const MAP = { width: 1050, height: 740 };

/** Stations of the agent itself, along the trunk. */
export const TRUNK = { server: 58, agent: 152, search: 302 };

export const SEARCH_HALF_HEIGHT = 72;

export type Point = { x: number; y: number };
export type LabelSide = "below" | "left" | "right";
export type StopPosition = Point & { side: LabelSide };

type Course = {
  /** From the search station to the end of the line, turning at 45 degrees. */
  points: Point[];
  /** Places picked by hand so that no label touches another one. */
  stops: Point[];
  /** Name of the line: after its last stop, or above it and ending at `x`. */
  name: Point & { place: "after" | "above" };
};

const p = (x: number, y: number): Point => ({ x, y });

/** Past the right edge of any window: the section clips it. */
const OFF_SCREEN = 2200;

/** From top to bottom, in the order of `map.json`. */
const COURSES: Course[] = [
  /* Leaves from the top, goes over the payments line and comes down to end. */
  {
    points: [
      p(302, 0),
      p(302, -185),
      p(437, -320),
      p(880, -320),
      p(965, -235),
      p(965, -170),
    ],
    stops: [
      p(302, -142),
      p(505, -320),
      p(665, -320),
      p(815, -320),
      p(965, -170),
    ],
    name: { ...p(880, -320), place: "above" },
  },
  /* The shortest one. */
  {
    points: [p(302, -36), p(400, -36), p(539, -175), p(755, -175)],
    stops: [p(480, -116), p(605, -175), p(755, -175)],
    name: { ...p(755, -175), place: "after" },
  },
  /* Straight on and off the screen: the projects section picks it up. */
  {
    points: [p(302, 0), p(OFF_SCREEN, 0)],
    stops: [
      p(470, 0),
      p(562, 0),
      p(643, 0),
      p(726, 0),
      p(819, 0),
      p(912, 0),
      p(995, 0),
    ],
    name: { ...p(1050, 0), place: "above" },
  },
  {
    points: [p(302, 24), p(390, 24), p(526, 160), p(1000, 160)],
    stops: [p(478, 112), p(655, 160), p(775, 160), p(890, 160), p(1000, 160)],
    name: { ...p(1020, 160), place: "above" },
  },
  /* Goes straight down before it turns. */
  {
    points: [
      p(302, 48),
      p(350, 48),
      p(420, 118),
      p(420, 276),
      p(454, 310),
      p(800, 310),
    ],
    stops: [p(420, 190), p(420, 248), p(545, 310), p(675, 310), p(800, 310)],
    name: { ...p(800, 310), place: "after" },
  },
];

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** Index of the stretch a point is on: it goes from that corner to the next. */
function stretchOf({ points }: Course, stop: Point): number {
  return points.findIndex((from, i) => {
    const to = points[i + 1];
    return (
      to !== undefined &&
      Math.abs(distance(from, stop) + distance(stop, to) - distance(from, to)) <
        0.01
    );
  });
}

/** The same course with another number of stops, at equal distances. */
function spread(course: Course, count: number): Point[] {
  const first = course.stops[0];
  const last = course.stops.at(-1)!;
  const start = stretchOf(course, first);
  const path = [
    first,
    ...course.points.slice(start + 1, stretchOf(course, last) + 1),
    last,
  ];
  const lengths = path.slice(1).map((point, i) => distance(path[i], point));
  const total = lengths.reduce((sum, length) => sum + length, 0);

  return Array.from({ length: count }, (_, i) => {
    let left = count === 1 ? total : (total * i) / (count - 1);
    let stretch = 0;
    while (stretch < lengths.length - 1 && left > lengths[stretch]) {
      left -= lengths[stretch++];
    }
    const from = path[stretch];
    const to = path[stretch + 1];
    const t = Math.min(1, left / lengths[stretch]);
    return p(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
  });
}

function labelSide(line: number, stop: Point): LabelSide {
  const { points, stops } = COURSES[line];
  const stretch = stretchOf(COURSES[line], stop);
  /* The end of a line has room below it, whatever its direction. */
  const end = stops.at(-1)!;
  if (
    points[stretch].y === points[stretch + 1].y ||
    distance(stop, end) < 0.01
  ) {
    return "below";
  }
  /* The lines above the trunk have their room on the left, the others on the
     right. */
  return stop.y < 0 ? "left" : "right";
}

const pathLength = (points: Point[]) =>
  points
    .slice(1)
    .reduce((sum, point, i) => sum + distance(points[i], point), 0);

/** Length of a line, from the search station to its end. */
export const lineLength = (line: number) => pathLength(COURSES[line].points);

/** How far from the search station a point of the line is. */
export const lengthTo = (line: number, point: Point) =>
  pathLength(upTo(line, point));

/** Where the stops of a line go. `line` is the index from top to bottom. */
export function placeStops(line: number, count: number): StopPosition[] {
  const course = COURSES[line];
  const stops =
    course.stops.length === count ? course.stops : spread(course, count);
  return stops.map((stop) => ({ ...stop, side: labelSide(line, stop) }));
}

export const lineName = (line: number) => COURSES[line].name;

const draw = (points: Point[]) =>
  `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`;

export const linePath = (line: number): string => draw(COURSES[line].points);

const upTo = (line: number, stop: Point): Point[] => [
  ...COURSES[line].points.slice(0, stretchOf(COURSES[line], stop) + 1),
  p(stop.x, stop.y),
];

/** Size of the turns between the question field and the first station. */
const BEND = 24;
/** Straight bits at each end: out of the field, and into the station. */
const OUT = 6;
const INTO = 14;

/**
 * From the question field to the first station. The field is level with the
 * trunk in the opening. In a conversation it is at the top of the screen, and
 * the line comes down to the agent.
 */
function leadPoints(field: Point): Point[] {
  const station = p(TRUNK.server, 0);
  const height = Math.abs(field.y);
  if (height < 1) return [p(field.x, 0), station];

  const left = field.x + OUT;
  const right = station.x - INTO;
  const bend = Math.max(0, Math.min(BEND, height / 2, (right - left) / 2));
  const x = (left + right) / 2;
  const side = Math.sign(field.y);
  return [
    field,
    p(x - bend, field.y),
    p(x, field.y - side * bend),
    p(x, side * bend),
    p(x + bend, 0),
    station,
  ];
}

export const leadPath = (field: Point): string => draw(leadPoints(field));

export const leadLength = (field: Point): number =>
  pathLength(leadPoints(field));

/** The whole trip: from the question field to one stop. */
export const tripPath = (field: Point, line: number, stop: Point): string =>
  draw([...leadPoints(field), p(TRUNK.search, 0), ...upTo(line, stop)]);
