/** What a level is written in: the words for its tray, its chain or its belt, and what is driven by it. */
import {
  fraction,
  HERD,
  readLevel,
  ROUND,
  type Crank,
  type CrankedPlan,
  type DraughtsmanPlan,
  type DrawnPlan,
  type Garden,
  type Lever,
  type Level,
  type Pen,
  type PictureKind,
  type Stone,
  type Point,
  type RigPlan,
  type RollPlan,
  type Runner,
  type Rusted,
  type Size,
  type SlatePlan,
  type StageKind,
  type StagePlan,
  type Bill,
  type FilmKind,
  type TrioKind,
  type TurnerKind,
  type Worked,
  type PlayKind,
  type HaltKind,
  type HaltPlan,
  type Step,
  type Tier,
  type ToyKind,
  type Tray,
} from '../level';

/** A dial's hole, the speed wanted of it as a top and a bottom, and the tier and size of the wheel it comes with. */
type Want = [hole: number, n: number, d: number, tier: Tier, size: Size];

/** What only some levels have: a chain, or a belt in place of it, wheels that are rusted on, and something to tell a new player. */
interface More {
  chains?: 1;
  crossed?: true;
  rusted?: readonly Rusted[];
  /** The wheels that tick in the tray, one or two that take turns, and how many jumps each dial is to go in to a turn of the spring. */
  steps?: 1 | 2;
  beat?: number;
  /** How the one dial is to go with the spring's wheel on the upper tier, where that changes over: `dials` has how it is to go before. */
  back?: Pair;
  tells?: string;
}

/** What draws, as it is written: with its place on the plate, or on the easel, which has its own. */
type Placed<T> = T extends StagePlan | HaltPlan
  ? Omit<T, 'easel' | 'film'>
  : T extends DrawnPlan
    ? Omit<T, 'at' | 'easel' | 'cranks' | 'made' | 'garden'> &
        (T extends CrankedPlan ? Gardened : unknown) &
        ({ readonly at: Point; readonly easel?: false } | { readonly easel: true })
    : T;
/**
 * A slate is chalked on, or it is a bed of sand and is raked, by the one word. The first of them have what each wants,
 * whichever it is, so that they can go from the one to the other and back and lose nothing; the rest are raked and have their rakes alone.
 */
interface Gardened {
  readonly made?: 'chalk' | 'sand';
  readonly cranks: readonly (Omit<Crank, 'pens'> & {
    readonly pens?: readonly Omit<Pen, 'wide'>[];
    readonly rakes?: readonly (Pick<Pen, 'swing' | 'wide'> & { readonly across?: true })[];
  })[];
  readonly garden?: {
    readonly stones: readonly Stone[];
    readonly middle?: Garden['middle'];
    readonly reach?: number;
    readonly guide?: Garden['guide'];
  };
}

/** What is worked out from the dials of its level, the first of them handed by itself, and how many jumps that is to go in. */
type Driven = (want: Want, beat: number, dials: readonly Want[]) => object;

export function level(
  name: string,
  holes: Point[],
  dials: Want[],
  middle: Point,
  tray: Tray,
  drives: ToyKind | Placed<RigPlan> | Driven,
  { beat, back, ...more }: More = {},
): Level {
  return readLevel({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    holes,
    dials: dials.map(([hole, n, d, tier, size]) => ({
      hole,
      want: { n, d },
      tier,
      size,
      ...(beat && { beat: { n: beat, d: 1 } }),
      ...(back && { back: { n: back[0], d: back[1] } }),
    })),
    middle,
    tray,
    toy: typeof drives === 'string' ? drives : null,
    rig: typeof drives === 'string' ? null : typeof drives === 'function' ? drives(dials[0], beat ?? 1, dials) : drives,
    ...more,
  });
}

export const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
export const budget = (par: number, cap: number): Tray => ({ kind: 'budget', par, cap });
/** The same tray with a wheel of this size missing from it, which is shown as an empty place. A budget has lost none, as the reader says. */
export const lacking = (tray: Tray, lost: Size): Tray => ({ ...tray, lost }) as Tray;

