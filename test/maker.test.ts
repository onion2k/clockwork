/** The maker: plates built from their answers, the player that tries them, and what counts as one and the same. */
import { describe, expect, it } from 'vitest';
import { faults, idle } from '../scripts/levels';
import { budget, level, parts } from '../src/chapters/making';
import {
  anyJob,
  carriers,
  idea,
  ideas,
  jobFor,
  judge,
  make,
  PACES,
  playing,
  signature,
  trains,
  written,
  type Job,
  type Made,
  type Train,
} from '../scripts/maker';
import { fraction, readLevel, sameFraction, type Level, type Point } from '../src/level';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import { same, speeds, type Piece } from '../src/train';
import { words, type Telling } from '../src/words';
import { LONG } from './helpers';
import { PLATES } from './plates';

// nothing is built or solved as the file loads: each test does its own, inside itself. And the plates are the tests'
// own, though some were levels once, so that a level can be given a new plate without a test having anything to say
const PLATES_HERE: Record<string, () => Level> = {
  'five-in-hand': () =>
    level(
      'Five in hand',
      [
        [3, 8],
        [2, 2],
        [4, 5],
        [2, 5],
        [6, 8],
        [6, 5],
      ],
      [[1, 1, 2, 0, 2]],
      [4, 5],
      parts(1, 1, 1, 2, 2, 2),
      'carousel',
      { tells: 'Round and round' },
    ),
  'half-and-whole': () =>
    level(
      'Half and whole',
      [
        [4, 8],
        [1, 0],
        [6, 6],
        [0, 8],
        [1, 6],
        [1, 3],
        [4, 0],
        [4, 6],
      ],
      [
        [1, 1, 2, 1, 1],
        [2, 1, 1, 1, 1],
      ],
      [3, 4],
      parts(1, 1, 1, 2, 2),
      'music box',
    ),
  'fair-wind': () =>
    level(
      'Fair wind',
      [
        [4, 0],
        [0, 3],
        [0, 6],
        [2, 6],
        [4, 3],
        [2, 3],
        [4, 6],
      ],
      [[1, -2, 1, 1, 1]],
      [2, 3],
      parts(1, 1, 1, 2, 2, 2),
      'fan',
    ),
  'two-at-once': () =>
    level(
      'Two at once',
      [
        [5, 0],
        [5, 7],
        [2, 5],
        [0, 3],
        [2, 7],
        [5, 3],
        [0, 7],
        [2, 3],
      ],
      [
        [1, -1, 2, 1, 2],
        [2, -1, 1, 1, 1],
      ],
      [3, 4],
      parts(1, 1, 1, 2, 2),
      'fish',
    ),
  // any wheels, and four ways of doing it
  'anything-goes': () =>
    level(
      'Anything goes',
      [
        [0, 8],
        [5, 2],
        [2, 8],
        [2, 6],
        [5, 6],
        [0, 6],
        [6, 8],
      ],
      [[1, 1, 2, 0, 2]],
      [3, 5],
      budget(4, 8),
      'butterfly',
    ),
};
const plate = (id: string) => PLATES_HERE[id]();

/** So many goes at it, which is what a test has in place of a clock. */
const goes = (n: number) => {
  let left = n;
  return () => left-- <= 0;
};

const job = (more: Partial<Job> = {}): Job => anyJob({ wheels: 3, spare: 1, room: 12, ...more });
const made = (j: Job, seed = 1, n = 400): Made[] => make(j, seeded(seed), goes(n));

/** The same pieces, in whatever order. */
const sameSet = (a: readonly Piece[], b: readonly Piece[]) =>
  a.length === b.length && a.every((p) => b.some((q) => same(p, q)));

