/**
 * What gets in the way of what, under the slate of a draughtsman, measured by the longest way round: every lever is
 * walked along a little at a time, and so is every opening, and each place on the one is held up to each on the other.
 * It takes nothing from `seat.ts` but where the openings are, so that the rules there have something to be asked by.
 */
import { camOf } from '../src/draughtsman';
import { BOARD, leverOf, PUSHED, type DraughtsmanPlan, type Level, type Point } from '../src/level';
import type { Room } from '../src/room';
import { seat } from '../src/seat';
import { PLATE } from '../src/view';
import { inWell } from '../src/well';

/** Something that may not be: what is said of it, what it comes of, and how much room there is to spare, which is under nought where it is. */
export interface Jam {
  readonly said: string;
  readonly of: string;
  readonly by: number;
}

/** How thick a lever is to either side, how far a cam keeps from what it may not touch, and how much plate there is between two openings. */
const LEVER = 1.3,
  CLEAR = 1,
  BETWEEN = 2.5;

const walked = (a: Point, b: Point): Point[] => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2);
  return Array.from({ length: n + 1 }, (_, i): Point => [
    a[0] + ((b[0] - a[0]) * i) / n,
    a[1] + ((b[1] - a[1]) * i) / n,
  ]);
};
const nearest = (these: readonly Point[], those: readonly Point[]): number => {
  let least = Infinity;
  for (const [x, y] of these) for (const [u, v] of those) least = Math.min(least, (x - u) ** 2 + (y - v) ** 2);
  return Math.sqrt(least);
};

/** Whether a place is in what a line goes round: a way out of it to the right goes over the line an odd number of times. */
const within = ([x, y]: Point, line: readonly Point[]): boolean =>
  line.filter(([ax, ay], i) => {
    const [bx, by] = line[(i + 1) % line.length];
    return ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay);
  }).length %
    2 ===
  1;

export function jams(level: Level, room: Room): Jam[] {
  const plan = level.rig as DraughtsmanPlan,
    { eyes, window } = seat(level)!,
    [x0, y0] = inWell(level, plan.at),
    k = plan.scale,
    put = ([x, y]: Point): Point => [x0 + x * k, y0 + y * k],
    fromEdge = ([x, y]: Point) =>
      Math.min(
        x - PLATE.x + PLATE.w / 2,
        PLATE.x + PLATE.w / 2 - x,
        y - PLATE.y + PLATE.h / 2,
        PLATE.y + PLATE.h / 2 - y,
      ),
    [high, wide] = [BOARD.h / 2 + BOARD.end, BOARD.w / 2 + BOARD.end],
    // the two edges of the window that the ends of the levers are seen at, along the middle of what is seen there
    edges = [
      walked(put([-wide, plan.across.from * high]), put([wide, plan.across.from * high])),
      walked(put([plan.up.from * wide, -high]), put([plan.up.from * wide, high])),
    ],
    rim = window.flatMap((p, i) => walked(p, window[(i + 1) % window.length])),
    out: Jam[] = [],
    [one, two] = ([0, 1] as const).map((which) => {
      const at = leverOf(plan, which),
        pin = put(at.pin);
      return {
        name: ['spring', 'last wheel'][which],
        pin,
        axle: put(at.axle),
        r: (camOf(plan, which, 1).most + CLEAR) * k,
        rollers: [-PUSHED, 0, PUSHED].map((by) => put(at.roller(by))),
        arms: [-PUSHED, 0, PUSHED].flatMap((by) => [at.end(by), at.roller(by)].map((p) => walked(pin, put(p)))),
        eye: eyes[which],
        hole: walked(eyes[which].from, eyes[which].to),
      };
    });
  for (const [me, other] of [
    [one, two],
    [two, one],
  ]) {
    const add = (said: string, of: string, by: number) => out.push({ said, of, by }),
      arm = me.arms.flat(),
      EDGE = `the ${me.name}'s cam or its lever comes out from under the plate`,
      AXLE = `the ${me.name}'s lever runs into an axle`,
      LEVERS = `the ${me.name}'s lever runs into the other`;
    add(EDGE, 'cam', fromEdge(me.axle) - me.r);
    add(EDGE, 'pin', fromEdge(me.pin) - LEVER * k - CLEAR);
    edges.forEach((edge, i) => {
      add(
        `the ${me.name}'s cam is seen past the slate`,
        `edge ${i}`,
        nearest([me.axle], edge) - me.r - ((BOARD.end - BOARD.frame) / 2) * k,
      );
    });
    add('one cam runs into the other', 'cams', nearest([me.axle], [other.axle]) - me.r - other.r);
    add(AXLE, 'its own', nearest([me.axle], arm) - 2 * LEVER * k);
    add(AXLE, 'the other', nearest([other.axle], arm) - 2 * LEVER * k);
    add(LEVERS, 'pin', nearest([other.pin], arm) - 2 * LEVER * k);
    other.rollers.forEach((roller, i) => add(LEVERS, `roller ${i}`, nearest([roller], arm) - 2 * LEVER * k));
    add(`the ${me.name}'s roller is seen on two cams`, 'cam', nearest([other.axle], me.hole) - other.r - me.eye.r);
    other.arms.forEach((a, i) =>
      add(`the ${me.name}'s roller is seen with two levers`, `arm ${i}`, nearest(a, me.hole) - me.eye.r - LEVER * k),
    );
    me.hole
      .filter((_, i, all) => [0, (all.length - 1) / 2, all.length - 1].includes(i))
      .forEach(([x, y], i) =>
        add(`the opening over the ${me.name}'s roller is short of room`, `place ${i}`, room.round(x, y) - me.eye.r),
      );
    [me.eye.from, me.eye.to].forEach((p, i) =>
      add(
        `the opening over the ${me.name}'s roller runs into the slate's`,
        `end ${i}`,
        (within(p, window) ? -1 : 1) * nearest([p], rim) - me.eye.r - BETWEEN,
      ),
    );
  }
  out.push({
    said: 'the openings over the rollers run into each other',
    of: 'eyes',
    by: nearest(one.hole, two.hole) - one.eye.r - two.eye.r - BETWEEN,
  });
  return out;
}
