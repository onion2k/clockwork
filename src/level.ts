/**
 * What a level is, and the reader that turns written data into one. A bad
 * level is turned away here, by name, so that nothing further in has to
 * wonder whether a hole is there or a speed is a fraction.
 */
import { EASEL, PLATE, UNIT } from './view';
import { RAISED } from './well';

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
  /**
   * How many jumps it is to make to a turn of the spring, which only a stepper gives. Left off where it is to go steadily,
   * so that a dial with none is read as it always was, and its level is no new one for it.
   */
  readonly beat?: Fraction;
  /**
   * How it is to go with the spring's wheel on the upper tier, on a level where that changes over; `want` is then how it is to
   * go with it down. Left off on every other, as `beat` is.
   */
  readonly back?: Fraction;
}

/** A wheel that is rusted on: there from the start, and there for good. */
export interface Rusted {
  readonly hole: number;
  readonly tier: Tier;
  readonly size: Size;
}

export type Tray =
  /**
   * `lost` is a wheel that the obvious way would need and that the tray has not got: it is shown as an empty place, and is
   * none of `sizes`, so that nothing that asks what there is to place has to know of it.
   */
  | { readonly kind: 'parts'; readonly sizes: readonly Size[]; readonly lost?: Size }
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

/** Where a rig is: on its own easel, whose middle is then its place, or let into the plate. */
interface Drawn {
  /** The middle of it, as the level's holes are. */
  readonly at: Point;
  readonly easel: boolean;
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

export const STAGES = [
  'smiths',
  'cuckoo',
  'frog',
  'seals',
  'bears',
  'serpent',
  'boat',
  'mouse',
  'sweets',
  'horse',
] as const;
export type StageKind = (typeof STAGES)[number];
/** Those that are worked by shafts that turn, and not by rods that are lifted: what is on a shaft goes round with it, so a turn of one is a beat. */
export const TURNED: readonly StageKind[] = ['serpent', 'boat', 'mouse', 'sweets', 'horse'];

/**
 * Two players on a stage, each worked by a cam on an axle of its own that a chain comes to from under the plate: the
 * first the spring's, and the second the last wheel's. They keep time where a beat of the one is a beat of the other,
 * whichever way round the second goes.
 */
export interface StagePlan extends Boxed {
  readonly kind: StageKind;
}

/**
 * A stamp that the spring lifts and lets down over a belt that the last wheel takes along, with a biscuit under it for each
 * stroke. It is right only where the belt stands while the stamp is on it, so its level has a stepper, and a beat of its last
 * wheel is a jump of the belt from one biscuit to the next (`plans/stamp.md`).
 */
export const HALTS = [
  'stamp',
  'show',
  'hen',
  'milk',
  'sew',
  'bread',
  'wheel',
  'station',
  'hoist',
  'ducks',
  'heron',
  'theatre',
] as const;
export type HaltKind = (typeof HALTS)[number];
/** What is on the film of a picture show: see `films.ts`. */
export const FILMS = ['train', 'balloon', 'pie'] as const;
export type FilmKind = (typeof FILMS)[number];
/** What the puppets put on in a theatre: see `machines/plays.ts`. */
export const PLAYS = ['sausages', 'dragon', 'ghost'] as const;
export type PlayKind = (typeof PLAYS)[number];
/** What the spring's half does its work on a stroke at a time, and the last wheel's has to stand still for: see `halts.ts`. */
export interface HaltPlan extends Boxed {
  readonly kind: HaltKind;
  /** What a picture show shows, and no other has. */
  readonly film?: FilmKind;
  /** What is on at a theatre, and no other has. */
  readonly play?: PlayKind;
}
/** How many things go by to a turn of the axle that takes them, and so how large what is on it is. */
export const ROUND: Readonly<Record<HaltKind, number>> = {
  stamp: 2,
  show: 4,
  hen: 4,
  milk: 4,
  sew: 4,
  bread: 4,
  wheel: 4,
  station: 2,
  hoist: 2,
  ducks: 4,
  heron: 4,
  theatre: 2,
};

/** What is in a box let into the plate, or into an easel, and is worked by two axles under the floor of it. */
export interface Boxed extends Scaled {
  /** Where it is, as the level's holes are: the middle of its own easel, where it says that it is on one. */
  readonly at: Point;
  readonly easel?: true;
  /** Whether it is made the other way about, with the spring's player on the right. */
  readonly flip: boolean;
  /** The teeth on the two wheels of each chain, and how many beats there are to a turn of each axle. */
  readonly spring: readonly [number, number];
  readonly last: readonly [number, number];
  readonly beats: readonly [number, number];
}

/** Who runs out and home, a dog, a mole or a bear. What each is out for is its own (`machines/`), and all the rest of it is the same. */
export const RUNNERS = ['dog', 'mole', 'bear'] as const;
export type Runner = (typeof RUNNERS)[number];
/**
 * A dog on a band that the last wheel takes along, out for a stick and home with it. At each end he pushes a red gate over,
 * which is joined under the plate to the spring's own wheel, and that changes tier (`Dial.back`). So the spring runs no
 * half of it, and there is one chain. Where he is on his way is the game's, since it is he who moves the wheel: `shuttle.ts`.
 */
export interface FetchPlan extends Scaled {
  readonly kind: 'fetch';
  readonly who: Runner;
  /** Its place at the foot of the plate, which is the same on every one, as the level's holes are. */
  readonly at: Point;
  /** Whether home is on the right, as it is where the last wheel has to turn against the spring to send him out. */
  readonly flip: boolean;
  /** The teeth on the two wheels of its chain. */
  readonly last: readonly [number, number];
  /** How far over from its middle, in wheel sizes and to the right on the plate, the axle is that the chain comes to, and the end of the rod to the gate. */
  readonly along: number;
  readonly rod: number;
}
/** How large the wheel is that takes the band along, how far he goes on that, and how far its axle is under what he stands on: by the rig's own measure. */
export const FETCH = { teeth: 12, wheel: 14.4 / Math.PI, run: 30, down: 1.95 + 14.4 / Math.PI } as const;
/** How many turns of the last wheel take him from one end to the other. */
export const fetchTurns = ({ last: [from, to] }: FetchPlan): number =>
  ((FETCH.run / FETCH.wheel) * to) / (from * 2 * Math.PI);

/** Where two rows have to take turns, for it holds one: goats at a bridge, waiters at a swing door, robins at a nest, and penguins at a hole in the ice. */
export const TURNERS = ['bridge', 'door', 'nest', 'icehole'] as const;
export type TurnerKind = (typeof TURNERS)[number];
/**
 * Two rows at a place that holds one, on an easel. Each of a level's two last wheels takes a row over by the teeth of
 * a bar under them, the one to the right and the other to the left, so the spring runs no half of it and there are two chains.
 */
export interface BridgePlan extends Scaled {
  readonly kind: TurnerKind;
  readonly easel: true;
  readonly at: Point;
  /** The teeth on the two wheels of each chain, the first last wheel's and then the other's. */
  readonly last: readonly [readonly [number, number], readonly [number, number]];
  /** Which way each takes its row, 1 to the right; and whether its wheel is over the bar that it takes along, and not under it. */
  readonly ways: readonly [1 | -1, 1 | -1];
  readonly over: readonly [boolean, boolean];
}
/** By the rig's own measure: how far it is from one goat to the next, which is three quarters of a turn of the wheel that takes the bar along; how large that is; and how far to either side it stands. */
export const HERD = { apart: 36, turn: { n: 3, d: 4 }, wheel: 24 / Math.PI, aside: 14 } as const;
/** How high the middle of the teeth is on each of the two bars, and how high the wheel. Where both have it under them, one bar is a little lower than the other. */
export function barsOf({
  ways,
  over,
}: Pick<BridgePlan, 'ways' | 'over'>): { readonly bar: number; readonly wheel: number }[] {
  return over.map((up, i) => {
    const bar = up ? -21 : !over[1 - i] && ways[i] < 0 ? -8.9 : -6.4;
    return { bar, wheel: bar + (up ? HERD.wheel : -HERD.wheel) };
  });
}

/**
 * A machine with three who have to keep time: the spring's, and one to each of a level's two last wheels, the blue and the
 * yellow. Each of the two is right or wrong by itself, and is seen to be (`plans/pair.md`). It stands on an easel, always.
 */
export const TRIOS = ['band', 'fry', 'swings'] as const;
export type TrioKind = (typeof TRIOS)[number];
/** What each of them can have on. No two levels have the same. */
export const BILLS = {
  band: ['march', 'serenade'],
  fry: ['pancakes', 'burgers'],
  swings: ['circus', 'orchard'],
} as const satisfies Readonly<Record<TrioKind, readonly string[]>>;
export type BillOf<K extends TrioKind> = (typeof BILLS)[K][number];
export type Bill = BillOf<TrioKind>;
/** One of the three: the teeth on the two wheels of the chain that comes to it, and how many beats there are to a turn of its axle. */
export interface Worked {
  readonly chain: readonly [number, number];
  readonly beats: number;
}
export interface TrioPlan extends Scaled {
  readonly kind: TrioKind;
  readonly bill: Bill;
  /** The middle of its own easel, as the level's holes are. */
  readonly at: Point;
  readonly easel: true;
  /** The spring's, the first last wheel's and the second's. */
  readonly parts: readonly [Worked, Worked, Worked];
}

export const CHALKS = ['white', 'rose', 'lemon', 'sky'] as const;
export type ChalkDye = (typeof CHALKS)[number];

/**
 * A stick of chalk in a crank: how far out it is from the crank's axle, and whether it is on the side across from the first.
 * Where what is drawn on is sand it is a rake, and `wide`; a stick of chalk is as wide as none.
 */
export interface Pen {
  readonly swing: number;
  readonly dye: ChalkDye;
  readonly across: boolean;
  readonly wide: number;
}

/** A stone in a bed of sand: where it stands there, and how far it reaches. */
export interface Stone {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}
/** What is drawn on, and with: a slate or a cloth and chalk, or a bed of sand and a rake. */
export const MADE = ['chalk', 'sand'] as const;
export const MIDDLES = ['lantern', 'tree', 'none'] as const;
/**
 * What says how a bed of sand is to be raked: the pattern pressed in it, and the arrows and words that any level has; the
 * arrows and words alone; or nothing but the stones, which a wrong rake runs over.
 */
export const GUIDES = ['pressed', 'arrows', 'stones'] as const;
export type Guide = (typeof GUIDES)[number];
/** How far what is in the middle of a bed reaches, where it is not said. */
export const MIDDLE_R = 3.1;
/** What stands in a bed of sand: stones where the right rake leaves room for them, and one thing in the middle of a round one, that reaches so far. */
export interface Garden {
  readonly stones: readonly Stone[];
  readonly middle: (typeof MIDDLES)[number];
  readonly reach: number;
  readonly guide: Guide;
}

/**
 * A crank that swings chalk round over what is drawn on. One of the level's last wheels turns it, by a chain under the
 * plate and then by another along the arm that holds it. Lengths are in the rig's own measure.
 */
export interface Crank {
  readonly chain: readonly [number, number];
  readonly arm: readonly [number, number];
  /** Which way from the middle the arm comes in, in degrees; and how far out from there the crank's axle is. */
  readonly toward: number;
  readonly out: number;
  readonly pens: readonly Pen[];
}

/**
 * The wheel that has hold of the teeth round a slate's rim: how many it has, and which way it is from the slate's middle,
 * in degrees. The spring's chain turns it, and the slate goes the other way round to the spring. Where `by` is given
 * there is another of the same size on that side of it, out of sight, which the chain turns, and the slate goes as the
 * spring does.
 */
export interface Hold {
  readonly teeth: number;
  readonly toward: number;
  readonly by: number | null;
}

/** A round slate that the spring turns by its rim, under one crank or two, each a last wheel's; and which way from the middle its sponge is. */
export interface SlatePlan extends Scaled, Drawn {
  readonly kind: 'slate';
  readonly spring: readonly [number, number];
  readonly rim: Hold;
  readonly sponge: number;
  readonly cranks: readonly Crank[];
  /** Whether it is chalked on, or is a bed of sand and is raked; and what stands in that, or null for a slate. */
  readonly made: (typeof MADE)[number];
  readonly garden: Garden | null;
}

/**
 * A long cloth to chalk on, that has no end and goes by under a crank: the spring turns a pinion in the teeth along its
 * foot. `out` is then how far along from the middle the crank is.
 */
export interface RollPlan extends Scaled, Drawn {
  readonly kind: 'roll';
  readonly spring: readonly [number, number];
  /** How much of the cloth is seen, across and up; how far along the pinion is, and the teeth on it. */
  readonly wide: number;
  readonly tall: number;
  readonly along: number;
  readonly pinion: number;
  readonly cranks: readonly Crank[];
  readonly made: (typeof MADE)[number];
  readonly garden: Garden | null;
}
export type CrankedPlan = SlatePlan | RollPlan;

export const PICTURES = [
  'boat',
  'cat',
  'fish',
  'key',
  'snail',
  'bird',
  'duck',
  'whale',
  'rabbit',
  'elephant',
  'house',
  'umbrella',
  'teapot',
  'apple',
  'moon',
  'anchor',
  'tulip',
  'giraffe',
  'dog',
  'knight',
  'candle',
  'cactus',
  'penguin',
  'turtle',
] as const;
export type PictureKind = (typeof PICTURES)[number];

/**
 * A lever that a cam swings, and that pushes a rod by its far end. `from` is the side of the slate that it comes from: 1 is
 * the top, or the right, and -1 the foot, or the left. The arm that is on its rod is `long`, and its pin that far out past
 * the slate, or where it is less than none back under it. The arm with a roller on it, that lies on the cam, is `short`, and
 * `bent` so many degrees round from the first. The cam's axle is `off` from the roller, square to that arm, and to the other
 * side of it where that is less than none.
 */
export interface Lever {
  readonly from: 1 | -1;
  readonly long: number;
  readonly short: number;
  readonly bent: number;
  readonly off: number;
  /** The chain that turns its cam. */
  readonly chain: readonly [number, number];
}

/**
 * Two rods that cross over a slate, with a stick of chalk where they do. The spring's cam pushes the one that goes from side
 * to side, and the last wheel's the one that goes up and down, and only where the two cams go round together is what they draw
 * the picture that they were cut for.
 */
export interface DraughtsmanPlan extends Scaled, Drawn {
  readonly kind: 'draughtsman';
  readonly picture: PictureKind;
  readonly dye: ChalkDye;
  readonly across: Lever;
  readonly up: Lever;
}
export type DrawnPlan = CrankedPlan | DraughtsmanPlan;

/** What a level is solved to bring into step: see `rig.ts`. The spring runs half of it, and its last wheel the other half. */
export type RigPlan = CakesPlan | TrainsPlan | StagePlan | HaltPlan | FetchPlan | BridgePlan | TrioPlan | DrawnPlan;

/** What is in a box: a stage, or what has to stop. */
export const isBoxed = (plan: RigPlan): plan is StagePlan | HaltPlan => 'beats' in plan;
export const isHalt = (plan: RigPlan): plan is HaltPlan => HALTS.some((kind) => kind === plan.kind);
export const isStage = (plan: RigPlan): plan is StagePlan => isBoxed(plan) && !isHalt(plan);
/** What has a part for each of two last wheels. */
export const isTrio = (plan: RigPlan): plan is TrioPlan => 'parts' in plan;
/** What two rows take turns at. */
export const isTurner = (plan: RigPlan): plan is BridgePlan => TURNERS.some((kind) => kind === plan.kind);
/** What draws with a crank, and all that draws. */
export const isCranked = (plan: RigPlan): plan is CrankedPlan => 'cranks' in plan;
export const isDrawn = (plan: RigPlan): plan is DrawnPlan => isCranked(plan) || plan.kind === 'draughtsman';
/** Whether a level's rig is on an easel beside the plate, and nothing of it is let into the plate. */
export const onEasel = ({ rig }: Level): boolean => rig !== null && 'easel' in rig && !!rig.easel;
/** What guides a level's player to the right wheel: the pattern on all but a garden that is said to have none. */
export const guideOf = ({ rig }: Level): Guide =>
  (rig !== null && isCranked(rig) ? rig.garden?.guide : undefined) ?? 'pressed';

/** How far out the slate goes, and the hoop round it to the ends of its teeth, where a rig's scale is one; and how many of those there are. */
export const SLATE = { r: 26, hoop: 28.4, teeth: 72 } as const;
/** How far out the middle of a wheel's teeth is, where they are cut as fine as those of a slate's rim. */
export const fineR = (teeth: number): number => (SLATE.hoop * teeth) / (SLATE.teeth + 2);
/** How much of each end of a cloth is in its case, where it comes from and goes to. */
export const CASE = 4.6;
/** How far past what is seen of what is drawn on the axle stands that an arm's chain comes from. */
const PAST = 5;
/** How far it is from the middle of a pinion's teeth to its axle. */
export const pinionR = ({ pinion }: RollPlan): number => (pinion / 16) * 10;

const DEGREE = Math.PI / 180;
/** How far out from a wheel's own reach a chain that is round it goes. */
const CHAINED = 1.5;
/** Where a crank's own axle is, and where the one at the far end of its arm is, from the middle and in the rig's measure. */
export function armOf(plan: CrankedPlan, { toward, out }: Crank): readonly [axle: Point, post: Point] {
  const c = Math.cos(toward * DEGREE),
    s = Math.sin(toward * DEGREE);
  if (plan.kind === 'roll')
    return [
      [out, 0],
      [out, Math.sign(s) * (plan.tall / 2 + PAST)],
    ];
  return [
    [out * c, out * s],
    [(SLATE.hoop + PAST) * c, (SLATE.hoop + PAST) * s],
  ];
}

/** Where the wheel that has hold of a slate's rim is, and where the one is that the spring's chain turns, from the middle and in the rig's measure. */
export function holdOf({ rim: { teeth, toward, by } }: SlatePlan): readonly [held: Point, driven: Point] {
  const r = fineR(teeth),
    far = fineR(SLATE.teeth) + r,
    held: Point = [far * Math.cos(toward * DEGREE), far * Math.sin(toward * DEGREE)];
  if (by === null) return [held, held];
  return [held, [held[0] + 2 * r * Math.cos(by * DEGREE), held[1] + 2 * r * Math.sin(by * DEGREE)]];
}

/**
 * How far what is drawn on goes for a turn of the spring, as a share of a turn, and less than nought for a slate that goes
 * the other way round; and a crank, for a turn of its last wheel.
 */
export function bedTurns(plan: CrankedPlan): number {
  const [from, to] = plan.spring;
  if (plan.kind === 'roll') return from / to;
  return ((plan.rim.by === null ? -1 : 1) * from * plan.rim.teeth) / (to * SLATE.teeth);
}
export const crankTurns = ({ chain, arm }: Crank): number => (chain[0] * arm[0]) / (chain[1] * arm[1]);

/** How many times a crank goes round to once of the slate, with its last wheel at this speed, and less than none where the two go opposite ways: a drawing joins up where it is a whole number. */
export function loopsOf({ spring, rim }: SlatePlan, { chain, arm }: Crank, want: Fraction): Fraction {
  const way = rim.by === null ? -1 : 1;
  return fraction(
    way * want.n * chain[0] * arm[0] * spring[1] * SLATE.teeth,
    want.d * chain[1] * arm[1] * spring[0] * rim.teeth,
  );
}

/**
 * The slate that a picture is drawn on, across and up, where a rig's scale is one; how far to the right of the chalk and
 * under it the rods cross, or a line that goes straight would lie under one of them; how wide the frame round the slate is;
 * and how near to the slate's edge the end of a lever ever comes, and how far past that there is to be seen.
 */
export const BOARD = { w: 44, h: 42, out: 2.7, frame: 1.8, near: 1.2, end: 5.6 } as const;
/** The most that a rod is ever pushed, to either side. */
export const PUSHED = 19;

/** How far off the line of its rod the end of a lever goes as it swings, which it does towards its pin. */
const strays = (long: number) => Math.abs(long) - Math.sqrt(long * long - PUSHED * PUSHED);

/** Where a lever is, from the middle of the slate and in the rig's measure: with its rod pushed so far from the middle, up or to the right. */
export interface Levered {
  readonly pin: Point;
  /** Where its axle is that its cam goes round on. */
  readonly axle: Point;
  /** How far round it is, as the angle its long arm lies at; and where its two ends are. */
  readonly lies: (by: number) => number;
  readonly end: (by: number) => Point;
  readonly roller: (by: number) => Point;
}
/** The lever that goes with the spring's cam, which is 0, or the last wheel's, which is 1. */
export function leverOf({ across, up }: DraughtsmanPlan, which: 0 | 1): Levered {
  const { from, long, short, bent, off } = which ? up : across,
    // one whose pin is under the slate has its end come nearer to that as it swings, and never goes under it
    far = from * ((which ? BOARD.w : BOARD.h) / 2 + BOARD.near + long + (long < 0 ? strays(long) : 0)),
    pin: Point = which ? [far, -BOARD.out] : [BOARD.out, far],
    // which way it lies from its pin, and so which way it turns to push its rod up or to the right
    points = -from * Math.sign(long),
    rest = which ? (points > 0 ? 0 : Math.PI) : (points * Math.PI) / 2,
    way = which ? points : -points,
    round = bent * DEGREE,
    lies = (by: number) => rest + way * Math.asin(by / Math.abs(long)),
    at = (r: number, a: number): Point => [pin[0] + r * Math.cos(a), pin[1] + r * Math.sin(a)],
    roller = (by: number) => at(short, lies(by) + round),
    [x, y] = roller(0);
  return {
    pin,
    axle: [x - off * Math.sin(rest + round), y + off * Math.cos(rest + round)],
    lies,
    end: (by) => at(Math.abs(long), lies(by)),
    roller,
  };
}

/** Where the axles of a stage's two rods are, or of what has to stop, under it, from its middle and in wheel sizes at a scale of one. */
export const AXLES: Readonly<Record<StageKind | HaltKind, readonly [Point, Point]>> = {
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
  bears: [
    [-1.55, -1.1],
    [1.55, -1.1],
  ],
  serpent: [
    [-1.7, -1.1],
    [1.7, -1.1],
  ],
  boat: [
    [-0.79, -1.1],
    [1.31, -1.1],
  ],
  mouse: [
    [-1.235, -1.1],
    [1.145, -1.1],
  ],
  sweets: [
    [-1.5, -1.1],
    [0, -1.1],
  ],
  horse: [
    [-1.75, -1.1],
    [1.75, -1.1],
  ],
  stamp: [
    [-0.1, -1.1],
    [1.3, -1.1],
  ],
  show: [
    [-1.9, 0.78],
    [-0.5, -1.7],
  ],
  hen: [
    [-1.5, -1.7],
    [1.1, -1.7],
  ],
  milk: [
    [-1.5, -1.7],
    [1.1, -1.7],
  ],
  sew: [
    [-1.5, -1.7],
    [1.1, -1.7],
  ],
  bread: [
    [-1.5, -1.7],
    [1.1, -1.7],
  ],
  wheel: [
    [1.02, -1.94],
    [-0.66, -0.69],
  ],
  station: [
    [-0.4, -1.7],
    [1.3, -1.7],
  ],
  hoist: [
    [-1.34, -1.7],
    [1.2984, -1.7],
  ],
  ducks: [
    [1.34, -1.544],
    [-1.034, -1.544],
  ],
  heron: [
    [-1.54, -1.7],
    [1.1, -1.7],
  ],
  theatre: [
    [-1.22, -1.68],
    [1.24, -1.604],
  ],
};

/** The same of the three that keep time together: the spring's, the first last wheel's and the second's. */
export const TRIO_AXLES: Readonly<Record<TrioKind, readonly [Point, Point, Point]>> = {
  band: [
    [0, -1.62],
    [-1.58, -1.62],
    [1.58, -1.62],
  ],
  fry: [
    [0, -1.7],
    [-1.2, -1.7],
    [1.9, -1.7],
  ],
  swings: [
    [0, -1.7],
    [-1.76, -1.7],
    [1.76, -1.7],
  ],
};

/** The steps from the spring to its part of a rig, and those from the last wheel to the other; and from another last wheel, where there are two. */
export function halves(plan: RigPlan): readonly (readonly Step[])[] {
  if (plan.kind === 'cakes') return [plan.belt, plan.star];
  if (plan.kind === 'trains') return [plan.red, plan.blue];
  // the spring has no half of this one: it works the spring's wheel
  if (plan.kind === 'fetch') {
    const { at, along, last, scale } = plan;
    return [[], [{ by: 'chain', from: last[0], to: last[1], at: [at[0] + along, at[1] - (FETCH.down * scale) / 10] }]];
  }
  // nor of this, which has a last wheel to each
  if (isTurner(plan)) {
    const { at, scale, last, ways } = plan,
      bars = barsOf(plan);
    return [
      [],
      ...last.map(([from, to], i): Step[] => [
        {
          by: 'chain',
          from,
          to,
          at: [at[0] - (ways[i] * HERD.aside * scale) / 10, at[1] + (bars[i].wheel * scale) / 10],
        },
      ]),
    ];
  }
  if (plan.kind === 'draughtsman')
    return ([0, 1] as const).map((which): Step[] => {
      const { chain } = which ? plan.up : plan.across,
        [x, y] = leverOf(plan, which).axle;
      return [
        {
          by: 'chain',
          from: chain[0],
          to: chain[1],
          at: [plan.at[0] + (x * plan.scale) / 10, plan.at[1] + (y * plan.scale) / 10],
        },
      ];
    });
  if (isCranked(plan)) {
    const by = ([from, to]: readonly [number, number], [x, y]: Point): Step[] => [
      { by: 'chain', from, to, at: [plan.at[0] + (x * plan.scale) / 10, plan.at[1] + (y * plan.scale) / 10] },
    ];
    const first: Point = plan.kind === 'slate' ? holdOf(plan)[1] : [plan.along, -plan.tall / 2 - pinionR(plan)];
    return [by(plan.spring, first), ...plan.cranks.map((crank) => by(crank.chain, armOf(plan, crank)[1]))];
  }
  if (isTrio(plan))
    return plan.parts.map(({ chain: [from, to] }, i): Step[] => {
      const [x, y] = TRIO_AXLES[plan.kind][i];
      return [{ by: 'chain', from, to, at: [plan.at[0] + x * plan.scale, plan.at[1] + y * plan.scale] }];
    });
  const { at, flip, scale } = plan,
    step = ([from, to]: readonly [number, number], [x, y]: Point): Step[] => [
      { by: 'chain', from, to, at: [at[0] + (flip ? -x : x) * scale, at[1] + y * scale] },
    ],
    [a, b] = AXLES[plan.kind];
  return [step(plan.spring, a), step(plan.last, b)];
}

/** How far each axle under a box goes for a turn of what its chain comes from. */
export const stageTurns = ({ spring, last }: Boxed): readonly [number, number] => [
  spring[0] / spring[1],
  last[0] / last[1],
];

/** How far out a ring's rails are, as a share of the ring. */
export const TRACK = 0.76;

/** How many wheels that tick a level has to be put on. */
export type Steps = 0 | 1 | 2;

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
  /** How many steppers, the wheels that tick, the tray has beside those. */
  readonly steps: Steps;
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
  /**
   * Whether the spring is held until the player lets it go (`plans/waits.md`), so that the way a wheel will turn has to be
   * looked at and not tried. Only a level with one dial may: there is one wheel to watch.
   */
  readonly waits: boolean;
  /**
   * On a level whose spring's wheel changes over (`plans/shifting.md`), and on no other: this same level as it is with that
   * wheel on the other tier. The two have each other here, so that whatever asks how a plate goes can ask either by asking
   * a level, and is told nothing more.
   */
  readonly over?: Level;
  /** Set on the one of the two that has it on the upper tier, and left off every other. */
  readonly up?: true;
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

/**
 * A dial written before there were steppers says nothing of a beat, and goes steadily. Under once to a turn of the
 * spring is more waiting than there is to be asked.
 */
function readBeat(raw: unknown, hole: number, steps: Steps, refuse: Refuse): Fraction | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (!steps) refuse(`the dial on hole ${hole} has a beat, and the level no stepper`);
  const { n, d } = fields(raw);
  const beat = whole(n) && whole(d) && d !== 0 ? fraction(n, d) : null;
  if (!beat || beat.n < beat.d) refuse(`the beat on hole ${hole} is not a fraction of 1 or more`);
  return beat;
}