describe('the trains a tray can make', () => {
  it('each turn the dial at the speed said of it, by arithmetic alone', () => {
    let seen = 0,
      stacked = 0;
    trains(job({ wheels: 2 }), (train) => {
      seen++;
      if (train.nodes.some((n) => n.how === 'stack')) stacked++;
      // two wheels and a dial's, teeth all the way: the one size in the middle of each pair drops out
      if (train.nodes.every((n) => n.how === 'mesh')) {
        const [{ from, size }] = train.dials;
        expect(from).toBe(2);
        expect(sameFraction(train.wants[0], fraction(-1, size))).toBe(true);
      }
    });
    expect(seen).toBeGreaterThan(0);
    expect(stacked).toBeGreaterThan(0);
  });

  it('are only those for a speed there are words for, or the speed that was asked', () => {
    trains(job({ wants: [fraction(-2, 1)] }), (train) => expect(train.wants[0]).toEqual(fraction(-2, 1)));
    let seen = 0;
    trains(job(), ({ wants }) => {
      seen++;
      expect(PACES.some(([n, d]) => Math.abs(wants[0].n) === n && wants[0].d === d)).toBe(true);
    });
    expect(seen).toBeGreaterThan(0);
  });

  it('have one chain where the job has one, with no teeth on either wheel it is round', () => {
    let seen = 0;
    trains(job({ link: 'chain' }), ({ nodes, dials }) => {
      seen++;
      const links = [
        ...nodes.map((n, i) => ({ ...n, to: i + 1 })),
        ...dials.map((d) => ({ ...d, parent: d.from, to: -1 })),
      ];
      const [chain, ...more] = links.filter((l) => l.how === 'link');
      expect(more).toEqual([]);
      for (const l of links.filter((o) => o.how === 'mesh'))
        for (const end of [chain.parent, chain.to]) {
          if (end < 0) continue;
          expect([l.parent, l.to]).not.toContain(end);
        }
    });
    expect(seen).toBeGreaterThan(0);
  });

  it('speaks of no speed the game has no words for', () => {
    for (const [n, d] of PACES)
      for (const way of [1, -1]) {
        const level = { dials: [{ want: fraction(way * n, d) }], rig: null, tells: '' } as unknown as Level;
        const telling = {
          level,
          said: null,
          shown: null,
          solved: false,
          spent: 1,
          locked: false,
          tiered: false,
          offered: null,
          wants: { never: false },
          reading: () => 'still',
        };
        expect(words(telling as unknown as Telling, null)).toMatch(/^Dial: the /);
      }
  });
});

