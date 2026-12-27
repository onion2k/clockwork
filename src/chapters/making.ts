/** What a level is written in: the words for its tray, its chain or its belt, and what is driven by it. */
import {
  readLevel,
  type Crank,
  type CrankedPlan,
  type DrawnPlan,
  type Garden,
  type Level,
  type Pen,
  type Stone,
  type Point,
  type RigPlan,
  type Rusted,
  type Size,
  type StageKind,
  type StagePlan,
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
  tells?: string;
}

/** What draws, as it is written: with its place on the plate, or on the easel, which has its own. */
type Placed<T> = T extends DrawnPlan
  ? Omit<T, 'at' | 'easel' | 'cranks' | 'made' | 'garden'> &
      (T extends CrankedPlan ? Gardened : unknown) &
      ({ readonly at: Point; readonly easel?: false } | { readonly easel: true })
  : T;
/**
 * A slate is chalked on, or it is a bed of sand and is raked, by the one word: it has what each wants, whichever it is, so
 * that a level can go from the one to the other and back and lose nothing.
 */
interface Gardened {
  readonly made?: 'chalk' | 'sand';
  readonly cranks: readonly (Omit<Crank, 'pens'> & {
    readonly pens: readonly Omit<Pen, 'wide'>[];
    readonly rakes?: readonly (Pick<Pen, 'swing' | 'wide'> & { readonly across?: true })[];
  })[];
  readonly garden?: {
    readonly stones: readonly Stone[];
    readonly middle?: Garden['middle'];
    readonly reach?: number;
    readonly guide?: Garden['guide'];
  };
}

export function level(
  name: string,
  holes: Point[],
  dials: Want[],
  middle: Point,
  tray: Tray,
  drives: ToyKind | Placed<RigPlan>,
  more: More = {},
): Level {
  return readLevel({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    holes,
    dials: dials.map(([hole, n, d, tier, size]) => ({ hole, want: { n, d }, tier, size })),
    middle,
    tray,
    toy: typeof drives === 'string' ? drives : null,
    rig: typeof drives === 'string' ? null : drives,
    ...more,
  });
}

export const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
export const budget = (par: number, cap: number): Tray => ({ kind: 'budget', par, cap });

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
): StagePlan => ({ kind, scale, at, flip: way === 'flipped', spring, last, beats });
