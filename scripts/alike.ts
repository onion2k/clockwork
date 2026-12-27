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

/**
 * How many of these lie on one of the others, with the one moved by so much, and no thing taken twice. It is given up, and
 * what was found so far is told, as soon as too few are left for it to come to more than `beat`.
 */
function shared(one: readonly Thing[], other: readonly Thing[], dx: number, dy: number, beat: number): number {
  let taken = 0,
    n = 0;
  for (let j = 0; j < one.length && n + one.length - j > beat; j++) {
    const { x, y, is } = one[j];
    for (let i = 0; i < other.length; i++) {
      const t = other[i];
      if (taken & (1 << i) || t.is !== is || (t.x - x - dx) ** 2 + (t.y - y - dy) ** 2 >= NEAR ** 2) continue;
      taken |= 1 << i;
      n++;
      break;
    }
  }
  return n;
}

/**
 * What is worked out once for a train, however often it is compared: how many it has of each sort of thing, and the train
 * laid every way. The choosing of a set compares the same few thousand with each other and with all that were played.
 */
const sorted = new WeakMap<readonly Thing[], ReadonlyMap<string, number>>(),
  turnedEveryWay = new WeakMap<readonly Thing[], readonly (readonly Thing[])[]>();

function sorts(train: readonly Thing[]): ReadonlyMap<string, number> {
  let of = sorted.get(train);
  if (!of) {
    const counts = new Map<string, number>();
    for (const { is } of train) counts.set(is, (counts.get(is) ?? 0) + 1);
    sorted.set(train, (of = counts));
  }
  return of;
}

function every(train: readonly Thing[]): readonly (readonly Thing[])[] {
  let of = turnedEveryWay.get(train);
  if (!of) turnedEveryWay.set(train, (of = ways.map((way) => train.map(way))));
  return of;
}

/**
 * The most of two trains that is the same, of all there is on the two of them, with the one laid wherever it fits the
 * other best: as they lie, or, `turned`, by any way that it could be turned or mirrored.
 *
 * Where it is only asked whether they are more alike than `above`, what is not is told as nothing. No more can lie on each
 * other than they have of the same sorts, so most pairs are answered by counting, and the rest are searched only for more
 * than it would take.
 */
export function alike(one: readonly Thing[], other: readonly Thing[], turned = false, above = 0): number {
  const things = one.length + other.length;
  // the fewest things that, lying on each other, are more of the two than was asked about
  let need = 1;
  while (need <= one.length && need / (things - need) <= above) need++;
  let common = 0;
  const others = sorts(other);
  for (const [is, n] of sorts(one)) common += Math.min(n, others.get(is) ?? 0);
  if (common < need) return 0;
  let most = need - 1;
  const laidOut = every(one);
  for (let w = 0; w < (turned ? laidOut.length : 1) && most < common; w++) {
    const laid = laidOut[w];
    // what is the same has a first of the one in it, so no more need be laid by than would leave too few to do better
    for (let i = 0; i + most < laid.length; i++)
      for (const b of other)
        if (laid[i].is === b.is) most = Math.max(most, shared(laid, other, b.x - laid[i].x, b.y - laid[i].y, most));
  }
  return most < need ? 0 : most / (things - most);
}
