/** The choosing and ordering of the trial's sixty, on pools made up for it, which have only what is read of them. */
import { describe, expect, it } from 'vitest';
import type { PoolIdea, StepNumber } from '../scripts/pool';
import { broken, choose, featured, RULES, shapeOf, type Choice } from '../scripts/steps';
import type { Level, Point, RigPlan } from '../src/level';
import { STAGES } from '../src/level';
import type { Piece } from '../src/train';
import { LONG } from './helpers';

const SPEEDS = [
  [1, 1],
  [-1, 1],
  [1, 2],
  [-1, 2],
  [2, 1],
  [-2, 1],
] as const;
const SHAPES: Point[][] = [
  [
    [0, 0],
    [6, 0],
    [3, 1],
  ],
  [
    [6, 0],
    [0, 0],
    [3, 1],
  ],
  [
    [0, 0],
    [1, 6],
    [0, 3],
  ],
  [
    [0, 0],
    [4, 4],
    [2, 1],
  ],
];

interface Made {
  readonly step: StepNumber;
  readonly off: number;
  readonly rig?: string | null;
  readonly speed?: number;
  readonly shape?: number;
  readonly stacked?: boolean;
  readonly dials?: 1 | 2;
  readonly loop?: 'none' | 'chain' | 'belt';
  readonly rusted?: boolean;
  readonly job?: string;
  readonly worth?: number;
}

let numbered = 0;
function idea({ step, off, rig = null, speed = 0, shape = 0, stacked = false, ...more }: Made): PoolIdea {
  const { dials = 1, loop = 'none', rusted = false, job = `job ${step}`, worth = 1 } = more;
  const [n, d] = SPEEDS[speed];
  const holes = SHAPES[shape];
  const answer: Piece[] = [{ hole: 2, tier: 0, size: 1 }, ...(stacked ? [{ hole: 2, tier: 1, size: 2 } as Piece] : [])];
  const level = {
    id: `made-${++numbered}`,
    holes,
    dials: Array.from({ length: dials }, () => ({ hole: 1, want: { n, d }, tier: 0, size: 1 })),
    middle: [3, 3],
    tray: { kind: 'parts', sizes: [1] },
    chains: loop === 'none' ? 0 : 1,
    crossed: loop === 'belt',
    rusted: rusted ? [{ hole: 3, tier: 0, size: 1 }] : [],
    toy: null,
    rig: null,
  } as unknown as Level;
  return {
    idea: `idea ${numbered}`,
    step,
    job,
    plates: [
      {
        level,
        answers: [answer],
        carriers: [
          {
            with: { toy: rig ? null : 'bell', rig: rig ? ({ kind: rig } as unknown as RigPlan) : null, middle: [3, 3] },
            off,
            worth,
          },
        ],
      },
    ],
  };
}

const KINDS = ['cakes', 'trains', ...STAGES];

/** A pool with something of everything, and many times what is wanted of it. */
function rich(): PoolIdea[] {
  const out: PoolIdea[] = [];
  const ranges: [StepNumber, number, number][] = [
    [1, 0, 5],
    [2, 1, 15],
    [3, 5, 30],
  ];
  let i = 0;
  for (const [step, lo, hi] of ranges)
    for (let k = 0; k < 240; k++, i++)
      out.push(
        idea({
          step,
          off: lo + ((hi - lo) * (k % 48)) / 47,
          rig: k % 3 ? KINDS[(k * 5) % KINDS.length] : null,
          speed: (k * 7 + (k >> 2)) % 6,
          shape: (k + (k >> 3)) % 4,
          stacked: (k >> 1) % 2 === 0,
          dials: step === 1 && k % 5 === 0 ? 2 : 1,
          loop: step === 1 ? 'none' : step === 2 ? 'chain' : (['none', 'belt', 'chain'] as const)[k % 3],
          rusted: step === 3 && k % 3 === 0,
          job: `job ${step}.${k % 4}`,
        }),
      );
  return out;
}