/**
 * A dial written before the spring's wheel changed over says nothing of the way back. Where it does, the whole plate turns on
 * that one wheel, so there is one of it and nothing that goes by jumps; and a way back that is the same way round would bring
 * nobody home.
 */
function readBack(
  raw: unknown,
  hole: number,
  want: Fraction,
  steps: Steps,
  dials: number,
  refuse: Refuse,
): Fraction | undefined {
  if (raw === undefined) return undefined;
  const { n, d } = fields(raw);
  if (!whole(n) || !whole(d) || n === 0 || d === 0)
    refuse(`the speed back on hole ${hole} is not a fraction of whole numbers other than 0`);
  const back = fraction(n, d);
  if (Math.sign(back.n) === Math.sign(want.n))
    refuse(`the speed back on hole ${hole} goes the same way as the one out`);
  if (dials > 1) refuse('it has a speed back, and more than one dial');
  if (steps) refuse('it has a speed back, and a stepper');
  return back;
}

/** The level as it is with the spring's wheel down, given to whoever reads it, with itself turned over beside it. */
function paired(level: Level): Level {
  const [dial] = level.dials,
    down = { ...level },
    turned: Level = { ...level, dials: [{ ...dial, want: dial.back!, back: dial.want }], up: true, over: down };
  return Object.assign(down, { over: turned });
}

