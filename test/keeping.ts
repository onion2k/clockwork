/** A trio of the tests' own, and how it is played: a level with two wheels to bring right, and a spring that goes on. */
import { expect } from 'vitest';
import { level as made, parts, trio } from '../src/chapters/making';
import { readLevel, type Dial, type Bill, type Level, type Size, type TrioKind, type TrioPlan } from '../src/level';
import { Trio } from '../src/trio';
import { SPRING, told } from './staging';

/** A wheel's speed, against the spring's, as a top and a bottom. */
export type Speed = readonly [n: number, d: number];
const value = ([n, d]: Speed) => n / d;

/** What is written for a band: the spring's part and one each for the blue wheel and the yellow, all on gears one to one. */
export const BAND = {
  kind: 'band',
  bill: 'march',
  scale: 1.55,
  easel: true,
  parts: [
    { chain: [12, 12], beats: 1 },
    { chain: [12, 12], beats: 1 },
    { chain: [12, 12], beats: 1 },
  ],
} as const;

/** A level whose two last wheels should go at these speeds, with those who keep time that a chapter would give it, or with these where it is told. */
export function kept(
  kind: TrioKind,
  bill: Bill,
  wants: readonly [Speed, Speed] = [
    [1, 1],
    [1, 1],
  ],
  rig?: unknown,
): Level {
  const [[n, d], [m, e]] = wants,
    level = made(
      'Kept',
      [
        [0, 0],
        [0, 6],
        [6, 0],
      ],
      [
        [1, n, d, 0, 1],
        [2, m, e, 1, 1],
      ],
      [3, 3],
      parts(1),
      trio(kind, bill),
    );
  return rig === undefined ? level : readLevel({ ...level, rig });
}
/** The same with a band. */
export const banded = (wants?: readonly [Speed, Speed], rig?: unknown): Level => kept('band', 'march', wants, rig);

export interface Going {
  /** The plate is locked, so that the spring stands. */
  readonly locked?: boolean;
  /** The spring has not been seen to move, with all as right as it was. */
  readonly stood?: boolean;
  readonly calm?: boolean;
  readonly atOnce?: boolean;
  readonly dt?: number;
  /** Whether what is right is lit: it is, three seconds after it came right, unless it is told. */
  readonly lit?: boolean;
}

export class Keeping {
  readonly trio: Trio;
  /** How long it has been right, and how often it has been heard. */
  private right = 0;
  rang = 0;
  constructor(readonly level: Level = banded()) {
    this.trio = new Trio(level.rig as TrioPlan, level);
  }

  /** One step, with the blue wheel and the yellow at these speeds. */
  step(blue: Speed, yellow: Speed, { locked, stood, calm = false, atOnce = false, dt = 1 / 60, lit }: Going = {}) {
    const fine = ([n, d]: Speed, { want }: Dial) => n !== 0 && n * want.d === want.n * d,
      well = [fine(blue, this.level.dials[0]), fine(yellow, this.level.dials[1])] as const;
    const right = well[0] && well[1] && !locked;
    this.right = right ? this.right + dt : 0;
    this.trio.step(
      told({
        gone: locked || stood ? 0 : SPRING * dt,
        speed: value(blue),
        other: value(yellow),
        dt,
        right,
        well,
        lit: lit ?? (right && this.right > 3),
        atOnce,
        calm,
      }),
    );
    this.rang += this.trio.rang ? 1 : 0;
    // to ask it of every step is most of what a step costs, so it is asked only where there is something to be said
    const amiss = this.trio.amiss();
    if (amiss.length) expect(amiss).toEqual([]);
  }

  /** So many seconds of it, and `each` told of every step, with how long it has been going. */
  run(seconds: number, blue: Speed, yellow: Speed, more: Going & { each?: (t: number) => void } = {}) {
    const { each, dt = 1 / 60 } = more;
    for (let t = 0; t < seconds; t += dt) {
      this.step(blue, yellow, more);
      each?.(t);
    }
    return this;
  }

  /** The notes that were played in the last step by one of the two, and whether each was in time. */
  fresh(of: 0 | 1): boolean[] {
    const { notes } = this.trio.act as unknown as { notes: readonly { of: number; age: number; fine: boolean }[] };
    const out: boolean[] = [];
    for (const n of notes) if (n.of === of && n.age === 0) out.push(n.fine);
    return out;
  }
}

type Want = [hole: number, n: number, d: number, tier: 0 | 1, size: 1 | 2];

/** A plate with a band beside it: its two last wheels are wanted as its dials say. */
const plate = (holes: [number, number][], wants: [Want, Want], middle: [number, number], tray: Size[], chains: 0 | 1 = 0): Level =>
  readLevel({
    ...banded([
      [wants[0][1], wants[0][2]],
      [wants[1][1], wants[1][2]],
    ]),
    holes,
    dials: wants.map(([hole, n, d, tier, size]) => ({ hole, want: { n, d }, tier, size })),
    middle,
    tray: { kind: 'parts', sizes: tray },
    chains,
  }); // prettier-ignore

/** Each of its two can be got right while the other turns, and is wrong. */
export const APART = (): Level =>
  plate([[4, 7], [0, 7], [1, 0], [4, 4], [0, 4], [2, 7]], [[1, -1, 1, 0, 1], [2, -1, 2, 1, 2]], [2, 3], [1, 2, 2, 2], 1); // prettier-ignore
/** Either can, and the blue wheel is only ever right by itself by a way that has to be undone before both can be. */
export const FALSE_STARTS = (): Level =>
  readLevel({ ...plate([[0, 6], [0, 0], [4, 6], [0, 3], [4, 3], [4, 0], [2, 6]], [[1, 2, 1, 1, 1], [2, -1, 1, 0, 1]], [2, 2.5], [1, 1, 2, 2, 2, 2], 1), crossed: true }); // prettier-ignore
/** The yellow wheel can be right with the blue one wrong, and the blue is only ever right with the yellow right or still. */
export const BLUE_TIED = (): Level =>
  plate([[1, 2], [5, 5], [5, 0], [1, 5], [3, 2], [5, 2], [0, 0]], [[1, -1, 2, 0, 2], [2, -1, 1, 1, 1]], [3, 2], [1, 1, 1, 2]); // prettier-ignore
/** And here it is the yellow: the same plate, with the two dials the other way about. */
export const YELLOW_TIED = (): Level => {
  const tied = BLUE_TIED(),
    [blue, yellow] = tied.dials;
  return readLevel({
    ...banded([
      [yellow.want.n, yellow.want.d],
      [blue.want.n, blue.want.d],
    ]),
    holes: tied.holes,
    dials: [yellow, blue],
    middle: tied.middle,
    tray: tied.tray,
    chains: tied.chains,
  });
};
/** Each can be right without the other, but that other only ever stands: nothing wrong is ever seen. */
export const STOOD = (): Level =>
  plate([[0, 7], [0, 4], [3, 4], [3, 7], [0, 1]], [[1, -1, 1, 1, 1], [2, 1, 1, 0, 1]], [1.5, 4], [2, 2], 1); // prettier-ignore