/** One that ticks, so many times to a turn of the spring where the last wheel is. */
export const ticks = (beat: number): More => ({ steps: 1, beat });
/** Two that tick and take turns, each once to a turn of the spring where its last wheel is. */
export const TURNS: More = { steps: 2, beat: 1 };

/** One to a level, where there is one at all, and never both. */
export const CHAIN: More = { chains: 1 };
export const BELT: More = { chains: 1, crossed: true };

export const rust = (hole: number, tier: Tier, size: Size): Rusted => ({ hole, tier, size });

/** A step of a rig's drive, from so many teeth to so many, to a wheel that is here. */
export const chain = (from: number, to: number, at: Point): Step => ({ by: 'chain', from, to, at });
export const teeth = (from: number, to: number, at: Point): Step => ({ by: 'teeth', from, to, at });

type Pair = [number, number];

/** A stage: how large and where, the teeth of the spring's chain and of the last wheel's, and the beats to a turn of each. */
export const stage = (
  kind: StageKind,
  scale: number,
  at: Point,
  spring: Pair,
  last: Pair,
  beats: Pair,
  way?: 'flipped',
): Placed<StagePlan> => ({ kind, scale, at, flip: way === 'flipped', spring, last, beats });

/** A stamp, which comes down so many times to a turn of the spring's sprocket, over a belt whose drum has two biscuits round it. */
export const stamp = (
  scale: number,
  at: Point,
  spring: Pair,
  last: Pair,
  strokes: number,
  way?: 'flipped',
): Placed<HaltPlan> => ({ kind: 'stamp', scale, at, flip: way === 'flipped', spring, last, beats: [strokes, 2] });

/** The teeth of a chain that takes what it goes to round so many times to one of what it comes from. */
const GEARS: readonly Pair[] = [
  [6, 24],
  [8, 16],
  [12, 12],
  [16, 8],
  [24, 6],
];
const geared = (times: number): Pair =>
  GEARS.find(([a, b]) => a / b === times) ?? refused(`there are no two wheels for ${times} to one`);
const refused = (why: string): never => {
  throw new Error(why);
};
/**
 * What has to stop, on a board beside the plate: which it is, and what is on at one that has a film to show or a play. All the rest of it is by what
 * its level's one wheel wants: a stroke to each jump of that, and one more thing gone by.
 */
export const beside =
  (kind: Exclude<HaltKind, 'stamp'>, on?: FilmKind | PlayKind): Driven =>
  ([, n, d], beat) => ({
    kind,
    ...(kind === 'theatre' ? { play: on } : { film: on }),
    scale: 1.55,
    easel: true,
    flip: n < 0,
    spring: geared(beat),
    last: geared((beat * d) / (ROUND[kind] * Math.abs(n))),
    beats: [1, ROUND[kind]],
  });

/**
 * How fast three who keep time go, which is their kind's own: how many beats the spring's part goes through in a turn of the
 * spring, and how many there are to a turn of each of the three axles, the spring's first.
 */
const TEMPO: Readonly<Record<TrioKind, readonly [beats: number, lobes: readonly [number, number, number]]>> = {
  band: [6, [3, 3, 3]],
  fry: [4, [4, 2, 2]],
  swings: [3, [1, 1, 1]],
};
/** The fewest teeth a wheel may have, as the reader has it. */
const FEWEST = 6;
/** The chain that takes what it goes to round `n` times to `d` of what it comes from, with as few teeth as that can be done with. */
const chained = (n: number, d: number): Pair => {
  const lowest = fraction(n, d),
    times = Math.ceil(FEWEST / Math.min(lowest.n, lowest.d));
  return [lowest.n * times, lowest.d * times];
};
/** Three who keep time on a board beside the plate, the spring's at their kind's tempo, and the others by what their wheels want. */
export const trio =
  (kind: TrioKind, bill: Bill): Driven =>
  (_, __, [blue, yellow]) => {
    const [beats, lobes] = TEMPO[kind],
      last = ([, n, d]: Want, i: 1 | 2): Worked => ({
        chain: chained(beats * d, Math.abs(n) * lobes[i]),
        beats: lobes[i],
      });
    return {
      kind,
      bill,
      scale: 1.55,
      easel: true,
      parts: [{ chain: chained(beats, lobes[0]), beats: lobes[0] }, last(blue, 1), last(yellow, 2)],
    };
  };

