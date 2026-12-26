/** What a drawing machine does: a right wheel keeps to what is painted, a wrong one leaves it, and what is drawn is wiped until it is right. */
import { describe, expect, it } from 'vitest';
import { Drawing, SMUDGED, type Swung } from '../src/drawing';
import { loopsOf, readLevel, type Level, type SlatePlan } from '../src/level';
import { Rig } from '../src/rig';
import { SPRING_SPEED } from '../src/motion';

const DT = 1 / 60;
const flower = { chain: [12, 6], arm: [15, 6], toward: 0, out: 14.3, pens: [{ swing: 9.1, dye: 'white' }] };
const SLATE = { kind: 'slate', scale: 1, at: [3, 6], spring: [12, 12], sponge: 60, cranks: [flower] };
const ROLL = {
  kind: 'roll',
  scale: 1,
  at: [3, 6],
  spring: [12, 8],
  wide: 76,
  tall: 21,
  along: 20,
  pinion: 10,
  cranks: [
    {
      chain: [12, 8],
      arm: [8, 8],
      toward: 90,
      out: -18,
      pens: [
        { swing: 9, dye: 'white' },
        { swing: 4, dye: 'rose', across: true },
      ],
    },
  ],
};
/** A plate of the test's own, with one last wheel or two, and this for its rig. */
function made(rig: object, ...wants: [number, number][]): Level {
  return readLevel({
    id: 'a-drawing',
    name: 'A drawing',
    holes: [
      [0, 0],
      [3, 0],
      [6, 0],
    ],
    dials: wants.map(([n, d], i) => ({ hole: i + 1, want: { n, d }, tier: 0, size: 1 })),
    middle: [3, 4],
    tray: { kind: 'parts', sizes: [1] },
    rig,
  });
}
const refused = (rig: object, why: RegExp, ...wants: [number, number][]) =>
  expect(() => made(rig, ...(wants.length ? wants : ([[1, 1]] as [number, number][])))).toThrow(why);

/** A rig that is stepped as the page does it. */
function run(level: Level) {
  const rig = new Rig();
  rig.opened(level);
  let spring = 0,
    solvedFor = -1;
  const go = (seconds: number, speed: number, { right = false, other = 0, still = false, found = false } = {}) => {
    let rang = 0;
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      if (!still) spring += SPRING_SPEED * DT;
      solvedFor = right ? (found ? Infinity : solvedFor < 0 ? 0 : solvedFor + DT) : -1;
      rig.step(DT, spring, speed, solvedFor, other);
      if (rig.rang) rang++;
    }
    return rang;
  };
  return { rig, drawing: rig.drawing!, go };
}

/** How far each mark that is seen of a crank is from the nearest of what is painted for it, on what is drawn on. */
function offs(drawing: Drawing, crank: Swung): number[] {
  const line = drawing.plan.kind === 'slate' ? 1 : 0,
    painted = crank.plan.pens.map((pen) =>
      Array.from({ length: 3000 }, (_, i) => crank.painted(pen, (i / 3000) * (line ? Math.PI * 2 : crank.again))),
    );
  const out: number[] = [];
  for (let i = 0; i < crank.marks.most; i++) {
    if (drawing.bright(crank, i) !== 1) continue;
    let { [i]: x } = crank.marks.x,
      { [i]: y } = crank.marks.y;
    if (line) {
      // the painting is turned this far
      const [c, s] = [Math.cos(crank.to), Math.sin(crank.to)];
      [x, y] = [x * c + y * s, y * c - x * s];
      out.push(Math.min(...painted[crank.marks.pen[i]].map(([u, v]) => Math.hypot(u - x, v - y))));
    } else {
      x -= crank.to;
      out.push(
        Math.min(
          ...painted[crank.marks.pen[i]].map(([u, v]) => {
            const dx = u - x;
            return Math.hypot(dx - Math.round(dx / crank.again) * crank.again, v - y);
          }),
        ),
      );
    }
  }
  return out;
}
/** What share of the marks that are seen keeps to the painting. */
const kept = (drawing: Drawing, crank = drawing.cranks[0]) => {
  const all = offs(drawing, crank);
  return all.filter((d) => d < 0.9).length / all.length;
};
const seen = (drawing: Drawing, crank = drawing.cranks[0]) =>
  Array.from({ length: crank.marks.most }, (_, i) => i).filter((i) => drawing.bright(crank, i) === 1);
/** The speeds there might be on a plate in place of the right one, as shares of it. */
const WRONG = [0, 0.5, 2, -1, -0.5, -2, 1 / 3, 3, 2 / 3, 1.5, 0.25, 4, -1.5];

