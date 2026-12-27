/**
 * How much two levels look alike when they are done, whichever wheel is the spring's. The same train read from its other
 * end is another puzzle to the rules, and to whoever has just done the one it is the same again: two such were chosen
 * side by side, and nothing but looking at them said so.
 */
import type { Level } from '../src/level';
import { chainsOf, fixed, wheelsOf, type Piece } from '../src/train';

/** A thing on a plate: where it is, and what it is seen to be. */
export interface Thing {
  readonly x: number;
  readonly y: number;
  readonly is: string;
}

/** How near two things are to be taken for in the same place. A small wheel is two across. */
const NEAR = 0.3;

/** All that is on a plate when it is done, whoever's it is: the wheels by place and size, and a loop by its middle. */
export function finished(level: Level, answer: readonly Piece[]): Thing[] {
  const at = (hole: number) => level.holes[hole];
  return [
    ...[...fixed(level), ...wheelsOf(answer)].map(({ hole, size }) => ({
      x: at(hole)[0],
      y: at(hole)[1],
      is: `wheel ${size}`,
    })),
    ...chainsOf(answer).map(({ from, to }) => ({
      x: (at(from)[0] + at(to)[0]) / 2,
      y: (at(from)[1] + at(to)[1]) / 2,
      is: level.crossed ? 'belt' : 'chain',
    })),
  ];
}

/** The eight ways a train can be laid down: four turns, and the same mirrored. */
const ways = [1, -1].flatMap((m) =>
  [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].map(([c, s]) => ({ x, y, is }: Thing): Thing => ({ x: m * (c * x - s * y), y: s * x + c * y, is })),
);

/** How many of these lie on one of the others, with the one moved by so much, and no thing taken twice. */
function shared(one: readonly Thing[], other: readonly Thing[], dx: number, dy: number): number {
  let taken = 0,
    n = 0;
  for (const { x, y, is } of one)
    for (let i = 0; i < other.length; i++) {
      const t = other[i];
      if (taken & (1 << i) || t.is !== is || Math.hypot(t.x - x - dx, t.y - y - dy) >= NEAR) continue;
      taken |= 1 << i;
      n++;
      break;
    }
  return n;
}

/**
 * The most of two trains that is the same, of all there is on the two of them, with the one laid wherever it fits the
 * other best: as they lie, or, `turned`, by any way that it could be turned or mirrored.
 */
export function alike(one: readonly Thing[], other: readonly Thing[], turned = false): number {
  let most = 0;
  for (const way of turned ? ways : ways.slice(0, 1)) {
    const laid = one.map(way);
    // what is the same has a first of the one in it, so no more need be laid by than would leave too few to do better
    for (let i = 0; i + most < laid.length; i++)
      for (const b of other)
        if (laid[i].is === b.is) most = Math.max(most, shared(laid, other, b.x - laid[i].x, b.y - laid[i].y));
  }
  return most / (one.length + other.length - most);
}