const names = (steps: readonly (readonly Choice[])[]) => steps.map((s) => s.map((c) => `${c.idea} ${c.kind}`));
const rulesOf = (list: readonly { rule: string }[]) => new Set(list.map((b) => b.rule));
const median = (of: number[]) => {
  const s = [...of].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};

describe('the features a level is told from its neighbours by', () => {
  it('has the shape of its holes and the side the spring is on', () => {
    expect(SHAPES.map((holes) => shapeOf({ holes } as unknown as Level))).toEqual([
      'wide, spring left',
      'wide, spring right',
      'tall, spring middle',
      'square, spring left',
    ]);
  });

  it('counts the holes with a wheel on both tiers, rusted ones among them', () => {
    const [{ plates }] = [idea({ step: 3, off: 1, stacked: true, rusted: true, loop: 'belt', dials: 2 })];
    const f = featured(plates[0].level, plates[0].answers[0]);
    expect([f.stacks, f.dials, f.loop, f.rusted]).toEqual([1, 2, 'belt', true]);
  });
});

describe('sixty chosen from a pool', LONG, () => {
  const pool = rich();
  let kept: ReturnType<typeof choose> | null = null;
  // a tenth of the changes the command tries, which are enough for a pool that has so much of everything
  const FEW = 30_000;
  const chosen = () => (kept ??= choose(pool, 1, FEW));

  it('are three steps of twenty, with no rule broken where there is enough of everything', () => {
    const { steps, broken: list } = chosen();
    expect(steps.map((s) => s.length)).toEqual([20, 20, 20]);
    expect(list).toEqual([]);
  });

  it('are what the plan asks, asked again here without the chooser’s own sums', () => {
    const { steps } = chosen();
    const all = steps.flat();
    expect(new Set(all.map((c) => c.idea)).size).toBe(60);
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < Math.min(all.length, i + 10); j++) expect(all[j].kind).not.toBe(all[i].kind);
    for (const kind of all.map((c) => c.kind)) expect(all.filter((c) => c.kind === kind).length).toBeLessThanOrEqual(4);
    expect(all.filter((c) => c.machine).length).toBeGreaterThanOrEqual(30);
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1].features,
        b = all[i].features;
      const keys = ['speed', 'stacks', 'dials', 'loop', 'rusted', 'shape'] as const;
      expect(keys.filter((k) => a[k] !== b[k]).length).toBeGreaterThanOrEqual(2);
    }
    const ranges = [
      [0, 5],
      [4, 15],
      [10, 30],
    ];
    steps.forEach((step, s) => {
      const offs = step.map((c) => c.off),
        bound = s ? median(steps[s - 1].map((c) => c.off)) : 1;
      for (const o of offs.slice(0, 2)) expect(o).toBeLessThanOrEqual(bound);
      for (const o of offs.slice(2)) {
        expect(o).toBeGreaterThanOrEqual(ranges[s][0]);
        expect(o).toBeLessThanOrEqual(ranges[s][1]);
      }
      expect(Math.max(...offs.slice(-3))).toBe(Math.max(...offs));
      for (let i = 3; i < 20; i++)
        expect(offs[i]).toBeGreaterThanOrEqual(Math.max(...offs.slice(2, i)) - RULES.dips[s]);
      for (const job of step.map((c) => c.job)) expect(step.filter((c) => c.job === job).length).toBeLessThanOrEqual(7);
    });
  });

  it('climb about as a straight line would, where the pool lets them', () => {
    const [least, most] = [
      [0, 4, 10],
      [5, 15, 30],
    ];
    chosen().steps.forEach((step, s) => {
      const off = step.slice(2).map((c, i) => Math.abs(c.off - (least[s] + ((most[s] - least[s]) * i) / 17)));
      expect(off.reduce((a, b) => a + b, 0) / off.length).toBeLessThan((most[s] - least[s]) / 10);
    });
  });

  it('are the same from the same seed, and others from another', () => {
    expect(names(choose(pool, 1, FEW).steps)).toEqual(names(chosen().steps));
    expect(names(choose(pool, 2, FEW).steps)).not.toEqual(names(chosen().steps));
  });

  it('say which rule could not be kept, and by how much, where there is only one machine', () => {
    const one = pool.map((i) => ({
      ...i,
      plates: i.plates.map((p) => ({
        ...p,
        carriers: p.carriers.map((c) =>
          c.with.rig ? { ...c, with: { ...c.with, rig: { kind: 'frog' } as unknown as RigPlan } } : c,
        ),
      })),
    }));
    const { steps, broken: list } = choose(one, 1, FEW);
    const frogs = steps.flat().filter((c) => c.kind === 'frog').length;
    const rules = rulesOf(list);
    expect(rules.has('machines') || rules.has('kind over four')).toBe(true);
    const short = list.find((b) => b.rule === 'machines');
    if (short) expect(short.by).toBe(30 - frogs);
  });

  it('say where a step has too few to fill it, and where none is hard enough', () => {
    const few = [...pool.filter((i) => i.step !== 3), ...pool.filter((i) => i.step === 3).slice(0, 15)];
    const { steps, broken: list } = choose(few, 1, FEW);
    expect(steps[2].length).toBe(15);
    expect(list.find((b) => b.rule === 'count')?.by).toBe(5);
    const easy = pool.map((i) =>
      i.step === 3
        ? { ...i, plates: i.plates.map((p) => ({ ...p, carriers: p.carriers.map((c) => ({ ...c, off: 6 })) })) }
        : i,
    );
    expect(rulesOf(choose(easy, 1, FEW).broken).has('range')).toBe(true);
  });

  it('take the plate with the more to choose between, where the rest is the same', () => {
    const twins = pool.map((i) => {
      const [p] = i.plates;
      const [c] = p.carriers;
      return { ...i, plates: [p, { ...p, level: { ...p.level }, carriers: [{ ...c, worth: 9 }] }] };
    });
    const worths = choose(twins, 1, FEW)
      .steps.flat()
      .map((c) => c.worth);
    expect(worths.filter((w) => w === 9).length).toBeGreaterThanOrEqual(55);
  });
});