describe('the level with a drawing', () => {
  it('is read, and joins up in as many loops as the gearing gives', () => {
    const { rig } = made(SLATE, [1, 1]);
    expect(loopsOf(rig as SlatePlan, (rig as SlatePlan).cranks[0], { n: 1, d: 1 })).toEqual({ n: 5, d: 1 });
    expect((rig as SlatePlan).cranks[0].pens).toEqual([{ swing: 9.1, dye: 'white', across: false }]);
    expect(readLevel(made(ROLL, [-1, 2])).rig).toEqual(made(ROLL, [-1, 2]).rig);
  });
  it('is refused, saying why, where it will not do', () => {
    refused(SLATE, /drawing of 5\/3 loops/, [1, 3]);
    refused({ ...SLATE, spring: [60, 12] }, /drawing of 1\/1 loops/);
    refused(SLATE, /1 cranks, and the level 2 last wheels/, [1, 1], [1, 1]);
    refused({ ...SLATE, at: [3] }, /nowhere/);
    refused({ ...SLATE, sponge: undefined }, /sponge that is nowhere/);
    refused({ ...SLATE, spring: [12, 5] }, /fewer than 6 teeth/);
    const crank = (more: object) => ({ ...SLATE, cranks: [{ ...flower, ...more }] });
    refused(crank({ arm: [15] }), /fewer than 6 teeth/);
    refused(crank({ pens: [] }), /no chalk in it/);
    refused(crank({ pens: [{ swing: 0, dye: 'white' }] }), /at the middle of its crank/);
    refused(crank({ pens: [{ swing: 9, dye: 'puce' }] }), /no colour there is/);
    refused(crank({ out: 17 }), /goes off the slate/);
    refused(crank({ out: NaN }), /crank that is nowhere/);
    refused(crank({ toward: 'left' }), /comes from nowhere/);
    refused({ ...ROLL, tall: 19 }, /goes off the cloth/);
    refused({ ...ROLL, wide: undefined }, /cloth of no size/);
    refused({ ...ROLL, pinion: undefined }, /pinion with no teeth/);
  });
});

describe.each([
  ['a slate', () => made(SLATE, [1, 1]), 1],
  ['a slate drawn on backwards', () => made(SLATE, [-1, 1]), -1],
  ['a cloth', () => made(ROLL, [1, 1]), 1],
  ['a cloth drawn on backwards', () => made(ROLL, [-1, 2]), -0.5],
])('%s', (_, level, want) => {
  it('has a right wheel keep to what is painted, wherever it begins', () => {
    for (const before of [0, 0.37, 1.9, 4.4]) {
      const { drawing, go } = run(level());
      go(before, want * 2.5);
      go(9, want, { right: true });
      const off = offs(drawing, drawing.cranks[0]);
      expect(off.length).toBeGreaterThan(80);
      expect(Math.max(...off)).toBeLessThan(0.35);
      expect(drawing.cranks[0].off(drawing.gone)).toBeLessThan(1e-6);
    }
  });
  it('has a wrong one leave it', () => {
    for (const k of WRONG)
      for (const before of [0, 1.3, 2.6]) {
        const { drawing, go } = run(level());
        go(before, want);
        go(8, want * k);
        expect(kept(drawing), `${k} after ${before}`).toBeLessThan(0.8);
      }
  });
  it('is finished once, is heard once, and all of it is there', () => {
    const { drawing, go } = run(level());
    go(2, want * 2);
    expect(drawing.done).toBe(0);
    expect(go(12, want, { right: true })).toBe(1);
    expect(drawing.done).toBe(1);
    expect(drawing.finished).toBeGreaterThan(1);
    // every place along the painting has a mark by it, in a slate's whole turn or as much of a cloth as is seen
    const [crank] = drawing.cranks,
      at = seen(drawing);
    for (let i = 0; i < 200; i++) {
      const by = i / 200,
        [pen] = crank.plan.pens;
      let place: readonly [number, number];
      if (drawing.round) {
        const [x, y] = crank.painted(pen, by * Math.PI * 2),
          [c, s] = [Math.cos(crank.to), Math.sin(crank.to)];
        place = [x * c - y * s, x * s + y * c];
      } else {
        const [x, y] = crank.painted(pen, drawing.gone - by * (drawing.seen - 10) + crank.to - crank.axle[0]);
        place = [x + crank.to, y];
      }
      expect(
        Math.min(...at.map((k) => Math.hypot(crank.marks.x[k] - place[0], crank.marks.y[k] - place[1]))),
      ).toBeLessThan(0.9);
    }
    // and what the wrong wheel drew is gone
    expect(new Set(at.map((k) => crank.marks.line[k])).size).toBe(1);
  });
  it('is there at once, and is not heard, on a plate that is found right', () => {
    const { drawing, go } = run(level());
    expect(go(1, want, { right: true, found: true })).toBe(0);
    expect(drawing.done).toBe(1);
    expect(seen(drawing).length).toBeGreaterThan(80);
    expect(kept(drawing)).toBe(1);
  });
  it('stands as it is while the train is locked', () => {
    const { drawing, go } = run(level());
    go(3, want);
    const { gone } = drawing,
      at = seen(drawing).length;
    go(2, 0, { still: true });
    expect([drawing.gone, seen(drawing).length]).toEqual([gone, at]);
  });
  it('is drawn the same however long the frames are', () => {
    const [one, two] = [run(level()), run(level())];
    one.go(4, want);
    two.go(4, want);
    expect(one.drawing.cranks[0].marks).toEqual(two.drawing.cranks[0].marks);
  });
  it('never has more marks than it has room for, however fast the wheel is', () => {
    const { drawing, go } = run(level());
    go(20, want * 12);
    const { marks } = drawing.cranks[0];
    expect(marks.most).toBeLessThanOrEqual(900);
    expect(seen(drawing).length).toBeLessThanOrEqual(marks.most);
    for (const list of [marks.x, marks.y, marks.along]) for (const v of list) expect(Number.isFinite(v)).toBe(true);
    for (const v of marks.long) expect(v).toBeLessThan(2.4);
  });
});