describe('a plate that is made', LONG, () => {
  const kinds: [string, Partial<Job>][] = [
    ['wheels alone', {}],
    ['a chain', { link: 'chain' }],
    ['a belt', { link: 'belt', wheels: 2 }],
    ['a rusted wheel', { rusted: 1 }],
    ['two dials', { goals: 2 }],
  ];

  for (const [name, more] of kinds)
    it(`with ${name} has the answer it was built from, and breaks nothing`, () => {
      const plates = made(job(more));
      expect(plates.length).toBeGreaterThan(0);
      for (const { level, answer } of plates) {
        const all = answers(level);
        expect(all.some((a) => sameSet(a, answer))).toBe(true);
        expect(all.length).toBe(1);
        expect(faults([level], [{ answers: all, random: 0 }])).toEqual([]);
        expect(speeds(level, [])).not.toBe('locked');
      }
    });

  it('is the same from the same seed, and another from another', () => {
    const shapes = (plates: Made[]) => plates.map((p) => p.signature);
    expect(shapes(made(job(), 5))).toEqual(shapes(made(job(), 5)));
    expect(shapes(made(job(), 6))).not.toEqual(shapes(made(job(), 5)));
  });

  it('is refused where it has more answers than are allowed', () => {
    const own = jobFor(plate('anything-goes'));
    expect(own.answers).toBe(4);
    expect(typeof judge(plate('anything-goes'), own)).not.toBe('string');
    expect(judge(plate('anything-goes'), { ...own, answers: 3 })).toBe('answers');
  });

  it('takes a level’s name, toy, tray and speeds where it is for that level', () => {
    const was = plate('five-in-hand');
    const plates = made(jobFor(was), 1, 800);
    expect(plates.length).toBeGreaterThan(0);
    for (const { level } of plates) {
      expect([level.id, level.name, level.toy, level.tells]).toEqual([was.id, was.name, was.toy, was.tells]);
      expect(level.dials.map((d) => d.want)).toEqual(was.dials.map((d) => d.want));
      expect(level.tray.kind).toBe(was.tray.kind);
      expect(level.holes).not.toEqual(was.holes);
    }
  });

  it('is written as a chapter writes a level', () => {
    const [{ level }] = made(job({ link: 'chain' }));
    const text = written(level);
    expect(text).toMatch(/^level\(\n {2}'/);
    expect(text).toContain('parts(');
    expect(text).toContain('CHAIN,\n),');
  });
});

describe('an idea', () => {
  /** A wheel and then another on its shaft, and a dial off that. */
  const train: Train = {
    nodes: [
      { parent: 0, how: 'mesh', size: 2, tier: 0, rusted: false },
      { parent: 1, how: 'stack', size: 1, tier: 1, rusted: false },
    ],
    dials: [{ from: 2, how: 'mesh', size: 2 }],
    wants: [fraction(1, 1)],
  };
  const but = (i: number, more: Partial<Train['nodes'][number]>): Train => ({
    ...train,
    nodes: train.nodes.map((n, k) => (k === i ? { ...n, ...more } : n)),
  });

  it('is the same whatever tier a wheel is on, and however large it is, where it is no less or more', () => {
    expect(idea(but(0, { tier: 1 }), 'none')).toBe(idea(train, 'none'));
    expect(idea(but(0, { size: 3 }), 'none')).toBe(idea(train, 'none'));
    expect(idea({ ...train, dials: [{ ...train.dials[0], size: 3 }] }, 'none')).toBe(idea(train, 'none'));
  });

  it('is another where the joining, the way up or down, the rust, the speed or the loop is another', () => {
    const was = idea(train, 'none');
    expect(idea(but(1, { how: 'mesh' }), 'none')).not.toBe(was);
    expect(idea(but(0, { size: 1 }), 'none')).not.toBe(was);
    expect(idea(but(0, { rusted: true }), 'none')).not.toBe(was);
    expect(idea({ ...train, wants: [fraction(-1, 1)] }, 'none')).not.toBe(was);
    expect(idea({ ...train, dials: [{ ...train.dials[0], how: 'link' }] }, 'none')).not.toBe(was);
    expect(idea(train, 'chain')).not.toBe(idea(train, 'belt'));
    expect(idea(train, 'chain')).not.toBe(was);
  });

  it('is one however its wheels and its dials are numbered', () => {
    const one: Train = {
      nodes: [
        { parent: 0, how: 'mesh', size: 2, tier: 0, rusted: false },
        { parent: 1, how: 'mesh', size: 3, tier: 0, rusted: false },
        { parent: 1, how: 'stack', size: 1, tier: 1, rusted: false },
      ],
      dials: [
        { from: 2, how: 'mesh', size: 1 },
        { from: 3, how: 'mesh', size: 2 },
      ],
      wants: [fraction(1, 1), fraction(-1, 2)],
    };
    const other: Train = {
      nodes: [one.nodes[0], one.nodes[2], one.nodes[1]],
      dials: [
        { from: 2, how: 'mesh', size: 2 },
        { from: 3, how: 'mesh', size: 1 },
      ],
      wants: [fraction(-1, 2), fraction(1, 1)],
    };
    expect(idea(other, 'none')).toBe(idea(one, 'none'));
  });

  it('is listed once, with no train in it that is not of it, none in a row all of one size, and in an order by the seed', () => {
    const listed = ideas(job({ wheels: 3, rusted: 1 }), seeded(1));
    expect(listed.length).toBeGreaterThan(10);
    expect(new Set(listed.map((i) => i.key)).size).toBe(listed.length);
    for (const { key, trains: of } of listed) {
      expect(of.length).toBeGreaterThan(0);
      expect(of.length).toBeLessThanOrEqual(40);
      for (const train of of) {
        expect(idea(train, 'none')).toBe(key);
        expect(train.nodes.filter((n) => n.rusted).length).toBe(1);
        const row = train.nodes.every((n) => n.how === 'mesh') && train.dials.every((d) => d.how === 'mesh');
        expect(row && new Set(train.nodes.map((n) => n.size)).size < 2).toBe(false);
      }
    }
    const keys = (seed: number) => ideas(job({ wheels: 3, rusted: 1 }), seeded(seed)).map((i) => i.key);
    expect(keys(1)).toEqual(listed.map((i) => i.key));
    expect(keys(2)).not.toEqual(keys(1));
    expect([...keys(2)].sort()).toEqual([...keys(1)].sort());
  });

  it('has no more than six plates kept of it', () => {
    const plates = made(job(), 1, 400);
    expect(plates.length).toBeGreaterThan(6);
    const [one] = ideas(job(), seeded(1));
    expect(made(job(), 1, 40).length).toBeLessThanOrEqual(6);
    expect(one.trains.length).toBeGreaterThan(0);
  });
});

describe('what a plate can carry', LONG, () => {
  it('is nothing that the reader, the answers or the gate would refuse, and a machine only for one dial', () => {
    let machines = 0,
      toys = 0;
    for (const j of [job({ wheels: 3, spare: 0 }), job({ wheels: 3, goals: 2 })]) {
      for (const { level, answer } of made(j, 1, 160)) {
        for (const carrier of carriers(level, answer)) {
          const carried = readLevel({ ...level, ...carrier.with });
          if (carried.rig) {
            machines++;
            expect(level.dials.length).toBe(1);
            expect(carried.toy).toBeNull();
          } else toys++;
          const all = answers(carried);
          expect(all.length).toBe(1);
          expect(sameSet(all[0], answer)).toBe(true);
          expect(idle([carried])).toEqual([]);
          expect(faults([carried], [{ answers: all, random: 0 }])).toEqual([]);
        }
      }
    }
    expect(machines).toBeGreaterThan(0);
    expect(toys).toBeGreaterThan(0);
  });
});

describe('a plate with more than the one answer', () => {
  it('carries nothing', () => {
    const level = plate('anything-goes'),
      all = answers(level);
    expect(all.length).toBeGreaterThan(1);
    expect(carriers(level, all[0])).toEqual([]);
  });
});

describe('two plates', () => {
  const plate = (holes: Point[]): Level =>
    ({
      holes,
      dials: [{ hole: 1, want: fraction(1, 1), tier: 0, size: 1 }],
      rusted: [],
      tray: { kind: 'parts', sizes: [2, 1] },
      chains: 0,
      crossed: false,
    }) as unknown as Level;
  const answer: Piece[] = [{ hole: 2, tier: 0, size: 2 }];
  const one = plate([
    [0, 0],
    [6, 0],
    [3, 0],
    [3, 4],
  ]);

  it('count as one where the one is the other turned, mirrored or slid', () => {
    const turned = plate(one.holes.map(([x, y]): Point => [5 - y, x + 2]));
    const mirrored = plate(one.holes.map(([x, y]): Point => [-x, y]));
    expect(signature(turned, answer)).toBe(signature(one, answer));
    expect(signature(mirrored, answer)).toBe(signature(one, answer));
  });

  it('count as two where the shape or the tray is not the same', () => {
    const other = plate(one.holes.map(([x, y], i): Point => (i === 3 ? [x, y + 1] : [x, y])));
    expect(signature(other, answer)).not.toBe(signature(one, answer));
    expect(signature({ ...one, tray: { kind: 'parts', sizes: [2, 2] } }, answer)).not.toBe(signature(one, answer));
  });
});

describe('the pretend player', LONG, () => {
  const LONGEST = ['five-in-hand', 'half-and-whole', 'fair-wind', 'two-at-once'];

  it('finishes every plate that can be solved, within its limit', () => {
    for (const level of [...PLATES, ...Object.values(PLATES_HERE).map((of) => of())])
      expect(playing(level, { plays: 10, seed: 3 }).finished, level.id).toBe(10);
  });

  it('plays the same from the same seed', () => {
    const level = plate('fair-wind');
    expect(playing(level, { plays: 5, seed: 2 })).toEqual(playing(level, { plays: 5, seed: 2 }));
    expect(playing(level, { plays: 5, seed: 2 })).not.toEqual(playing(level, { plays: 5, seed: 4 }));
  });

  it('takes less off, and is told sooner, with the arrows that work back from the dial', () => {
    let off = 0,
      blind = 0,
      told = 0,
      untold = 0;
    for (const id of LONGEST) {
      const level = plate(id);
      const seeing = playing(level, { plays: 40, seed: 1 });
      const unseeing = playing(level, { plays: 40, seed: 1, wanted: false });
      off += seeing.takeBacks;
      blind += unseeing.takeBacks;
      told += seeing.told;
      untold += unseeing.told;
    }
    expect(off).toBeLessThan(blind);
    expect(told).toBeLessThan(untold);
  });
});
