/** How the tray is laid out. */
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels';
import type { Level, Size } from '../src/level';
import { planTray } from '../src/tray';
import { eyeFor, seenAt, TRAY } from '../src/view';
import { LACKING, level as named } from './plates';

/** As much as a tray can have: every size, a full row of cups, and a chain. No level has it yet. */
const FULLEST: Level = { ...named('two-hands'), id: 'fullest', chains: 1 };
/** Three sizes and a chain. */
const THREE: Level = { ...named('twice-the-speed'), chains: 1 };

describe('the tray', () => {
  it('has a place for each size there is, smallest first, and a cup for each wheel', () => {
    const { cells, cups, par } = planTray(named('twice-the-speed'));
    expect(cells.map((c) => c.size)).toEqual([1, 2, 3]);
    expect(cups.map((c) => c.size)).toEqual([1, 1, 1, 2, 2, 3]);
    expect(par).toBe(null);
  });

  it('is laid out the same however its sizes are given, with the cups under their own wheel', () => {
    const plan = planTray({ ...named('twice-the-speed'), tray: { kind: 'parts', sizes: [3, 1, 2, 1, 2] } });
    expect(plan.cells.map((c) => c.size)).toEqual([1, 2, 3]);
    expect(plan.cups.map((c) => c.size)).toEqual([1, 1, 2, 2, 3]);
    for (const { size, x } of plan.cells) {
      const under = plan.cups.filter((c) => c.size === size).map((c) => c.x);
      expect(under.reduce((a, b) => a + b) / under.length).toBeCloseTo(x, 9);
      expect(Math.max(...under) - Math.min(...under)).toBeCloseTo((under.length - 1) * 4.4, 9);
    }
    // a bigger wheel is seen to be bigger
    expect(plan.cells[0].r).toBeLessThan(plan.cells[1].r);
    expect(plan.cells[1].r).toBeLessThan(plan.cells[2].r);
  });

  it('has every size in a budget, a cup up to the cap, and the bar between par and the next', () => {
    const { cells, cups, par } = planTray(named('two-hands'));
    expect(cells.map((c) => c.size)).toEqual([1, 2, 3, 4]);
    expect(cups.map((c) => c.size)).toEqual(Array(8).fill(null));
    expect(par!.x).toBeGreaterThan(cups[3].x + 1.6);
    expect(par!.x).toBeLessThan(cups[4].x - 1.6);
    // one step all along, and a wider one where the bar stands
    const steps = cups.slice(1).map((c, i) => c.x - cups[i].x);
    expect(steps.map((s) => Math.round(s * 1e6) / 1e6)).toEqual([8.6, 8.6, 8.6, 11, 8.6, 8.6, 8.6]);
  });

  it('draws a long row closer together, so that it stays in the tray', () => {
    const { cups } = planTray({ ...named('two-hands'), tray: { kind: 'budget', par: 8, cap: 14 } });
    expect(cups[1].x - cups[0].x).toBeCloseTo(74 / 14, 9);
    expect(Math.max(...cups.map((c) => Math.abs(c.x - TRAY.x)))).toBeLessThan(TRAY.w / 2 - 6);
  });

  it('has a place for the chain after the wheels, with a cup of its own, and only where the level has one', () => {
    expect(planTray(named('twice-the-speed')).chain).toBe(null);
    const { cells, cups, chain } = planTray(THREE);
    expect(cells.map((c) => c.size)).toEqual([1, 2, 3]);
    expect(chain!.x).toBeGreaterThan(cells[2].x);
    expect(chain!.y).toBe(cells[2].y);
    const own = cups.filter((c) => c.size === 'chain');
    expect(own).toHaveLength(1);
    expect(own[0].x).toBeCloseTo(chain!.x, 9);
  });

  it('draws what lies in it smaller where that has to stand closer, wheels and chain alike', () => {
    const four = planTray(THREE),
      five = planTray(FULLEST);
    expect(five.cellW).toBeLessThan(four.cellW);
    const share = five.cellW / four.cellW;
    for (const i of [0, 1, 2]) expect(five.cells[i].r / four.cells[i].r).toBeCloseTo(share, 9);
    expect(five.chain!.scale / four.chain!.scale).toBeCloseTo(share, 9);
  });

  it('puts the bar past the last cup where par is the cap', () => {
    const { cups, par } = planTray({ ...named('two-hands'), tray: { kind: 'budget', par: 3, cap: 3 } });
    expect(par!.x).toBeGreaterThan(cups[2].x + 1.6);
  });

  it('gives a lost size a cell of its own, in its place by size, with a cup that is its alone', () => {
    const plan = planTray({ ...named('twice-the-speed'), tray: { kind: 'parts', sizes: [1, 3], lost: 2 } });
    expect(plan.cells.map((c) => c.size)).toEqual([1, 2, 3]);
    expect(plan.cups.map((c) => c.size)).toEqual([1, 2, 3]);
    const cell = plan.cells[1];
    expect(plan.lost).toEqual({ size: 2, x: cell.x, y: cell.y, r: cell.r });
    expect(plan.cups[1].x).toBeCloseTo(cell.x, 9);
  });

  it('gives a lost size that the tray has some of one cell, one cup more, and the outline behind the wheel', () => {
    const tray = { kind: 'parts', sizes: [1, 2, 2, 3], lost: 2 } as const;
    const plain = planTray({ ...named('twice-the-speed'), tray: { kind: 'parts', sizes: tray.sizes } });
    const { cells, cups, lost } = planTray({ ...named('twice-the-speed'), tray });
    expect(cells).toEqual(plain.cells);
    expect(cups.map((c) => c.size)).toEqual([1, 2, 2, 2, 3]);
    const cell = cells[1];
    expect(lost).toMatchObject({ size: 2, r: cell.r });
    // peeping out from behind the wheel that lies there, up and toward the middle of the tray, and not too far off
    expect(Math.hypot(lost!.x - cell.x, lost!.y - cell.y)).toBeGreaterThan(cell.r / 4);
    expect(Math.abs(lost!.x - cell.x)).toBeLessThan(cell.r / 2);
    expect(lost!.y).toBeGreaterThan(cell.y);
  });

  it('has no empty place where nothing is lost', () => {
    expect(planTray(named('twice-the-speed')).lost).toBe(null);
    expect(planTray(named('two-hands')).lost).toBe(null);
  });

  /** A tray with each size lost, whether it has some of it or not, in the fullest it can be and in an ordinary one. */
  // with no chain the biggest is at the end of the row, hard by the rim
  const LOST: Level[] = [FULLEST, LACKING, named('twice-the-speed')].flatMap((level) =>
    ([1, 2, 3, 4] as const).flatMap((lost) =>
      [[1, 2, 3, 4], [1, 2, 3, 4].filter((s) => s !== lost)].map((sizes, i): Level => ({
        ...level,
        id: `${level.id} lost ${lost}, ${i ? 'none' : 'one'} held`,
        tray: { kind: 'parts', sizes: sizes as Size[], lost },
      })),
    ),
  );

  it('keeps everything inside the tray and off everything else, in every level', () => {
    for (const level of [...LEVELS, FULLEST, ...LOST]) {
      const { cells, cups, step, chain, lost } = planTray(level);
      if (lost) {
        expect(Math.abs(lost.x - TRAY.x) + lost.r, level.id).toBeLessThan(TRAY.w / 2 - 4.5);
        expect(Math.abs(lost.y - TRAY.y) + lost.r, level.id).toBeLessThan(TRAY.h / 2 - 4.5);
        for (const c of cells)
          if (c.size !== lost.size)
            expect(Math.hypot(lost.x - c.x, lost.y - c.y), level.id).toBeGreaterThan(c.r + lost.r);
      }
      const wide = TRAY.w / 2 - 4.5,
        tall = TRAY.h / 2 - 4.5;
      for (const { x, y, r } of [...cells, ...(step ? [step] : [])]) {
        expect(Math.abs(x - TRAY.x) + r, level.id).toBeLessThan(wide);
        expect(Math.abs(y - TRAY.y) + r, level.id).toBeLessThan(tall);
      }
      // the chain lies in a loop of a 1 and a half either side of its middle
      if (chain) {
        expect(Math.abs(chain.x - TRAY.x) + 13 * chain.scale, level.id).toBeLessThan(wide);
        expect(Math.abs(chain.y - TRAY.y) + 11.5 * chain.scale, level.id).toBeLessThan(tall);
      }
      for (const [i, { x, y }] of cups.entries()) {
        expect(Math.abs(x - TRAY.x) + 1.6, level.id).toBeLessThan(wide);
        for (const o of cups.slice(i + 1)) expect(Math.hypot(x - o.x, y - o.y), level.id).toBeGreaterThan(3.4);
        for (const c of cells) expect(Math.hypot(x - c.x, y - c.y), level.id).toBeGreaterThan(c.r + 1.6);
      }
    }
  });

  it('gives a finger 44 pixels to each wheel on a phone', () => {
    const eye = eyeFor(390, 844);
    for (const level of [...LEVELS, FULLEST, ...LOST]) {
      const { cells, step, chain, cellW } = planTray(level);
      const xs = [...cells, ...(step ? [step] : []), ...(chain ? [chain] : [])].map(
        ({ x, y }) => seenAt(eye, x, y)[0] * 390,
      );
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1], level.id).toBeGreaterThan(44);
      // and no two of them share a place
      const at = [...cells, ...(step ? [step] : []), ...(chain ? [chain] : [])].map((c) => c.x);
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1], level.id).toBeCloseTo(cellW, 9);
    }
  });
});
