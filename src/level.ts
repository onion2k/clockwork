/**
 * What a level is, and the reader that turns written data into one. A bad
 * level is turned away here, by name, so that nothing further in has to
 * wonder whether a hole is there or a speed is a fraction.
 */

/** The size of a wheel, which is its radius; a wheel of size n has 16n teeth. */
export type Size = 1 | 2 | 3 | 4;
export const SIZES: readonly Size[] = [1, 2, 3, 4];
export type Point = readonly [x: number, y: number];

/** Always in lowest terms, d > 0. */
export interface Fraction {
  readonly n: number;
  readonly d: number;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Speeds are held as these and never as floats, so that two routes to an axle agree exactly or not at all. */
export function fraction(n: number, d: number): Fraction {
  const g = gcd(n, d) * Math.sign(d);
  // adding 0 turns a -0 into 0, which would otherwise be a different figure to a test and to a saved file
  return { n: n / g + 0, d: d / g };
}

/** Lowest terms make each speed one pair of figures, so the figures are all there is to compare. */
export function sameFraction(a: Fraction, b: Fraction): boolean {
  return a.n === b.n && a.d === b.d;
}

/** 0 is the lower. */
export type Tier = 0 | 1;

/** A dial, and the wheel that is under it from the start, which is the level's and not the player's. */
export interface Dial {
  readonly hole: number;
  readonly want: Fraction;
  readonly tier: Tier;
  readonly size: Size;
}

export type Tray =
  | { readonly kind: 'parts'; readonly sizes: readonly Size[] }
  | { readonly kind: 'budget'; readonly par: number; readonly cap: number };

/** What a level sets working when it is solved: see `toy.ts`. */
export const TOYS = [
  'bell',
  'carousel',
  'fan',
  'train',
  'fish',
  'planets',
  'butterfly',
  'pump',
  'music box',
  'lighthouse',
  'ship',
  'owl',
] as const;
export type ToyKind = (typeof TOYS)[number];

export interface Level {
  /** Never changes: the save is kept by it. */
  readonly id: string;
  readonly name: string;
  /** Hole 0 is the spring. */
  readonly holes: readonly Point[];
  readonly dials: readonly Dial[];
  /** Where the plate's room is centred. */
  readonly middle: Point;
  readonly tray: Tray;
  /** How many chains the tray has, beside its wheels. */
  readonly chains: 0 | 1;
  /** What a new player needs told of it, said while its plate is bare; empty on most. */
  readonly tells: string;
  /** What its dials drive; null on a plate that is only for trying the rules on. */
  readonly toy: ToyKind | null;
}

// The room is here rather than with the other rules in train.ts, which hands it on, because the reader needs it and
// train.ts already reads from this file: the other way about, each would import the other.
export const ROOM_W = 8.2;
export const ROOM_H = 10.6;

/** Whether a wheel of this size at this hole stays inside the room. A wheel may reach right to the edge. */
export function inRoom(middle: Point, hole: Point, size: Size): boolean {
  // the slack is for binary fractions, which can put a wheel that reaches the edge a hair past it
  const slack = 1e-9;
  return (
    Math.abs(hole[0] - middle[0]) + size <= ROOM_W / 2 + slack &&
    Math.abs(hole[1] - middle[1]) + size <= ROOM_H / 2 + slack
  );
}

/** Says what is wrong with the level that is being read. */
type Refuse = (why: string) => never;

/** The fields of something that may be anything at all; what is not an object has none. */
const fields = (raw: unknown): Record<string, unknown> =>
  typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};

const list = (raw: unknown): readonly unknown[] => (Array.isArray(raw) ? (raw as unknown[]) : []);

const whole = (raw: unknown): raw is number => Number.isInteger(raw);

const isSize = (raw: unknown): raw is Size => whole(raw) && raw >= 1 && raw <= 4;

function readHoles(raw: unknown, refuse: Refuse): Point[] {
  if (list(raw).length === 0) refuse('it has no holes');
  const holes = list(raw).map((hole, i): Point => {
    const [x, y] = list(hole);
    if (list(hole).length !== 2 || !whole(x) || !whole(y)) refuse(`hole ${i} is not two whole numbers`);
    return [x, y];
  });
  holes.forEach(([x, y], i) => {
    for (let j = 0; j < i; j++) {
      const [ox, oy] = holes[j];
      if ((x - ox) ** 2 + (y - oy) ** 2 < 4) refuse(`holes ${j} and ${i} are less than 2 apart`);
    }
  });
  return holes;
}

