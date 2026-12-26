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

/** A wheel that is rusted on: there from the start, and there for good. */
export interface Rusted {
  readonly hole: number;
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

/** A step of the gearing from one axle to the next: a chain, which runs under the plate, or teeth, which meet on top of it. */
export interface Step {
  readonly by: 'chain' | 'teeth';
  /** How many teeth there are on the wheel it comes from, and on the one it goes to. */
  readonly from: number;
  readonly to: number;
  /** Where the axle it goes to stands, as the level's holes are. */
  readonly at: Point;
}

/** What every rig has: how large its wheels and its chains are drawn against the game's own, tooth for tooth. */
interface Scaled {
  readonly scale: number;
}

/**
 * A belt of cakes that the spring runs, and over it a star of hands on an axle that the level's last wheel turns, each
 * hand with a cherry. A cherry stays on a cake where the two go along together.
 */
export interface CakesPlan extends Scaled {
  readonly kind: 'cakes';
  readonly hands: number;
  /** How many links there are from one cake to the next, and so from one hand's end to the next round the star. */
  readonly apart: number;
  /** The teeth on the belt's own wheels, and how many links there are from the axle it is driven by to the other: to the right, or to the left where it is less than none. */
  readonly sprocket: number;
  readonly long: number;
  /** From the spring to the belt's axle, and from the last wheel to the star's. */
  readonly belt: readonly Step[];
  readonly star: readonly Step[];
}

/** Two trains on toothed rings that cross: the spring turns the red one's, and the level's last wheel the blue one's. */
export interface TrainsPlan extends Scaled {
  readonly kind: 'trains';
  /** From the spring to the red ring, and from the last wheel to the blue: the last wheel of each is the ring. */
  readonly red: readonly Step[];
  readonly blue: readonly Step[];
}

export const STAGES = ['smiths', 'cuckoo', 'frog', 'seals'] as const;
export type StageKind = (typeof STAGES)[number];

/**
 * Two players on a stage, each worked by a cam on an axle of its own that a chain comes to from under the plate: the
 * first the spring's, and the second the last wheel's. They keep time where a beat of the one is a beat of the other,
 * whichever way round the second goes.
 */
export interface StagePlan extends Scaled {
  readonly kind: StageKind;
  /** The middle of it, as the level's holes are; and whether it is made the other way about, with the spring's player on the right. */
  readonly at: Point;
  readonly flip: boolean;
  /** The teeth on the two wheels of each chain, and how many beats there are to a turn of each axle. */
  readonly spring: readonly [number, number];
  readonly last: readonly [number, number];
  readonly beats: readonly [number, number];
}

/** What a level is solved to bring into step: see `rig.ts`. The spring runs half of it, and its last wheel the other half. */
export type RigPlan = CakesPlan | TrainsPlan | StagePlan;

export const isStage = (plan: RigPlan): plan is StagePlan => 'beats' in plan;

/** Where the axles of a stage's two rods are, under it, from its middle and in wheel sizes at a scale of one. */
export const AXLES: Readonly<Record<StageKind, readonly [Point, Point]>> = {
  smiths: [
    [-0.85, -1.1],
    [0.85, -1.1],
  ],
  cuckoo: [
    [1.1, -1.1],
    [-0.5, -1.1],
  ],
  frog: [
    [-1.4, -1.1],
    [0.2, -1.1],
  ],
  seals: [
    [-1.2, -1.1],
    [1.2, -1.1],
  ],
};

/** The steps from the spring to one half of a rig, and those from the last wheel to the other. */
export function halves(plan: RigPlan): readonly [readonly Step[], readonly Step[]] {
  if (plan.kind === 'cakes') return [plan.belt, plan.star];
  if (plan.kind === 'trains') return [plan.red, plan.blue];
  const { at, flip, scale } = plan,
    step = ([from, to]: readonly [number, number], [x, y]: Point): Step[] => [
      { by: 'chain', from, to, at: [at[0] + (flip ? -x : x) * scale, at[1] + y * scale] },
    ],
    [a, b] = AXLES[plan.kind];
  return [step(plan.spring, a), step(plan.last, b)];
}

/** How far each axle of a stage goes for a turn of what its chain comes from. */
export const stageTurns = ({ spring, last }: StagePlan): readonly [number, number] => [
  spring[0] / spring[1],
  last[0] / last[1],
];

/** How far out a ring's rails are, as a share of the ring. */
export const TRACK = 0.76;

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
  /** Whether that one is a belt, which crosses over itself between its wheels and turns them opposite ways. */
  readonly crossed: boolean;
  /** The wheels that are rusted on: the level's own, as a dial's is, with no dial to them. None comes off. */
  readonly rusted: readonly Rusted[];
  /** What a new player needs told of it, said while its plate is bare; empty on most. */
  readonly tells: string;
  /** What its dials drive; null where it has a rig, and on a plate that is only for trying the rules on. */
  readonly toy: ToyKind | null;
  /** What its last wheel has to bring into step, in place of a dial that is seen; null where it has a dial and a toy. */
  readonly rig: RigPlan | null;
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

/** One written before there were belts says nothing of them, and any chain it has is one. */
function readCrossed(raw: unknown, chains: 0 | 1, refuse: Refuse): boolean {
  if (raw === undefined || raw === false) return false;
  if (raw !== true) refuse('whether its chain is a belt is neither true nor false');
  if (!chains) refuse('it has a belt that crosses, and no chain to be one');
  return true;
}

function readRusted(raw: unknown, holes: number, dials: readonly Dial[], refuse: Refuse): Rusted[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) refuse('its rusted wheels are not a list');
  const taken = new Set<number>();
  return list(raw).map((wheel): Rusted => {
    const { hole, tier, size } = fields(wheel);
    if (!whole(hole) || hole < 0 || hole >= holes) refuse('a rusted wheel is on a hole that is not there');
    if (hole === 0) refuse('a rusted wheel is on the spring');
    if (dials.some((d) => d.hole === hole)) refuse('a rusted wheel is on a dial');
    if (taken.has(hole)) refuse(`two rusted wheels are on hole ${hole}`);
    taken.add(hole);
    if (tier !== 0 && tier !== 1) refuse(`the rusted wheel on hole ${hole} is on no tier`);
    if (!isSize(size)) refuse(`the rusted wheel on hole ${hole} is not 1 to 4`);
    return { hole, tier, size };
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

/** How far an axle at the end of these steps goes for each turn of the one they start from. */
export function turnsOf(run: readonly Step[]): Fraction {
  let n = 1,
    d = 1;
  for (const { by, from, to } of run) {
    n *= by === 'teeth' ? -from : from;
    d *= to;
  }
  return fraction(n, d);
}

/** How far it is between two wheels that mesh, in wheel sizes, by the teeth on each. */
export const reachOf = (teeth: number, scale: number) => (teeth / 16) * scale;

/**
 * The speed of the last wheel at which a rig is in step, against the spring's. In both of them the two halves turn
 * opposite ways: a hand's end is under the star's axle and a cake is over the belt's, and two trains that go round
 * opposite ways come to the two crossings alike. A stage's second player will have either, and `way` says which.
 */
export function rigWants(plan: RigPlan, way = 1): Fraction {
  if (isStage(plan)) {
    const { spring, last, beats } = plan;
    return fraction(way * spring[0] * last[1] * beats[0], spring[1] * last[0] * beats[1]);
  }
  const [spring, last, share] =
    plan.kind === 'trains'
      ? [plan.red, plan.blue, fraction(1, 1)]
      : [plan.belt, plan.star, fraction(plan.sprocket, plan.hands * plan.apart)];
  const a = turnsOf(spring),
    b = turnsOf(last);
  return fraction(-a.n * share.n * b.d, a.d * share.d * b.n);
}

/** How far out two wheels that mesh may be and still be seen to, in wheel sizes. */
const MEET = 0.02;

/** The steps from one axle to another: a chain to begin with, since both of a level's axles come down under its plate. */
function readRun(raw: unknown, what: string, scale: number, refuse: Refuse): Step[] {
  const run = list(raw).map((step): Step => {
    const { by, from, to, at } = fields(step),
      [x, y] = list(at);
    if (by !== 'chain' && by !== 'teeth') refuse(`its rig has the ${what} driven by neither a chain nor teeth`);
    if (!whole(from) || !whole(to) || from < 6 || to < 6)
      refuse(`its rig has a wheel for the ${what} with fewer than 6 teeth, or not a whole number`);
    if (!Number.isFinite(x) || !Number.isFinite(y)) refuse(`its rig has an axle for the ${what} that is nowhere`);
    return { by, from, to, at: [x as number, y as number] };
  });
  if (run.at(0)?.by !== 'chain') refuse(`its rig has the ${what} not driven by a chain from under the plate`);
  run.forEach(({ by, from, to, at }, i) => {
    if (by !== 'teeth') return;
    const [x, y] = run[i - 1].at,
      out = Math.hypot(at[0] - x, at[1] - y) - reachOf(from + to, scale);
    if (Math.abs(out) > MEET) refuse(`its rig has two wheels for the ${what} that are ${out.toFixed(3)} from meshing`);
  });
  return run;
}

function readStage(kind: StageKind, scale: number, raw: Record<string, unknown>, refuse: Refuse): StagePlan {
  const [x, y] = list(raw.at);
  if (list(raw.at).length !== 2 || !Number.isFinite(x) || !Number.isFinite(y))
    refuse('its rig is a stage that is nowhere');
  const { flip = false } = raw;
  if (typeof flip !== 'boolean') refuse('its rig is a stage with a flip that is neither true nor false');
  const two = (of: unknown, least: number, what: string): readonly [number, number] => {
    const [a, b] = list(of);
    if (list(of).length !== 2 || !whole(a) || !whole(b) || a < least || b < least) refuse(what);
    return [a, b];
  };
  const teeth = 'its rig is a stage with a wheel of fewer than 6 teeth, or not a whole number';
  const beats = two(raw.beats, 1, 'its rig is a stage with no beats to a turn of an axle, or not a whole number');
  if (kind === 'frog' && beats[0] !== 1) refuse('its rig has a rope that goes round other than once to a beat');
  return {
    kind,
    scale,
    at: [x as number, y as number],
    flip,
    spring: two(raw.spring, 6, teeth),
    last: two(raw.last, 6, teeth),
    beats,
  };
}

function readRig(raw: unknown, dials: readonly Dial[], refuse: Refuse): RigPlan | null {
  if (raw === undefined || raw === null) return null;
  const { kind, scale, hands, apart, sprocket, long, belt, star, red, blue } = fields(raw);
  if (typeof scale !== 'number' || !(scale > 0)) refuse('its rig is of no size');
  let plan: RigPlan;
  if (kind === 'cakes') {
    if (!whole(hands) || hands < 3 || !whole(apart) || apart < 1)
      refuse('its rig has too few hands, or cakes no way apart');
    if (!whole(sprocket) || sprocket < 6 || !whole(long) || long === 0) refuse('its rig has no belt');
    plan = {
      kind,
      scale,
      hands,
      apart,
      sprocket,
      long,
      belt: readRun(belt, 'belt', scale, refuse),
      star: readRun(star, 'star', scale, refuse),
    };
  } else if (kind === 'trains') {
    plan = {
      kind,
      scale,
      red: readRun(red, 'red ring', scale, refuse),
      blue: readRun(blue, 'blue ring', scale, refuse),
    };
    const [a, b] = [plan.red.at(-1)!, plan.blue.at(-1)!];
    if (a.to !== b.to) refuse('its rig has two rings that are not one size');
    // nearer than this the two are one, and further off a train is in both of the crossings at once
    const across = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) / (2 * TRACK * reachOf(a.to, scale));
    if (!(across > 0.5 && across < 0.75))
      refuse(`its rig has two rings whose rails cross ${across.toFixed(2)} of the way out`);
  } else {
    const stage = STAGES.find((k) => k === kind) ?? refuse('its rig is nothing there is');
    plan = readStage(stage, scale, fields(raw), refuse);
  }
  if (dials.length !== 1) refuse('its rig is for one wheel to bring right, and there are more');
  const { want } = dials[0],
    is = rigWants(plan, Math.sign(want.n));
  if (!sameFraction(is, want)) refuse(`its rig wants ${is.n}/${is.d} of it, and the level ${want.n}/${want.d}`);
  return plan;
}

/** A level from data that has not been looked at yet; throws, naming the level, where it will not do. */
export function readLevel(raw: unknown): Level {
  const { id, name, holes: rawHoles, dials, rusted, middle, tray, chains, crossed, tells = '', toy, rig } = fields(raw);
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
  const links = readChains(chains, refuse),
    rust = readRusted(rusted, holes.length, read, refuse);
  for (const { hole, size } of rust)
    if (!inRoom(centre, holes[hole], size)) refuse(`the rusted wheel on hole ${hole} is outside the plate's room`);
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
    crossed: readCrossed(crossed, links, refuse),
    rusted: rust,
    tells,
    toy: readToy(toy, refuse),
    rig: readRig(rig, read, refuse),
  };
}