/** Two rows that take turns, on a board beside the plate: which they are, and a chain to each that takes one of it over to a jump. */
export const turns =
  (kind: TurnerKind): Driven =>
  (_, beat, dials) => ({
    kind,
    scale: 1.55,
    last: dials.map(([, n, d]) => chained(HERD.turn.n * d * beat, HERD.turn.d * Math.abs(n))),
  });

/** Somebody who runs out and home: who, the teeth of the last wheel's chain, and how far over its axle is and the end of the rod to the gate. */
export const runs =
  (who: Runner, last: Pair, along: number, rod: number): Driven =>
  () => ({ kind: 'fetch', who, scale: 1, last, along, rod });

/** What a last wheel has over the sand: the teeth of its chain and of the one along its arm, where the arm comes from, and how far out its crank is. */
type Raker = [chain: Pair, arm: Pair, toward: number, out: number];
/** How far from the middle of the crank a rake hangs, how wide it is, and whether it is on the far side of it. */
type Rake = [swing: number, wide: number, across?: true];
type Stones = [x: number, y: number, r: number][];

const cranked = ([chain, arm, toward, out]: Raker, rakes: Rake[]) => [
  {
    chain,
    arm,
    toward,
    out,
    rakes: rakes.map(([swing, wide, across]) => ({ swing, wide, ...(across && { across }) })),
  },
];
const stood = (stones: Stones): Stone[] => stones.map(([x, y, r]) => ({ x, y, r }));

/** A round bed of sand on the easel: the teeth that turn it, and from where; where the sponge would be; its rakes; and what stands in it. */
export const round = (
  scale: number,
  spring: Pair,
  [teeth, toward, by]: [teeth: number, toward: number, by: number | null],
  sponge: number,
  crank: Raker,
  rakes: Rake[],
  stones: Stones,
  middle?: [Garden['middle'], reach: number],
): Placed<SlatePlan> => ({
  kind: 'slate',
  scale,
  easel: true,
  spring,
  rim: { teeth, toward, by },
  sponge,
  made: 'sand',
  garden: { stones: stood(stones), ...(middle && { middle: middle[0], reach: middle[1] }) },
  cranks: cranked(crank, rakes),
});

/** A long bed of it, that goes by under the rake: how far along it the pinion is, and that wheel's teeth. */
export const long = (
  scale: number,
  spring: Pair,
  along: number,
  pinion: number,
  crank: Raker,
  rakes: Rake[],
  stones: Stones,
): Placed<RollPlan> => ({
  kind: 'roll',
  scale,
  easel: true,
  spring,
  wide: 76,
  tall: 32,
  along,
  pinion,
  made: 'sand',
  garden: { stones: stood(stones) },
  cranks: cranked(crank, rakes),
});

/** A lever that pushes a rod: the side it is on, how long and how short its arms are, how it is bent, where its pin is, and its chain. */
type Push = [from: 1 | -1, long: number, short: number, bent: number, off: number, chain: Pair];
const lever = ([from, reach, short, bent, off, chain]: Push): Lever => ({ from, long: reach, short, bent, off, chain });

/** A picture that is drawn on the easel in one line, across by the spring and up and down by the last wheel. */
export const picture = (
  name: PictureKind,
  dye: DraughtsmanPlan['dye'],
  across: Push,
  up: Push,
): Placed<DraughtsmanPlan> => ({
  kind: 'draughtsman',
  scale: 1.25,
  easel: true,
  picture: name,
  dye,
  across: lever(across),
  up: lever(up),
});