describe('a rule that is broken', () => {
  const at = (off: number, more: Partial<Made> = {}) => {
    const i = idea({ step: 1, off, ...more });
    const [p] = i.plates;
    return {
      idea: i.idea,
      job: i.job,
      step: i.step,
      kind: more.rig ?? 'bell',
      machine: !!more.rig,
      off,
      worth: 1,
      features: featured(p.level, p.answers[0]),
      level: p.level,
      answers: p.answers,
    } as Choice;
  };
  const by = (step: Choice[], rule: string) => broken([step], [1]).find((b) => b.rule === rule)?.by;

  it('is told by name and by how much', () => {
    const same = at(1);
    expect(by([same, same], 'idea twice')).toBe(1);
    expect(by([at(1), at(1)], 'neighbours alike')).toBe(2);
    expect(by([at(1), at(1, { speed: 1 })], 'neighbours alike')).toBe(1);
    expect(by([at(1), at(1, { speed: 1, shape: 1 })], 'neighbours alike')).toBeUndefined();
    expect(by([at(1), at(1)], 'kind within ten')).toBe(1);
    expect(by([at(1), at(1), at(1), at(1), at(1), at(1)], 'kind over four')).toBe(2);
    expect(by([at(3), at(1), at(1)], 'opening')).toBe(2);
    expect(by([at(0), at(0), at(7)], 'range')).toBe(2);
    expect(by([at(0), at(0), at(4), at(2)], 'climb')).toBe(1);
    expect(by([at(0), at(0), at(5), at(4.5), at(4.5), at(4.5)], 'hardest at the end')).toBe(0.5);
    expect(by([at(0)], 'count')).toBe(19);
    expect(by([at(0)], 'machines')).toBe(30);
  });
});