describe('the sponge', () => {
  it('wipes the slate as it goes by, and is lifted off a drawing that is right', () => {
    const { drawing, go } = run(made(SLATE, [1, 1]));
    go(20, 1);
    const [{ marks }] = drawing.cranks;
    // nothing is left between the sponge and the way the chalk comes, but where a loop reaches past it
    const past = seen(drawing).map((i) => {
      const a = Math.atan2(marks.y[i], marks.x[i]) - drawing.gone - Math.PI / 3;
      return ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    });
    const early = drawing.gone - Math.PI * 2;
    seen(drawing).forEach((i) => expect(marks.ends[i] - Math.PI * 2).toBeGreaterThan(early));
    expect(Math.max(...past)).toBeLessThan(Math.PI * 2);
    expect(drawing.lifted).toBe(0);
    go(9, 1, { right: true });
    expect(drawing.lifted).toBeGreaterThan(0.99);
    go(3, 0.5);
    expect(drawing.lifted).toBeLessThan(0.01);
    expect(drawing.done).toBe(0);
  });
  it('leaves what a wheel that has been changed drew to fade', () => {
    const { drawing, go } = run(made(SLATE, [1, 1]));
    go(3, 2);
    const [crank] = drawing.cranks,
      was = seen(drawing);
    go(SMUDGED / 2, 1);
    for (const i of was) expect(drawing.bright(crank, i)).toBeLessThan(0.5);
    expect(was.some((i) => drawing.bright(crank, i) > 0.1)).toBe(true);
    go(SMUDGED, 1);
    expect(was.every((i) => crank.marks.line[i] !== crank.line - 1 || drawing.bright(crank, i) === 0)).toBe(true);
  });
});

describe('two chalks', () => {
  const inner = { chain: [12, 6], arm: [15, 6], toward: -40, out: 6.8, pens: [{ swing: 4.7, dye: 'lemon' }] };
  const both = () => made({ ...SLATE, cranks: [flower, inner] }, [1, 1], [-1, 1]);
  it('are each right or wrong by themselves', () => {
    const { drawing, go } = run(both()),
      [a, b] = drawing.cranks;
    go(8, 1, { other: 1 });
    expect(kept(drawing, a)).toBe(1);
    expect(kept(drawing, b)).toBeLessThan(0.8);
    expect(drawing.done).toBe(0);
    // the one that is changed begins again, and the other goes on with its own
    const line = a.line;
    go(8, 1, { other: -1 });
    expect(a.line).toBe(line);
    expect(kept(drawing, a)).toBe(1);
    expect(kept(drawing, b)).toBe(1);
  });
  it('are done together', () => {
    const { drawing, go } = run(both());
    go(2, 1, { other: 0.5 });
    expect(go(12, 1, { other: -1, right: true })).toBe(1);
    expect(drawing.cranks.map((c) => kept(drawing, c))).toEqual([1, 1]);
  });
});
