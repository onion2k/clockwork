/** What a drawing machine does: a right wheel keeps to what is painted, a wrong one leaves it, and what is drawn is wiped until it is right. */
import { describe, expect, it } from 'vitest';
import { Drawing, likeness, SMUDGED, type Swung } from '../src/drawing';
import {
  bedTurns,
  fineR,
  holdOf,
  isDrawn,
  isHalt,
  isTrio,
  isTurner,
  loopsOf,
  onEasel,
  readLevel,
  SLATE as SIZE,
  type Level,
  type RollPlan,
  type SlatePlan,
} from '../src/level';
import { LEVELS } from '../src/levels';
import { Rig } from '../src/rig';
import { SPRING_SPEED } from '../src/motion';
import { fromLine } from '../src/room';
import { inTheWay } from '../src/seat';
import { EASEL } from '../src/view';
import { inWell } from '../src/well';

const DT = 1 / 60;
const flower = { chain: [12, 6], arm: [15, 6], toward: 0, out: 14.3, pens: [{ swing: 9.1, dye: 'white' }] };
/** Turned by its rim, three times for one of the wheel that has hold of it, and with another between them so as to go as the spring does. */
const HOLD = { teeth: 24, toward: 180, by: 90 };
const SLATE = { kind: 'slate', scale: 1, at: [3, 6], spring: [24, 8], rim: HOLD, sponge: 60, cranks: [flower] };
/** The same without the one between, so that the slate goes the other way round. */
const OTHER_WAY = { ...SLATE, rim: { teeth: 24, toward: 180 } };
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
/** A bed of sand, with a stone in two of the gaps between the petals that the right rake makes. */
const gap = (i: number, out = 17.6): [number, number] => [
  out * Math.cos(((i + 0.5) / 5) * Math.PI * 2),
  out * Math.sin(((i + 0.5) / 5) * Math.PI * 2),
];
/** Stones as they are written here: where, and how far they reach. */
const stood = (...stones: number[][]) => stones.map(([x, y, r]) => ({ x, y, r }));
const RAKES = [{ ...flower, rakes: [{ swing: 7.6, wide: 4.6 }] }];
const SAND = {
  ...SLATE,
  made: 'sand',
  cranks: RAKES,
  garden: {
    stones: stood([...gap(0), 2.6], [...gap(2), 2.2]),
    middle: 'lantern',
  },
};
/** The same for a bed that goes by. */
const LONG_BED = {
  ...ROLL,
  tall: 30,
  made: 'sand',
  cranks: [{ ...ROLL.cranks[0], rakes: [{ swing: 9, wide: 4 }] }],
  garden: { stones: stood() },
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
    expect((rig as SlatePlan).cranks[0].pens).toEqual([{ swing: 9.1, dye: 'white', across: false, wide: 0 }]);
    const { rig: roll } = made(ROLL, [-1, 2]);
    expect(readLevel(made(ROLL, [-1, 2])).rig).toEqual(roll);
    expect((roll as RollPlan).cranks[0].pens.map((pen) => pen.across)).toEqual([false, true]);
    // both of a slate's wheels, and all of a crank's, may have as few teeth as six
    const few = { ...SLATE, spring: [18, 6], cranks: [{ ...flower, chain: [6, 6], arm: [30, 6] }] };
    expect((made(few, [1, 1]).rig as SlatePlan).cranks[0].chain).toEqual([6, 6]);
  });
  it('is refused, saying why, where it will not do', () => {
    refused(SLATE, /drawing of 5\/3 loops/, [1, 3]);
    refused({ ...SLATE, spring: [120, 8] }, /drawing of 1\/1 loops/);
    refused({ ...SLATE, rim: undefined }, /nothing to turn it by its rim/);
    refused({ ...SLATE, rim: { teeth: 11, toward: 0 } }, /nothing to turn it by its rim/);
    refused({ ...SLATE, rim: { teeth: 12.5, toward: 0 } }, /nothing to turn it by its rim/);
    refused({ ...SLATE, rim: { teeth: 24 } }, /turned from nowhere/);
    refused({ ...SLATE, rim: { ...HOLD, by: 'up' } }, /turned from nowhere/);
    // the chain's own wheel has to be clear of the slate, and so has all but one of those that turn it
    refused({ ...OTHER_WAY, spring: [60, 20] }, /over the chain that turns it/);
    refused({ ...SLATE, rim: { ...HOLD, by: 10 } }, /over the chain that turns it/);
    refused({ ...SLATE, rim: { teeth: 40, toward: 0, by: 110 } }, /two wheels have hold of/, [3, 5]);
    refused(SLATE, /1 cranks, and the level 2 last wheels/, [1, 1], [1, 1]);
    for (const at of [[3], [3, 6, 1], ['x', 6], [3, NaN], ['x', 'y'], undefined])
      refused({ ...SLATE, at }, /its rig is a drawing that is nowhere/);
    for (const spring of [[24], [24, 8, 8], [24.5, 8], [24, 8.5], [5, 8], [24, 5], undefined])
      refused({ ...SLATE, spring }, /fewer than 6 teeth, or not a whole number/);
    refused({ ...SLATE, sponge: undefined }, /sponge that is nowhere/);
    refused({ ...SLATE, spring: [12, 5] }, /fewer than 6 teeth/);
    const crank = (more: object) => ({ ...SLATE, cranks: [{ ...flower, ...more }] });
    refused(crank({ arm: [15] }), /fewer than 6 teeth/);
    refused(crank({ pens: [] }), /no chalk in it/);
    refused(crank({ pens: [{ swing: 0, dye: 'white' }] }), /at the middle of its crank/);
    refused(crank({ pens: [{ swing: '9', dye: 'white' }] }), /at the middle of its crank/);
    refused(crank({ pens: [{ swing: 9, dye: 'puce' }] }), /no colour there is/);
    refused(crank({ out: 17 }), /goes off the slate/);
    refused(crank({ out: NaN }), /crank that is nowhere/);
    refused(crank({ toward: 'left' }), /comes from nowhere/);
    refused({ ...ROLL, tall: 19 }, /goes off the cloth/);
    // just as far as its edge will do
    expect((made({ ...ROLL, tall: 20 }, [1, 1]).rig as RollPlan).tall).toBe(20);
    refused({ ...ROLL, tall: undefined }, /cloth of no size/);
    refused({ ...ROLL, along: undefined }, /pinion that is nowhere/);
    refused({ ...ROLL, wide: undefined }, /cloth of no size/);
    refused({ ...ROLL, pinion: undefined }, /pinion with no teeth/);
  });
  it('has its place on the easel where it is said to be on one, whatever its plate’s middle is, and on the plate where it is not', () => {
    const { at, ...nowhere } = SLATE;
    expect((made(SLATE, [1, 1]).rig as SlatePlan).easel).toBe(false);
    expect((made(SLATE, [1, 1]).rig as SlatePlan).at).toEqual(at);
    for (const rig of [
      { ...nowhere, easel: true },
      { ...SLATE, easel: true },
    ]) {
      const level = made(rig, [1, 1]),
        plan = level.rig as SlatePlan,
        [x, y] = inWell(level, plan.at);
      expect(onEasel(level)).toBe(true);
      expect(x).toBeCloseTo(EASEL.x, 9);
      expect(y).toBeCloseTo(EASEL.y, 9);
      expect(readLevel(level)).toEqual(level);
    }
    expect(onEasel(made(SLATE, [1, 1]))).toBe(false);
    expect(onEasel({ ...made(SLATE, [1, 1]), rig: null })).toBe(false);
    expect(
      LEVELS.filter(({ rig }) => rig && !isDrawn(rig) && !isHalt(rig) && !isTrio(rig) && !isTurner(rig)).some(onEasel),
    ).toBe(false);
    refused({ ...nowhere, easel: false }, /its rig is a drawing that is nowhere/);
    refused({ ...SLATE, easel: 'yes' }, /neither on an easel nor off one/);
  });
  it('is refused for one crank or one chalk of two that will not do', () => {
    const two = [
      [1, 1],
      [1, 1],
    ] as [number, number][];
    refused({ ...SLATE, cranks: [flower, { ...flower, out: 17 }] }, /goes off the slate/, ...two);
    const off = { swing: 12, dye: 'rose' };
    refused({ ...SLATE, cranks: [{ ...flower, pens: [...flower.pens, off] }] }, /goes off the slate/);
    const [crank] = ROLL.cranks;
    refused({ ...ROLL, cranks: [crank, { ...crank, pens: [off] }] }, /goes off the cloth/, ...two);
  });
  it('may have as few as two loops, and be turned by a wheel of as few as twelve teeth', () => {
    const plan = made({ ...SLATE, spring: [60, 8] }, [1, 1]).rig as SlatePlan;
    expect(loopsOf(plan, plan.cranks[0], { n: 1, d: 1 })).toEqual({ n: 2, d: 1 });
    // with the other of the two straight out past it, for its chain to be clear of the slate
    const few = made({ ...SLATE, rim: { teeth: 12, toward: 180, by: 180 } }, [1, 1]).rig as SlatePlan;
    expect(few.rim.teeth).toBe(12);
  });
});