function readDials(raw: unknown, holes: number, steps: Steps, refuse: Refuse): Dial[] {
  if (list(raw).length === 0) refuse('it has no dials');
  const taken = new Set<number>();
  return list(raw).map((dial): Dial => {
    const { hole, want, tier, size, beat: jumps, back: home } = fields(dial);
    if (hole === 0) refuse('a dial is on the spring');
    if (!whole(hole) || hole < 0 || hole >= holes) refuse('a dial is on a hole that is not there');
    if (taken.has(hole)) refuse(`two dials are on hole ${hole}`);
    taken.add(hole);
    const { n, d } = fields(want);
    if (!whole(n) || !whole(d) || n === 0 || d === 0)
      refuse(`the wanted speed on hole ${hole} is not a fraction of whole numbers other than 0`);
    if (tier !== 0 && tier !== 1) refuse(`the dial on hole ${hole} has a wheel on no tier`);
    if (!isSize(size)) refuse(`the dial on hole ${hole} has a wheel that is not 1 to 4`);
    const beat = readBeat(jumps, hole, steps, refuse),
      back = readBack(home, hole, fraction(n, d), steps, list(raw).length, refuse);
    return { hole, want: fraction(n, d), tier, size, ...(beat && { beat }), ...(back && { back }) };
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
  const { kind, sizes, par, cap, lost } = fields(raw);
  if (kind === 'parts') {
    if (list(sizes).length === 0 && !chains) refuse('its tray is empty');
    return {
      kind,
      sizes: list(sizes).map((size) => (isSize(size) ? size : refuse('a size in its tray is not 1 to 4'))),
      // left out altogether where there is none, so that a level with nothing lost is read as it always was
      ...(lost !== undefined && { lost: isSize(lost) ? lost : refuse('the size its tray has lost is not 1 to 4') }),
    };
  }
  if (kind !== 'budget') refuse('its tray is neither parts nor a budget');
  if (lost !== undefined) refuse('a budget has lost nothing');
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

/** A level written before there were steppers says nothing of them, and has none. */
function readSteps(raw: unknown, refuse: Refuse): Steps {
  if (raw === undefined) return 0;
  if (raw !== 0 && raw !== 1 && raw !== 2) refuse('it has steppers other than 0, 1 or 2');
  return raw;
}

/**
 * Two steppers are there to take turns, which takes a dial for each and the two ticking alike: at different beats one
 * would be going half the time the other was, whichever way round they were put. A spring that waits and a speed back are
 * refused where they are read, each having its own say about two dials.
 */
function inTurns(dials: readonly Dial[], refuse: Refuse): void {
  if (dials.length !== 2) refuse('it has two steppers, and not two dials to take turns');
  const [a, b] = dials;
  if (!a.beat || !b.beat) refuse('it has two steppers, and a dial that does not tick');
  if (!sameFraction(a.beat, b.beat)) refuse('it has two steppers, and dials that tick at two beats, to take no turns');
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
export function rigWants(plan: Exclude<RigPlan, DrawnPlan | FetchPlan | BridgePlan | TrioPlan>, way = 1): Fraction {
  if (isBoxed(plan)) {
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

/** The speed that brings one of a trio's two last wheels into time with the spring's part, whichever way round it goes. */
export function trioWants({ parts: [spring, ...lasts] }: TrioPlan, which: 0 | 1, way = 1): Fraction {
  const last = lasts[which];
  return fraction(way * spring.chain[0] * last.chain[1] * spring.beats, spring.chain[1] * last.chain[0] * last.beats);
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

function readBoxed<K extends StageKind | HaltKind>(
  kind: K,
  scale: number,
  raw: Record<string, unknown>,
  middle: Point,
  refuse: Refuse,
): Boxed & { readonly kind: K } {
  const { flip = false, easel = false } = raw,
    [x, y] = easel === true ? easelAt(middle) : list(raw.at),
    all = easel === true || list(raw.at).length === 2;
  if (typeof easel !== 'boolean') refuse('its rig is a stage that is neither on an easel nor off one');
  if (!all || !Number.isFinite(x) || !Number.isFinite(y)) refuse('its rig is a stage that is nowhere');
  if (typeof flip !== 'boolean') refuse('its rig is a stage with a flip that is neither true nor false');
  const two = (of: unknown, least: number, what: string): readonly [number, number] => {
    const [a, b] = list(of);
    if (list(of).length !== 2 || !whole(a) || !whole(b) || a < least || b < least) refuse(what);
    return [a, b];
  };
  const teeth = 'its rig is a stage with a wheel of fewer than 6 teeth, or not a whole number';
  const beats = two(raw.beats, 1, 'its rig is a stage with no beats to a turn of an axle, or not a whole number');
  if (kind === 'frog' && beats[0] !== 1) refuse('its rig has a rope that goes round other than once to a beat');
  if (TURNED.some((k) => k === kind) && beats.some((n) => n !== 1))
    refuse(`its rig has a ${kind} on shafts that go round other than once to a beat`);
  return {
    kind,
    scale,
    at: [x as number, y as number],
    // it is only said of one that is, so that what was made before there were any reads as it did
    ...(easel === true && { easel }),
    flip,
    spring: two(raw.spring, 6, teeth),
    last: two(raw.last, 6, teeth),
    beats,
  };
}

/**
 * That the last wheel of a level with a rig that has to stop jumps once for each stroke of that, and takes what is there the way
 * it should go. How far each jump takes it is what `rigWants` holds.
 */
function inBeat({ kind, spring, beats, flip }: HaltPlan, { want, beat }: Dial, refuse: Refuse): void {
  const strokes = fraction(spring[0] * beats[0], spring[1]),
    round = ROUND[kind];
  if (beats[1] !== round)
    refuse(`its rig has ${beats[1]} to a turn of its last axle, and a ${kind} is made for ${round}`);
  if (!beat || !sameFraction(beat, strokes))
    refuse(
      `its rig comes down ${strokes.n}/${strokes.d} times to a turn of the spring, and stops ${beat ? `${beat.n}/${beat.d}` : 'at no'} times`,
    );
  if (flip !== want.n < 0) refuse(`its rig is a ${kind} that goes backwards`);
}

/** How far over from the middle of its easel a slate with rods is, to the side that the lever from there ends at: the opening over its roller is at the other. */
const OVER = 5;

/** The middle of an easel, as a level's holes are, or so far over from it. */
const easelAt = (middle: Point, over = 0): Point => [
  middle[0] + (EASEL.x - PLATE.x + over) / UNIT,
  middle[1] + (EASEL.y - PLATE.y - RAISED) / UNIT,
];
/** Where something that draws is. One that is on the easel has its place there, whatever is said of one on the plate. */
function readPlace({ at, easel = false, up }: Record<string, unknown>, middle: Point, refuse: Refuse): Drawn {
  if (typeof easel !== 'boolean') refuse('its rig is a drawing that is neither on an easel nor off one');
  if (easel) return { easel, at: easelAt(middle, fields(up).from === 1 ? OVER : up ? -OVER : 0) };
  const [x, y] = list(at);
  if (list(at).length !== 2 || !Number.isFinite(x) || !Number.isFinite(y))
    refuse('its rig is a drawing that is nowhere');
  return { easel, at: [x as number, y as number] };
}

/** What stands in a bed of sand. That none of it is in the way of the right rake is the levels gate's to ask. */
function readGarden(raw: unknown, refuse: Refuse): Garden {
  const { stones, middle = 'none', reach = MIDDLE_R, guide = 'pressed' } = fields(raw);
  if (typeof reach !== 'number' || !(reach > 0)) refuse('its rig has a garden with something of no size in the middle');
  return {
    stones: list(stones).map((stone): Stone => {
      const { x, y, r } = fields(stone);
      if (![x, y, r].every(Number.isFinite) || !((r as number) > 0))
        refuse('its rig has a stone that is nowhere, or of no size');
      return { x: x as number, y: y as number, r: r as number };
    }),
    middle:
      MIDDLES.find((m) => m === middle) ?? refuse('its rig has a garden with nothing there is in the middle of it'),
    reach,
    guide: GUIDES.find((g) => g === guide) ?? refuse('its rig has a garden that is guided by nothing there is'),
  };
}

/** Something that is drawn on: it wants no speed of its own, for what is painted on it is what the level's own speeds draw. */
function readDrawn(
  scale: number,
  raw: Record<string, unknown>,
  dials: readonly Dial[],
  place: Drawn,
  refuse: Refuse,
): CrankedPlan {
  const { kind, spring, rim, sponge, wide, tall, along, pinion, cranks: rawCranks, made: of = 'chalk' } = raw;
  const made = MADE.find((m) => m === of) ?? refuse('its rig is drawn on neither a slate nor sand'),
    garden = made === 'sand' ? readGarden(raw.garden, refuse) : null;
  const number = (v: unknown, what: string): number => (Number.isFinite(v) ? (v as number) : refuse(what));
  const teeth = (of: unknown): readonly [number, number] => {
    const [a, b] = list(of);
    if (list(of).length !== 2 || !whole(a) || !whole(b) || a < 6 || b < 6)
      refuse('its rig is a drawing with a wheel of fewer than 6 teeth, or not a whole number');
    return [a, b];
  };
  const cranks = list(rawCranks).map((of): Crank => {
    const { chain, arm, toward, out, pens, rakes } = fields(of),
      // what was read before has its rakes where the chalk was
      held = garden ? (rakes ?? pens) : pens;
    if (list(held).length === 0) refuse(`its rig has a crank with no ${garden ? 'rake on' : 'chalk in'} it`);
    return {
      chain: teeth(chain),
      arm: teeth(arm),
      toward: number(toward, 'its rig has an arm that comes from nowhere'),
      out: number(out, 'its rig has a crank that is nowhere'),
      pens: list(held).map((pen): Pen => {
        const { swing, dye, across = false, wide: reach = 0 } = fields(pen);
        if (typeof swing !== 'number' || !(swing > 0)) refuse('its rig has chalk at the middle of its crank');
        if (typeof reach !== 'number' || !(garden ? reach >= 1 : reach === 0))
          refuse('its rig has a rake of no width, or chalk with one');
        // sand is all of one colour
        const known = CHALKS.find((d) => d === (garden ? 'white' : dye));
        return {
          swing,
          dye: known ?? refuse('its rig has chalk of no colour there is'),
          across: across === true,
          wide: reach,
        };
      }),
    };
  });
  if (cranks.length !== dials.length)
    refuse(`its rig has ${cranks.length} cranks, and the level ${dials.length} last wheels`);
  const same = { scale, ...place, spring: teeth(spring), made, cranks, garden };
  if (kind === 'roll') {
    const plan: RollPlan = {
      ...same,
      kind,
      wide: number(wide, 'its rig has a cloth of no size'),
      tall: number(tall, 'its rig has a cloth of no size'),
      along: number(along, 'its rig has a pinion that is nowhere'),
      pinion: number(pinion, 'its rig has a pinion with no teeth'),
    };
    if (cranks.some(({ pens }) => pens.some(({ swing, wide }) => swing + wide / 2 > plan.tall / 2 - 1)))
      refuse('its rig has chalk that goes off the cloth');
    return plan;
  }
  const { teeth: held, toward, by = null } = fields(rim);
  if (!whole(held) || held < 12) refuse('its rig has a slate with nothing to turn it by its rim');
  const plan: SlatePlan = {
    ...same,
    kind: 'slate',
    rim: {
      teeth: held,
      toward: number(toward, 'its rig has a slate that is turned from nowhere'),
      by: by === null ? null : number(by, 'its rig has a slate that is turned from nowhere'),
    },
    sponge: number(sponge, 'its rig has a sponge that is nowhere'),
  };
  const [, [px, py]] = holdOf(plan),
    clear = Math.hypot(px, py) - SLATE.hoop;
  // what turns it is under the plate and not under the slate, and of the two wheels only the one has hold of it
  if (clear < reachOf(plan.spring[1], 1) * 10 + CHAINED) refuse('its rig has a slate over the chain that turns it');
  if (by !== null && clear < fineR(held) + 1.2) refuse('its rig has a slate that two wheels have hold of');
  cranks.forEach((crank, i) => {
    const { n, d } = loopsOf(plan, crank, dials[i].want);
    if (d !== 1 || Math.abs(n) < 2) refuse(`its rig has a drawing of ${n}/${d} loops, which does not join up`);
    if (crank.pens.some((pen) => crank.out + pen.swing + pen.wide / 2 > SLATE.r - 0.8))
      refuse('its rig has chalk that goes off the slate');
  });
  return plan;
}

/** Two cams and what they draw between them, which has to be one picture: they go round together where the last wheel is right. */
function readDraughtsman(
  scale: number,
  raw: Record<string, unknown>,
  dials: readonly Dial[],
  place: Drawn,
  refuse: Refuse,
): DraughtsmanPlan {
  const lever = (of: unknown): Lever => {
    const { from, long, short, bent, off, chain } = fields(of),
      [a, b] = list(chain);
    if (from !== 1 && from !== -1) refuse('its rig has a lever that comes from neither side');
    if (typeof long !== 'number' || !(strays(long) < BOARD.end - BOARD.near - 0.6))
      refuse('its rig has a lever too short for what it has to push');
    if (typeof short !== 'number' || !(short > 0) || !Number.isFinite(bent) || !Number.isFinite(off) || off === 0)
      refuse('its rig has a lever that no cam can swing');
    if (list(chain).length !== 2 || !whole(a) || !whole(b) || a < 6 || b < 6)
      refuse('its rig is a drawing with a wheel of fewer than 6 teeth, or not a whole number');
    return { from, long, short, bent: bent as number, off: off as number, chain: [a, b] };
  };
  const plan: DraughtsmanPlan = {
    kind: 'draughtsman',
    scale,
    ...place,
    picture: PICTURES.find((p) => p === raw.picture) ?? refuse('its rig has a picture that nobody has drawn'),
    dye: CHALKS.find((d) => d === raw.dye) ?? refuse('its rig has chalk of no colour there is'),
    across: lever(raw.across),
    up: lever(raw.up),
  };
  if (dials.length !== 1) refuse(`its rig has one cam for a last wheel, and the level ${dials.length}`);
  const [{ want }] = dials,
    [red, blue] = [plan.across.chain, plan.up.chain],
    { n, d } = fraction(Math.abs(want.n) * blue[0] * red[1], want.d * blue[1] * red[0]);
  if (n !== d) refuse(`its rig has a cam that goes ${n}/${d} times round to once of the other`);
  return plan;
}

/** How far over the foot of the plate he runs. */
const FETCH_AT = -45.5;
/** Somebody who goes out and comes home, for a level whose spring has a wheel that changes tier. */
function readFetch(
  scale: number,
  { who: named, last, along, rod }: Record<string, unknown>,
  dials: readonly Dial[],
  middle: Point,
  refuse: Refuse,
): FetchPlan {
  const who = RUNNERS.find((w) => w === named) ?? refuse('its rig is for somebody to run, and says nobody who can');
  const [from, to] = list(last);
  if (list(last).length !== 2 || !whole(from) || !whole(to) || from < 6 || to < 6)
    refuse(`its rig is a ${who} with a wheel of fewer than 6 teeth, or not a whole number`);
  if (typeof along !== 'number' || typeof rod !== 'number' || !Number.isFinite(along) || !Number.isFinite(rod))
    refuse(`its rig is a ${who} with a chain or a rod that comes from nowhere`);
  if (dials.length !== 1) refuse('its rig is for one wheel to bring right, and there are more');
  return {
    kind: 'fetch',
    who,
    scale,
    at: [middle[0], middle[1] + (FETCH_AT - RAISED) / UNIT],
    // the top of a wheel that goes round as the spring does goes to the right
    flip: dials[0].want.n < 0,
    last: [from, to],
    along,
    rod,
  };
}

/** Two rows that take turns, for a level with two wheels to bring right that both go by jumps. */
function readBridge(
  kind: TurnerKind,
  scale: number,
  { last }: Record<string, unknown>,
  dials: readonly Dial[],
  middle: Point,
  refuse: Refuse,
): BridgePlan {
  if (dials.length !== 2) refuse(`its rig is a ${kind}, which is for two wheels to bring right`);
  const teeth = list(last).map((of): readonly [number, number] => {
    const [from, to] = list(of);
    if (list(of).length !== 2 || !whole(from) || !whole(to) || from < 6 || to < 6)
      refuse(`its rig is a ${kind} with a wheel of fewer than 6 teeth, or not a whole number`);
    return [from, to];
  });
  if (teeth.length !== 2) refuse(`its rig is a ${kind} without a chain to each of its rows`);
  dials.forEach(({ want, beat }, i) => {
    if (!beat) refuse(`its rig is a ${kind}, and one of its wheels is never to wait`);
    const [from, to] = teeth[i],
      { n, d } = HERD.turn,
      each = fraction(Math.abs(want.n) * beat.d * from, want.d * beat.n * to);
    if (!sameFraction(each, fraction(n, d)))
      refuse(`its rig is a ${kind} that a jump takes ${each.n}/${each.d} of a turn to, and one over is ${n}/${d}`);
  });
  const goes = dials.map(({ want }) => want.n > 0),
    // the one that goes as the spring does goes to the right, with its wheel under its bar; where both do, or neither, the first
    first = goes[0] || !goes[1] ? 1 : -1,
    ways = [first, first === 1 ? -1 : 1] as const;
  return {
    kind,
    scale,
    easel: true,
    at: easelAt(middle),
    last: [teeth[0], teeth[1]],
    ways,
    over: [goes[0] !== ways[0] > 0, goes[1] !== ways[1] > 0],
  };
}

function readRig(raw: unknown, dials: readonly Dial[], middle: Point, refuse: Refuse): RigPlan | null {
  if (raw === undefined || raw === null) return null;
  const { kind, scale, hands, apart, sprocket, long, belt, star, red, blue } = fields(raw);
  if (typeof scale !== 'number' || !(scale > 0)) refuse('its rig is of no size');
  if (kind === 'slate' || kind === 'roll' || kind === 'draughtsman') {
    const place = readPlace(fields(raw), middle, refuse);
    return (kind === 'draughtsman' ? readDraughtsman : readDrawn)(scale, fields(raw), dials, place, refuse);
  }
  if (kind === 'fetch') return readFetch(scale, fields(raw), dials, middle, refuse);
  const two = TURNERS.find((k) => k === kind);
  if (two) return readBridge(two, scale, fields(raw), dials, middle, refuse);
  const three = TRIOS.find((k) => k === kind);
  if (three) return readTrio(three, scale, fields(raw), dials, middle, refuse);
  let plan: Exclude<RigPlan, DrawnPlan | FetchPlan | BridgePlan | TrioPlan>;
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
    const box = [...HALTS, ...STAGES].find((k) => k === kind) ?? refuse('its rig is nothing there is');
    plan = readBoxed(box, scale, fields(raw), middle, refuse);
    if (plan.kind === 'show') {
      const film = FILMS.find((f) => f === fields(raw).film) ?? refuse('its rig shows a film that nobody has made');
      plan = { ...plan, film };
    }
    if (plan.kind === 'theatre') {
      const play =
        PLAYS.find((p) => p === fields(raw).play) ?? refuse('its rig puts on a play that nobody has written');
      plan = { ...plan, play };
    }
  }
  if (dials.length !== 1) refuse('its rig is for one wheel to bring right, and there are more');
  const { want } = dials[0],
    is = rigWants(plan, Math.sign(want.n));
  if (!sameFraction(is, want)) refuse(`its rig wants ${is.n}/${is.d} of it, and the level ${want.n}/${want.d}`);
  if (isHalt(plan)) inBeat(plan, dials[0], refuse);
  return plan;
}

/**
 * Three who keep time, on an easel. Each of its two last wheels wants the speed that brings it in step with the spring's part,
 * whatever the other does, so each of them is asked for by itself.
 */
function readTrio(
  kind: TrioKind,
  scale: number,
  raw: Record<string, unknown>,
  dials: readonly Dial[],
  middle: Point,
  refuse: Refuse,
): TrioPlan {
  const { bill, easel, parts } = raw;
  const on =
    (BILLS[kind] as readonly Bill[]).find((b) => b === bill) ?? refuse('its rig has a bill that nobody has written');
  if (easel !== true) refuse(`its rig is a ${kind} that is not on an easel`);
  if (list(parts).length !== 3) refuse(`its rig is a ${kind} with other than three to keep time`);
  const worked = (of: unknown): Worked => {
    const { chain, beats } = fields(of),
      [a, b] = list(chain);
    if (list(chain).length !== 2 || !whole(a) || !whole(b) || a < 6 || b < 6)
      refuse(`its rig is a ${kind} with a wheel of fewer than 6 teeth, or not a whole number`);
    if (!whole(beats) || beats < 1)
      refuse(`its rig is a ${kind} with no beats to a turn of an axle, or not a whole number`);
    return { chain: [a, b], beats };
  };
  const [spring, blue, yellow] = list(parts);
  const plan: TrioPlan = {
    kind,
    bill: on,
    scale,
    at: easelAt(middle),
    easel: true,
    parts: [worked(spring), worked(blue), worked(yellow)],
  };
  if (dials.length !== 2) refuse(`its rig is for two wheels to bring right, and the level has ${dials.length}`);
  dials.forEach(({ want }, i) => {
    const is = trioWants(plan, i ? 1 : 0, Math.sign(want.n));
    if (!sameFraction(is, want))
      refuse(`its rig wants ${is.n}/${is.d} of the ${i ? 'yellow' : 'blue'} wheel, and the level ${want.n}/${want.d}`);
  });
  return plan;
}

/** A level written before there were any says nothing of it, and its spring runs as soon as it is opened. */
function readWaits(raw: unknown, dials: readonly Dial[], refuse: Refuse): boolean {
  if (raw === undefined || raw === false) return false;
  if (raw !== true) refuse('whether its spring waits is neither true nor false');
  if (dials.length > 1) refuse('its spring waits, and it has more than one dial');
  return true;
}

/** A level from data that has not been looked at yet; throws, naming the level, where it will not do. */
export function readLevel(raw: unknown): Level {
  const from = fields(raw),
    { id, name, holes: rawHoles, dials, rusted, middle, tray, chains, crossed, tells = '', toy, rig } = from;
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
  const ticks = readSteps(from.steps, refuse);
  // a toy goes as its dial goes, jumps and all, and a rig has to run in step with what is steady, but for the one that has to stop
  const has = rig !== undefined && rig !== null,
    kind = has ? HALTS.find((k) => k === fields(rig).kind) : undefined;
  // nor may two rows, whose wheels are there to take turns: `readBridge` asks that both wait
  if (ticks && has && !kind && !TURNERS.some((k) => k === fields(rig).kind))
    refuse('it has a stepper, and a rig that has to go steadily');
  if (kind && !ticks) refuse(`it has a ${kind}, and no stepper for it to be stopped by`);
  const read = readDials(dials, holes.length, ticks, refuse);
  if (ticks === 2) inTurns(read, refuse);
  const links = readChains(chains, refuse),
    rust = readRusted(rusted, holes.length, read, refuse);
  for (const { hole, size } of rust)
    if (!inRoom(centre, holes[hole], size)) refuse(`the rusted wheel on hole ${hole} is outside the plate's room`);
  for (const { hole, size } of read)
    if (!inRoom(centre, holes[hole], size)) refuse(`the wheel of the dial on hole ${hole} is outside the plate's room`);
  const level: Level = {
    id,
    name,
    holes,
    dials: read,
    middle: centre,
    tray: readTray(tray, links, refuse),
    chains: links,
    steps: ticks,
    crossed: readCrossed(crossed, links, refuse),
    rusted: rust,
    tells,
    toy: readToy(toy, refuse),
    rig: readRig(rig, read, centre, refuse),
    waits: readWaits(from.waits, read, refuse),
  };
  if (!read[0].back) return level;
  if (level.waits) refuse('it has a speed back, and a spring that waits');
  return paired(level);
}
