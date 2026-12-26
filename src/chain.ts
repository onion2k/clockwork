/**
 * How a chain lies round two wheels, and where each of its links is: what
 * draws it, and what sets the wheels' teeth to it. The rules of where one
 * may go are in `train.ts`. A belt that crosses is a chain in all but this,
 * that it goes round the second wheel the other way, and over itself on the
 * way there.
 *
 * The loop is the same on either side of the line through the two wheels, so
 * from the far side of one to the far side of the other is half of it
 * whichever way it is gone. With an even number of links there is then a
 * joint at the one place just when there is one at the other, and a wheel's
 * teeth can be set by the other's with no need to know how long the loop is.
 *
 * A link is a tooth long. A loop is hardly ever a whole number of teeth
 * round, so its links are drawn longer or shorter by the hair that closes it,
 * which nobody sees: what they would see is a gap.
 */
import type { Point } from './level';
import { TEETH } from './phase';
import { UNIT } from './view';

const TURN = Math.PI * 2;
/** How long a link is, from joint to joint: as far as from one tooth to the next, round any wheel. */
export const LINK = (TURN * UNIT) / TEETH;
/** How far to either side of where a belt crosses itself the one run is lifted over the other. */
const CLIMB = 2.5 * LINK;
/** The most links a loop can have in the plate's room, which is a belt's. */
export const MOST_LINKS = 84;

/**
 * A loop as it stands: where the two wheels are, what size, and how far round the first of them is. A wheel of the
 * player's is a whole size, and one of a rig's is any number of teeth.
 */
export interface Loop {
  readonly a: Point;
  readonly sizeA: number;
  readonly b: Point;
  readonly sizeB: number;
  readonly angle: number;
  /** Whether it crosses over itself between them. */
  readonly crossed?: boolean;
}

/** A link: where its middle is, which way it lies, and whether it is one of the narrower. */
export interface Joint {
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly inner: boolean;
}

/**
 * How much more than half of the first wheel the chain is on, on each side: less than none, where it is the smaller,
 * and then as much more of the second. A belt that crosses is on more than half of both.
 */
const extra = (a: Point, sizeA: number, b: Point, sizeB: number, crossed: boolean) =>
  Math.asin(((crossed ? sizeA + sizeB : sizeA - sizeB) * UNIT) / Math.hypot(b[0] - a[0], b[1] - a[1]));

export function loopLength(a: Point, sizeA: number, b: Point, sizeB: number, crossed = false): number {
  const over = extra(a, sizeA, b, sizeB, crossed);
  const run = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.cos(over);
  return 2 * run + sizeA * UNIT * (Math.PI + 2 * over) + sizeB * UNIT * (Math.PI + (crossed ? 2 : -2) * over);
}

/** How many links it has: the even number that needs the least stretching. */
export const linksIn = (a: Point, sizeA: number, b: Point, sizeB: number, crossed = false): number =>
  2 * Math.round(loopLength(a, sizeA, b, sizeB, crossed) / LINK / 2);

/** The angle of the second wheel that puts its teeth in the chain, with the first at `angle`. */
export function followChain(a: Point, sizeA: number, angle: number, b: Point, sizeB: number, crossed = false): number {
  // from each, the way straight on past it from the other
  const pastB = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const gone = ((angle - pastB - Math.PI) * sizeA) / sizeB;
  return crossed ? pastB - gone : pastB + gone;
}

/** Where the last joint asked for is. It is one, written into, since a chain is laid every frame. */
const joint = { x: 0, y: 0 };

/**
 * Every link, told to `lay` one after another and counter-clockwise, with nothing made on the way. Each lies between
 * its two joints, which are on the path, and keeps its place in the order as the chain goes round, so that an outer
 * link is always one. `over` is how far it is lifted over the other run of a belt where the two cross, or under it:
 * from 1 to -1, and nought anywhere else.
 */
export function layLinks(
  loop: Loop,
  lay: (x: number, y: number, along: number, inner: boolean, over: number) => void,
): void {
  const { a, sizeA, b, sizeB, angle, crossed = false } = loop;
  const over = extra(a, sizeA, b, sizeB, crossed),
    long = loopLength(a, sizeA, b, sizeB, crossed),
    n = linksIn(a, sizeA, b, sizeB, crossed);
  const ra = sizeA * UNIT,
    rb = sizeB * UNIT,
    pastA = Math.atan2(a[1] - b[1], a[0] - b[0]);
  // the loop from the far side of the first wheel: half of what is on it, a run, all that is on the second, the
  // other run, and the other half
  const onA = ra * (Math.PI / 2 + over),
    run = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.cos(over),
    onB = rb * (Math.PI + (crossed ? 2 : -2) * over);
  const out = pastA + Math.PI / 2 + over,
    back = pastA - Math.PI / 2 - over;
  // a belt comes to the second wheel on its far side, and goes round it backwards
  const across = crossed ? Math.PI : 0,
    way = crossed ? -1 : 1;
  // the runs cross nearer the smaller wheel, by their sizes, and no more of one is lifted than there is of it
  const cross = (run * ra) / (ra + rb),
    lifted = Math.min(CLIMB, cross, run - cross);
  const climb = (off: number) => (off < lifted ? 0.5 + 0.5 * Math.cos((Math.PI * off) / lifted) : 0);
  /** A point on one of the wheels, `at` round it, and then `on` along the way the chain is going there. */
  const from = (middle: Point, r: number, at: number, on: number) => {
    joint.x = middle[0] + r * Math.cos(at) - on * Math.sin(at);
    joint.y = middle[1] + r * Math.sin(at) + on * Math.cos(at);
  };
  const round = (links: number) => {
    const s = (links * long) / n;
    return s - Math.floor(s / long) * long;
  };
  const goTo = (links: number) => {
    const s = round(links);
    if (s < onA) from(a, ra, pastA + s / ra, 0);
    else if (s < onA + run) from(a, ra, out, s - onA);
    else if (s < onA + run + onB) from(b, rb, out + across + (way * (s - onA - run)) / rb, 0);
    else if (s < onA + 2 * run + onB) from(b, rb, back + across, way * (s - onA - run - onB));
    else from(a, ra, pastA + (s - long) / ra, 0);
  };
  // a joint is in the middle of a gap, half a tooth on from a tooth
  const gone = ((angle - pastA) * TEETH * sizeA) / TURN + 0.5;
  goTo(gone);
  for (let i = 0; i < n; i++) {
    const { x, y } = joint;
    goTo(gone + i + 1);
    let up = 0;
    if (crossed) {
      const s = round(gone + i + 0.5);
      up = climb(Math.abs(s - onA - cross)) - climb(Math.abs(s - onA - run - onB - (run - cross)));
    }
    lay((x + joint.x) / 2, (y + joint.y) / 2, Math.atan2(joint.y - y, joint.x - x), i % 2 === 0, up);
  }
}