describe('what turns a slate', () => {
  const plan = (rig: object, want = 1) => made(rig, [want, 1]).rig as SlatePlan;
  it('has hold of it by the teeth round its rim, which are as fine as its own', () => {
    for (const rig of [SLATE, OTHER_WAY]) {
      const [[x, y]] = holdOf(plan(rig));
      // as far out as the two of them come to, to the left, where it was told
      expect(x).toBeCloseTo(-(fineR(SIZE.teeth) + fineR(24)), 9);
      expect(y).toBeCloseTo(0, 9);
    }
    // the ends of its teeth are the edge of the hoop, one tooth's height over the middle of them
    expect(SIZE.hoop - fineR(SIZE.teeth)).toBeCloseTo((2 * fineR(SIZE.teeth)) / SIZE.teeth, 9);
    expect(fineR(48)).toBeCloseTo(2 * fineR(24), 9);
  });
  it('is the chain’s own wheel, or has that beside it', () => {
    const [held, driven] = holdOf(plan(OTHER_WAY));
    expect(driven).toEqual(held);
    const [one, two] = holdOf(plan(SLATE));
    expect([two[0] - one[0], two[1] - one[1]].map((v) => Number(v.toFixed(9)))).toEqual([
      0,
      Number((2 * fineR(24)).toFixed(9)),
    ]);
  });
  it('takes it round as the spring goes where there are two, and the other way where there is one', () => {
    expect(bedTurns(plan(SLATE))).toBeCloseTo(1, 9);
    expect(bedTurns(plan(OTHER_WAY))).toBeCloseTo(-1, 9);
    expect(loopsOf(plan(OTHER_WAY), plan(OTHER_WAY).cranks[0], { n: 1, d: 1 })).toEqual({ n: -5, d: 1 });
    const [as, against] = [run(made(SLATE, [1, 1])), run(made(OTHER_WAY, [1, 1]))];
    as.go(1, 1);
    against.go(1, 1);
    expect(as.drawing.at).toBeCloseTo(Math.abs(as.drawing.gone), 9);
    expect(against.drawing.at).toBeCloseTo(-against.drawing.gone, 9);
  });
});