function readDials(raw: unknown, holes: number, refuse: Refuse): Dial[] {
  if (list(raw).length === 0) refuse('it has no dials');
  const taken = new Set<number>();
  return list(raw).map((dial): Dial => {
    const { hole, want, tier, size } = fields(dial);
    if (hole === 0) refuse('a dial is on the spring');
    if (!whole(hole) || hole < 0 || hole >= holes) refuse('a dial is on a hole that is not there');
    if (taken.has(hole)) refuse(`two dials are on hole ${hole}`);
    taken.add(hole);
    const { n, d } = fields(want);
    if (!whole(n) || !whole(d) || n === 0 || d === 0)
      refuse(`the wanted speed on hole ${hole} is not a fraction of whole numbers other than 0`);
    if (tier !== 0 && tier !== 1) refuse(`the dial on hole ${hole} has a wheel on no tier`);
    if (!isSize(size)) refuse(`the dial on hole ${hole} has a wheel that is not 1 to 4`);
    return { hole, want: fraction(n, d), tier, size };
  });
}

/** A tray may have no wheels in it where it has a chain. */
function readTray(raw: unknown, chains: 0 | 1, refuse: Refuse): Tray {
  const { kind, sizes, par, cap } = fields(raw);
  if (kind === 'parts') {
    if (list(sizes).length === 0 && !chains) refuse('its tray is empty');
    return {
      kind,
      sizes: list(sizes).map((size) => (isSize(size) ? size : refuse('a size in its tray is not 1 to 4'))),
    };
  }
  if (kind !== 'budget') refuse('its tray is neither parts nor a budget');
  if (!whole(par) || par <= 0) refuse('par is not a whole number above 0');
  if (!whole(cap) || cap <= 0) refuse('cap is not a whole number above 0');
  if (cap < par) refuse('the cap is under par');
  return { kind, par, cap };
}

/** A level written before there were chains says nothing of them, and has none. */
function readChains(raw: unknown, refuse: Refuse): 0 | 1 {
  if (raw === undefined) return 0;
  if (raw !== 0 && raw !== 1) refuse('it has chains other than 0 or 1');
  return raw;
}

/** A plate may set nothing working: the levels gate is what refuses a level that does not. */
function readToy(raw: unknown, refuse: Refuse): ToyKind | null {
  if (raw === undefined || raw === null) return null;
  return TOYS.find((kind) => kind === raw) ?? refuse('what it sets working is nothing there is');
}

/** A level from data that has not been looked at yet; throws, naming the level, where it will not do. */
export function readLevel(raw: unknown): Level {
  const { id, name, holes: rawHoles, dials, middle, tray, chains, tells = '', toy } = fields(raw);
  if (typeof id !== 'string' || id === '') throw new Error('a level with no id: it has no id');
  const refuse: Refuse = (why) => {
    throw new Error(`level ${id}: ${why}`);
  };
  if (typeof name !== 'string' || name === '') refuse('it has no name');
  if (typeof tells !== 'string') refuse('what it tells is not words');
  const holes = readHoles(rawHoles, refuse);
  const [mx, my] = list(middle);
  if (list(middle).length !== 2 || !Number.isFinite(mx) || !Number.isFinite(my)) refuse('its middle is not a point');
  const centre: Point = [mx as number, my as number];
  holes.forEach((hole, i) => {
    if (!inRoom(centre, hole, 1)) refuse(`hole ${i} is outside the plate's room`);
  });
  const read = readDials(dials, holes.length, refuse);
  const links = readChains(chains, refuse);
  for (const { hole, size } of read)
    if (!inRoom(centre, holes[hole], size)) refuse(`the wheel of the dial on hole ${hole} is outside the plate's room`);
  return {
    id,
    name,
    holes,
    dials: read,
    middle: centre,
    tray: readTray(tray, links, refuse),
    chains: links,
    tells,
    toy: readToy(toy, refuse),
  };
}