describe('a bed of sand', () => {
  const [stone] = SAND.garden.stones;

  it('is read with its rakes for its chalks, and its stones, and is a slate again by a word', () => {
    const sand = made(SAND, [1, 1]).rig as SlatePlan;
    expect(sand.cranks[0].pens).toEqual([{ swing: 7.6, dye: 'white', across: false, wide: 4.6 }]);
    expect(sand.garden!.middle).toBe('lantern');
    expect(sand.garden!.stones[1]).toEqual({ x: gap(2)[0], y: gap(2)[1], r: 2.2 });
    // and what was read can be read again
    expect(made(sand, [1, 1]).rig).toEqual(sand);
    const slate = made({ ...SAND, made: 'chalk' }, [1, 1]).rig as SlatePlan;
    expect(slate.garden).toBe(null);
    expect(slate.cranks[0].pens).toEqual([{ swing: 9.1, dye: 'white', across: false, wide: 0 }]);
    expect((made({ ...SAND, garden: {} }, [1, 1]).rig as SlatePlan).garden).toEqual({
      stones: [],
      middle: 'none',
      reach: 3.1,
      guide: 'pressed',
    });
  });

  it('is refused by name where it is no garden there could be', () => {
    const rakes = (...rakes: object[]) => ({ ...SAND, cranks: [{ ...flower, rakes }] }),
      garden = (garden: object) => ({ ...SAND, garden });
    refused({ ...SAND, made: 'mud' }, /neither a slate nor sand/);
    refused(rakes(), /no rake on it/);
    refused(rakes({ swing: 7, wide: 0.5 }), /a rake of no width/);
    refused(rakes({ swing: 7 }), /a rake of no width/);
    refused({ ...SLATE, cranks: [{ ...flower, pens: [{ swing: 9, dye: 'white', wide: 2 }] }] }, /chalk with one/);
    // it is the whole of the rake that is to be on the sand, and not the middle of it
    refused(rakes({ swing: 9.1, wide: 4.6 }), /goes off the slate/);
    refused({ ...LONG_BED, cranks: [{ ...ROLL.cranks[0], rakes: [{ swing: 13, wide: 4 }] }] }, /goes off the cloth/);
    refused(garden({ stones: stood([1, 2]) }), /a stone that is nowhere/);
    refused(garden({ stones: stood([1, NaN, 2]) }), /a stone that is nowhere/);
    refused(garden({ stones: stood([1, 2, 0]) }), /a stone that is nowhere/);
    refused(garden({ stones: [], middle: 'tree', reach: 0 }), /something of no size/);
    refused(garden({ stones: [], middle: 'tree', reach: '3' }), /something of no size/);
    refused(garden({ stones: [], middle: 'gnome' }), /nothing there is in the middle/);
  });

  it('keeps what is pressed in it where the stones are, and brings the rake round to that', () => {
    for (const before of [0.4, 1.7, 3.1]) {
      const { drawing, go } = run(made(SAND, [1, 1])),
        [crank] = drawing.cranks,
        [rake] = crank.plan.pens;
      go(before, 2.5);
      go(DT, 1);
      // it is lifted for as long as that takes, and leaves nothing
      const line = crank.line;
      expect(crank.up(rake, drawing.at)).toBeGreaterThan(0.9);
      let took = 0;
      for (; crank.slip && took < 5; took += DT) {
        expect(seen(drawing).some((i) => crank.marks.line[i] === line)).toBe(false);
        const left = crank.slip;
        go(DT, 1);
        // straight there, and never past it and back
        expect(crank.slip / left).toBeGreaterThanOrEqual(0);
        expect(crank.slip / left).toBeLessThan(1);
      }
      expect(took).toBeGreaterThan(0.2);
      expect(took).toBeLessThan(1);
      go(6, 1);
      expect([crank.laid, crank.to]).toEqual([0, 0]);
      expect(crank.off(drawing.at)).toBeLessThan(1e-6);
      expect(crank.up(rake, drawing.at)).toBe(0);
      const off = offs(drawing, crank);
      expect(off.length).toBeGreaterThan(80);
      expect(Math.max(...off)).toBeLessThan(0.35);
    }
  });

  it('has a rake that nothing turns stand where it is', () => {
    const { drawing, go } = run(made(SAND, [1, 1])),
      [crank] = drawing.cranks;
    go(1.3, 1);
    const at = crank.angle;
    go(2, 0);
    expect([crank.angle, crank.slip]).toEqual([at, 0]);
    expect(seen(drawing).length).toBeGreaterThan(10);
  });

  it('has a wrong rake lifted over a stone, which leaves nothing under it, and the right one never', () => {
    for (const [speed, met] of [
      [1, false],
      [0, true],
      [2, true],
      [-1, true],
    ] as const) {
      const { drawing, go } = run(made(SAND, [1, 1])),
        [crank] = drawing.cranks,
        [rake] = crank.plan.pens;
      let most = 0;
      go(1.5, speed);
      for (let t = 0; t < 9; t += DT) {
        go(DT, speed);
        most = Math.max(most, crank.up(rake, drawing.at));
      }
      expect(most, `${speed}`).toBeLessThanOrEqual(1);
      expect(most === 0, `${speed}`).toBe(!met);
      const { x, y, r } = stone;
      const nearest = Math.min(
        ...seen(drawing).map((i) => Math.hypot(crank.marks.x[i] - x, crank.marks.y[i] - y) - r - rake.wide / 2),
      );
      // half a mark is over the edge of where it was lifted
      expect(nearest, `${speed}`).toBeGreaterThan(-0.6);
      // and it was near enough for that to say something
      if (met) expect(nearest, `${speed}`).toBeLessThan(1);
    }
  });

  it('has every mark of a drawing that is to stay, however long its rake was coming round', () => {
    for (const before of [0.4, 1.1, 2.9]) {
      const { drawing, go } = run(made(SAND, [1, 1]));
      go(before, -2.5);
      go(DT, 1, { right: true });
      expect(drawing.cranks[0].slip).not.toBe(0);
      for (; drawing.cranks[0].slip; go(DT, 1, { right: true })) expect(drawing.done).toBe(0);
      expect(go(12, 1, { right: true })).toBe(1);
      expect([drawing.done, drawing.lifted > 0.99]).toEqual([1, true]);
      const [crank] = drawing.cranks,
        [rake] = crank.plan.pens,
        { marks } = crank,
        at = seen(drawing);
      for (let i = 0; i < 200; i++) {
        const [x, y] = crank.painted(rake, (i / 200) * Math.PI * 2);
        expect(Math.min(...at.map((j) => Math.hypot(marks.x[j] - x, marks.y[j] - y)))).toBeLessThan(1);
      }
    }
  });

  it('is raked already where the plate is found right, wherever its arm comes in from', () => {
    for (const toward of [0, 60, 200]) {
      const { drawing, go } = run(made({ ...SAND, cranks: [{ ...RAKES[0], toward }] }, [1, 1]));
      go(DT, 1, { right: true, found: true });
      expect([drawing.done, drawing.cranks[0].slip], `${toward}`).toEqual([1, 0]);
      expect(Math.max(...offs(drawing, drawing.cranks[0])), `${toward}`).toBeLessThan(0.35);
    }
  });

  it('has a rake point the way it goes over the sand, whichever way that is', () => {
    for (const [bed, speed] of [
      [SAND, 1],
      [SAND, -1],
      [LONG_BED, 1],
      [LONG_BED, -2],
    ] as const) {
      const { drawing, go } = run(made(bed, [1, 1])),
        [crank] = drawing.cranks,
        [rake] = crank.plan.pens;
      go(2, speed);
      let [all, of, before] = [0, 0, NaN];
      const round = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
      for (let t = 0; t < 8; t += DT) {
        const [x0, y0] = crank.tip(rake, drawing.at, crank.angle);
        go(DT, speed);
        const [x1, y1] = crank.tip(rake, drawing.at, crank.angle),
          // the way it is drawn there, seen from where the machine stands
          way = Math.atan2(y1 - y0, x1 - x0) - (drawing.round ? drawing.at : 0),
          by = round(crank.ways[0] - way),
          turned = round(way - before);
        all += Math.abs(by);
        of++;
        // it is behind as that turns, and never swings on past it
        if (Math.abs(turned) > 0.02) expect(by * Math.sign(turned), `${bed === SAND} ${speed}`).toBeLessThan(0.03);
        before = way;
      }
      // it hangs by a pin, and so comes round a little after, and more than that only where a loop is as small as it is
      expect(all / of, `${bed === SAND} ${speed}`).toBeLessThan(0.25);
    }
  });

  it('may go by, with the same stones in it again and again', () => {
    const level = made({ ...LONG_BED, garden: { stones: stood([4, 0, 1]) } }, [1, 1]),
      { drawing, go } = run(level),
      [crank] = drawing.cranks,
      [rake] = crank.plan.pens;
    const met = () => {
      let times = 0,
        was = 0;
      for (let t = 0; t < 26; t += DT) {
        go(DT, 0);
        const up = crank.up(rake, drawing.at);
        if (up > 0 && was === 0) times++;
        was = up;
      }
      return times;
    };
    // put across the middle of the bed, where a stone goes under it
    crank.angle = 0;
    expect(met()).toBeGreaterThan(1);
    // and it is lifted for the stones where they are, a little at a time as it comes to one
    let half = 0;
    for (let t = 0; t < 26; t += DT) {
      go(DT, 0);
      const [x, y] = crank.tip(rake, drawing.at, crank.angle),
        off = x - 4 - Math.round((x - 4) / crank.stones) * crank.stones,
        // how far the edge of the one is over the edge of the other
        over = 1 + rake.wide / 2 - Math.hypot(off, y),
        up = crank.up(rake, drawing.at);
      if (over <= 0) expect(up).toBe(0);
      if (over > 1.4) expect(up).toBe(1);
      if (Math.abs(over - 0.7) < 0.15) {
        half++;
        expect(Math.abs(up - 0.5)).toBeLessThan(0.15);
      }
    }
    expect(half).toBeGreaterThan(1);
  });

  it('is told of by name where a stone is in the way of the right rake, over the edge, or in another', () => {
    const wrong = (stones: number[][], middle = 'none') => {
      const level = made({ ...SAND, garden: { stones: stood(...stones), middle } }, [1, 1]);
      return inTheWay(level.rig as SlatePlan, level);
    };
    const sand = made(SAND, [1, 1]);
    expect(inTheWay(sand.rig as SlatePlan, sand)).toEqual([]);
    const petal = [20, 0, 1],
      where = [...gap(0), 2.6];
    expect(wrong([where, petal])).toEqual([expect.stringMatching(/short of clearing stone 1/)]);
    // it is the edge of the rake that has to go by, and not its middle
    expect(wrong([[...gap(0), 5.3]])).toEqual([
      expect.stringMatching(/^the right rake is \d\.\d short of clearing stone 0/),
    ]);
    expect(wrong([[...gap(0, 23), 2.6]])).toEqual(['stone 0 is over the edge of the sand']);
    expect(wrong([where, [where[0] - 1, where[1], 1]])).toEqual(['stone 1 runs into stone 0']);
    const large = made({ ...SAND, garden: { stones: [], middle: 'tree', reach: 4.6 } }, [1, 1]);
    expect(inTheWay(large.rig as SlatePlan, large)).toEqual([expect.stringMatching(/short of clearing the tree/)]);
    // round a long bed they come again, and may be in each other from one time to the next
    const { stones: again } = new Drawing(made(LONG_BED, [1, 1]).rig as RollPlan, made(LONG_BED, [1, 1])).cranks[0],
      twice = made({ ...LONG_BED, garden: { stones: stood([0, -11, 1], [again - 1, -11, 1]) } }, [1, 1]); // prettier-ignore
    expect(inTheWay(twice.rig as RollPlan, twice)).toContain('stone 1 runs into stone 0');
    expect(wrong([[2, 0, 1]], 'lantern')).toEqual(['the lantern runs into stone 0']);
    const long = made({ ...LONG_BED, garden: { stones: stood([0, 14, 1]) } }, [1, 1]);
    expect(inTheWay(long.rig as RollPlan, long)).toContain('stone 0 is over the edge of the sand');
    const slate = made(SLATE, [1, 1]);
    expect(inTheWay(slate.rig as SlatePlan, slate)).toEqual([]);
  });

  it('is told of all the way round, by how much a stone is in the way', () => {
    // in the middle of where the rake goes, it is short by all of the stone and half of the rake, and what there is to be between
    const sand = made(SAND, [1, 1]),
      [crank] = new Drawing(sand.rig as SlatePlan, sand).cranks;
    for (const at of [0.7, 2.4, 4.5, 6]) {
      const [x, y] = crank.painted(crank.plan.pens[0], at),
        level = made({ ...SAND, garden: { stones: stood([x, y, 1]) } }, [1, 1]);
      expect(inTheWay(level.rig as SlatePlan, level)).toContainEqual(
        expect.stringMatching(/^the right rake is 3\.[56] short of clearing stone 0$/),
      );
    }
  });

  it('is told of along a long bed however far off a stone is put, for it comes round again', () => {
    const bare = made(LONG_BED, [1, 1]),
      [crank] = new Drawing(bare.rig as RollPlan, bare).cranks,
      told = (x: number, y: number) => {
        const level = made({ ...LONG_BED, garden: { stones: stood([x, y, 1]) } }, [1, 1]);
        return inTheWay(level.rig as RollPlan, level);
      },
      quarter = crank.again / 4;
    for (const round of [0, 1, -1, 2, -3]) {
      const on = round * crank.stones;
      expect(told(on - quarter, 9)).toEqual([]);
      expect(told(on + quarter, 9)).toEqual(['the right rake is 3.3 short of clearing stone 0']);
      expect(told(on - quarter, -9)).toEqual(['the right rake is 3.3 short of clearing stone 0']);
      expect(told(on + quarter, -9)).toEqual([]);
    }
  });
});

describe.each([
  ['a slate', () => made(SLATE, [1, 1]), 1],
  ['a slate drawn on backwards', () => made(SLATE, [-1, 1]), -1],
  ['a slate that goes the other way', () => made(OTHER_WAY, [1, 1]), 1],
  ['a slate that goes the other way, drawn on backwards', () => made(OTHER_WAY, [-1, 1]), -1],
  ['a cloth', () => made(ROLL, [1, 1]), 1],
  ['a cloth drawn on backwards', () => made(ROLL, [-1, 2]), -0.5],
  ['a cloth drawn on at more than the spring’s pace', () => made(ROLL, [3, 2]), 1.5],
])('%s', (_, level, want) => {
  it('has a right wheel keep to what is painted, wherever it begins', () => {
    for (const before of [0, 0.37, 1.9, 4.4]) {
      const { drawing, go } = run(level());
      go(before, want * 2.5);
      go(9, want, { right: true });
      const off = offs(drawing, drawing.cranks[0]);
      expect(off.length).toBeGreaterThan(80);
      expect(Math.max(...off)).toBeLessThan(0.35);
      expect(drawing.cranks[0].off(drawing.at)).toBeLessThan(1e-6);
    }
  });
  it('has a wrong one leave it', () => {
    for (const k of WRONG)
      for (const before of [0, 1.3, 2.6]) {
        const { drawing, go } = run(level());
        go(before, want);
        go(8, want * k);
        // a ring can be as near as this to the outsides of the loops, and leaves the most of them bare: see `likeness`
        expect(kept(drawing), `${k} after ${before}`).toBeLessThan(k ? 0.8 : 0.85);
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
      if (drawing.plan.kind === 'slate') {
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
    expect(marks.most).toBeLessThanOrEqual(2400);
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
      const a = Math.atan2(marks.y[i], marks.x[i]) - drawing.at - Math.PI / 3;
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
  it('wipes a slate that goes the other way as that comes round to it, and not a mark of it before', () => {
    const { drawing, go } = run(made(OTHER_WAY, [1, 1]));
    go(20, 1);
    const [{ marks }] = drawing.cranks;
    for (const i of seen(drawing)) {
      // it has this far to go yet, the way the slate goes, to where the sponge is
      const a = Math.atan2(marks.y[i], marks.x[i]) - drawing.at - Math.PI / 3,
        left = marks.ends[i] - drawing.gone;
      expect(left).toBeGreaterThan(0);
      expect(left).toBeLessThan(Math.PI * 2);
      // the way it lies is of the middle of a mark, and when it is wiped is of the end of it
      expect(Math.cos(left + a)).toBeGreaterThan(0.99);
    }
    expect(seen(drawing).length).toBeGreaterThan(60);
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

describe('a line of chalk', () => {
  const TURN = Math.PI * 2;
  it('is of marks that lie the way it goes, end to end, and none longer than it is to be', () => {
    for (const rig of [SLATE, OTHER_WAY, ROLL]) {
      const { drawing, go } = run(made(rig, [1, 1]));
      go(5, 1, { right: true });
      const [{ marks }] = drawing.cranks,
        ends = (i: number, way: number) => {
          const half = (way * marks.long[i]) / 2;
          return [marks.x[i] + half * Math.cos(marks.along[i]), marks.y[i] + half * Math.sin(marks.along[i])];
        },
        pens = drawing.plan.cranks[0].pens.length,
        at = seen(drawing).filter((i) => marks.pen[i] === 0);
      expect(at.length).toBeGreaterThan(60);
      let joined = 0;
      at.slice(1).forEach((i, k) => {
        const [x, y] = ends(at[k], 1),
          [u, v] = ends(i, -1);
        if (Math.hypot(u - x, v - y) < 1e-9) joined++;
      });
      // all of them but where the ring they are kept in comes round, and where the two pens take turns
      expect(joined).toBeGreaterThan((at.length - 2) / pens);
      for (const i of at) expect(marks.long[i]).toBeLessThan(1.2);
    }
  });
  it('has the room for all of the right drawing, and not for many times that', () => {
    for (const rig of [SLATE, OTHER_WAY]) {
      const { drawing, go } = run(made(rig, [1, 1]));
      go(12, 1, { right: true });
      const [{ marks }] = drawing.cranks;
      expect(seen(drawing).length).toBeLessThan(marks.most);
      expect(seen(drawing).length).toBeGreaterThan(marks.most / 3);
    }
  });
  it('is off the paint by as far as its crank is round from where it should be', () => {
    const { drawing, go } = run(made(SLATE, [1, 1]));
    go(3, 1);
    const [crank] = drawing.cranks,
      was = crank.angle;
    expect(crank.off(drawing.at)).toBeCloseTo(0, 9);
    for (const by of [0.4, -0.4, 1.5, Math.PI]) {
      crank.angle = was + by;
      expect(crank.off(drawing.at)).toBeCloseTo(2 * 9.1 * Math.abs(Math.sin(by / 2)), 9);
    }
    crank.angle = was + TURN;
    expect(crank.off(drawing.at)).toBeCloseTo(0, 9);
    // it is of the pen that is the furthest off
    const cloth = run(made(ROLL, [1, 1]));
    cloth.go(3, 1);
    cloth.drawing.cranks[0].angle += 1;
    expect(cloth.drawing.cranks[0].off(cloth.drawing.at)).toBeCloseTo(18 * Math.sin(0.5), 9);
  });
  it('fades from the moment its wheel is changed, evenly, and only the last one is seen to', () => {
    const { drawing, go } = run(made(SLATE, [1, 1]));
    go(3, 2);
    const [crank] = drawing.cranks,
      [first] = seen(drawing).slice(-9);
    expect(drawing.bright(crank, first)).toBe(1);
    go(DT, 1);
    const from = drawing.bright(crank, first);
    expect(from).toBeCloseTo(0.45 * (1 - DT / SMUDGED), 6);
    go(SMUDGED / 2 - DT, 1);
    expect(drawing.bright(crank, first)).toBeCloseTo(0.225, 2);
    // changed again, what was fading is gone at once
    go(DT, 1.5);
    expect(drawing.bright(crank, first)).toBe(0);
  });
  it('goes by on a cloth until it is in the case, and is not seen after', () => {
    const { drawing, go } = run(made(ROLL, [1, 1]));
    go(12, 1);
    const [{ marks }] = drawing.cranks,
      edge = ROLL.wide / 2 - 4.6;
    const where = seen(drawing).map((i) => marks.x[i] + drawing.gone);
    expect(Math.max(...where)).toBeLessThan(edge + 1.7);
    expect(Math.max(...where)).toBeGreaterThan(edge);
    for (let i = 0; i < marks.most; i++)
      if (marks.line[i] === drawing.cranks[0].line && marks.x[i] + drawing.gone < edge)
        expect(drawing.bright(drawing.cranks[0], i)).toBe(1);
  });
});

describe('what is painted', () => {
  it('comes round to the chalk by the nearest way, and is there in less than a second', () => {
    for (const rig of [SLATE, OTHER_WAY, ROLL]) {
      const { drawing, go } = run(made(rig, [1, 1])),
        [crank] = drawing.cranks;
      go(2.3, 1);
      expect(crank.laid).toBeCloseTo(crank.to, 4);
      const was = crank.laid;
      go(0.7, 0.5);
      go(DT, 1);
      // it goes on from where it was, by as many whole loops of it as come nearest, and never more than half of one
      const left = crank.to - crank.laid;
      expect(Math.abs(left)).toBeLessThan(crank.again / 2 + 1e-9);
      expect(Math.abs(left)).toBeGreaterThan(1e-3);
      // an odd number of frames, or one that went by it to the other side in each of them would be back on this one
      go(5 * DT, 1);
      expect((crank.to - crank.laid) / left).toBeCloseTo(Math.exp(-0.75), 1);
      go(1, 1);
      expect(crank.laid).toBeCloseTo(crank.to, 3);
      expect(crank.laid).not.toBeCloseTo(was, 3);
    }
  });
  it('is under the chalk at once on a plate that is found right', () => {
    const { drawing, go } = run(made(SLATE, [1, 1]));
    go(DT, 1, { right: true, found: true });
    expect(drawing.cranks[0].laid).toBe(drawing.cranks[0].to);
    expect(drawing.lifted).toBe(1);
    expect(drawing.finished).toBe(Infinity);
  });
  it('is not finished before it is begun, and says how long ago it was after', () => {
    const { drawing, go } = run(made(SLATE, [1, 1]));
    expect([drawing.finished, drawing.rang, drawing.done]).toEqual([-1, false, 0]);
    go(3, 2);
    expect(drawing.finished).toBe(-1);
    go(0.25, 1, { right: true });
    // the sponge is most of the way up a second after, and goes evenly less far in each frame
    expect(drawing.lifted).toBeCloseTo(1 - Math.exp(-1), 2);
    expect(drawing.finished).toBe(-1);
    let spent = 0.25;
    while (drawing.done < 1 && spent < 20) {
      go(DT, 1, { right: true });
      spent += DT;
    }
    // a turn of the slate, which goes round as fast as the spring does
    expect(spent).toBeCloseTo((Math.PI * 2) / Math.abs(SPRING_SPEED), 1);
    go(2, 1, { right: true });
    expect(drawing.finished).toBeCloseTo(2, 1);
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

describe('how like the right drawing a wrong one is', () => {
  const at = (level: Level, n: number, d = 1, i = 0) => likeness(level, i, n / d);
  it('is all of it at the right speed, and little at none, whatever is drawn on', () => {
    for (const rig of [SLATE, OTHER_WAY, ROLL]) {
      const level = made(rig, [1, 1]);
      expect(at(level, 1)).toBeGreaterThan(0.99);
      expect(at(level, 0)).toBeLessThan(0.4);
      expect(at(level, 1.0001)).toBeGreaterThan(0.99);
    }
  });
  it('is of the lines themselves: as much as what is painted for the one speed lies on what is painted for the other', () => {
    const line = (rig: object, n: number) => {
        const level = made(rig, [n, 1]),
          { cranks, seen } = new Drawing(level.rig as SlatePlan, level);
        return Array.from({ length: 720 }, (_, i) => cranks[0].painted(cranks[0].plan.pens[0], (i / 720) * seen));
      },
      share = (of: ReturnType<typeof line>, on: ReturnType<typeof line>) =>
        of.filter((p) => on.some((q, i) => i > 0 && fromLine(p, on[i - 1], q) < 1.15)).length / of.length;
    for (const rig of [SLATE, OTHER_WAY])
      for (const n of [2, -2]) {
        const [right, wrong] = [line(rig, 1), line(rig, n)];
        expect(at(made(rig, [1, 1]), n), `${n}`).toBeCloseTo(Math.min(share(wrong, right), share(right, wrong)), 2);
      }
  });
  it('is by both of how much of the wrong one lies on the paint and how much of the paint is under it', () => {
    const level = made(SLATE, [1, 1]);
    // a crank that goes ten times as fast goes over nearly all there is, and little of what it draws is on the paint
    expect(at(level, 10)).toBeLessThan(0.75);
    // and one that stands draws a ring, all of it paint where the painting has a ring in it, and most of the paint is bare
    expect(at(level, 0)).toBeGreaterThan(0.05);
  });
  it('is less for an open flower than for a thick one, which hides a wheel that is wrong', () => {
    const thick = { ...SLATE, cranks: [{ ...flower, arm: [36, 6], out: 13.5, pens: [{ swing: 9.9, dye: 'white' }] }] };
    const worst = (level: Level) => Math.max(...[0, 0.5, 2, -1, -0.5, 1.5].map((k) => at(level, k)));
    expect(worst(made(SLATE, [1, 1]))).toBeLessThan(0.7);
    expect(worst(made(thick, [1, 1]))).toBeGreaterThan(0.75);
  });
  it('is of each crank by itself, and a smaller rig’s chalk is thicker for it', () => {
    const inner = { chain: [12, 6], arm: [15, 6], toward: -40, out: 6.8, pens: [{ swing: 4.7, dye: 'lemon' }] },
      both = made({ ...SLATE, cranks: [flower, inner] }, [1, 1], [-1, 1]);
    expect(at(both, -1, 1, 1)).toBeGreaterThan(0.99);
    expect(at(both, 1, 1, 1)).toBeLessThan(at(both, -1, 1, 1));
    expect(at(both, 1, 1, 0)).toBeGreaterThan(0.99);
    const small = made({ ...SLATE, scale: 0.6 }, [1, 1]);
    expect(at(small, 0.5)).toBeGreaterThan(at(made(SLATE, [1, 1]), 0.5));
  });
});
