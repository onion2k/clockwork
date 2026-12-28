/** The teeth as they are drawn, turned together, to see that none passes through another. */
import type { Vec2 } from 'artshape-render/geom/types';
import { describe, expect, it } from 'vitest';
import file from '../src/answers.json';
import type { Answers } from '../src/game';
import { LEVELS } from '../src/levels';
import { SIZES, type Level, type Size } from '../src/level';
import { follow, TEETH } from '../src/phase';
import { MODULE, rounds, stepperOutline, toothOutline } from '../src/teeth';
import { fixed, meshes, wheelsOf, type Part } from '../src/train';
import { holeAt, UNIT } from '../src/view';

const lines = ([1, 2, 3, 4] as const).map(toothOutline);

function inside([x, y]: Vec2, line: readonly Vec2[]): boolean {
  let within = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [a, b] = line[i],
      [c, d] = line[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) within = !within;
  }
  return within;
}

/** How far a point is from the nearest edge of an outline. */
function toEdge([x, y]: Vec2, line: readonly Vec2[]): number {
  let least = Infinity;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[j],
      dx = line[i][0] - ax,
      dy = line[i][1] - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    least = Math.min(least, Math.hypot(x - ax - u * dx, y - ay - u * dy));
  }
  return least;
}

/** The deepest any tooth of two meshing wheels goes into the other over one tooth's turn, `out` teeth from true. */
function overlap(level: Level, driver: Part, driven: Part, out = 0): number {
  const [ax, ay] = holeAt(level, driver.hole),
    [bx, by] = holeAt(level, driven.hole);
  const pitch = (size: Size) => (2 * Math.PI) / (size * TEETH);
  let deepest = 0;
  for (let k = 0; k < 12; k++) {
    const turn = 0.3 + (k / 12) * pitch(driver.size),
      phase = follow(level, driver, turn, driven) + out * pitch(driven.size);
    const at = (size: Size, x: number, y: number, angle: number): Vec2[] => {
      const c = Math.cos(angle),
        s = Math.sin(angle);
      return lines[size - 1].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]);
    };
    // only the teeth near where the two touch can meet, and looking at the rest is most of the time it takes
    const share = driver.size / (driver.size + driven.size),
      mx = ax + (bx - ax) * share,
      my = ay + (by - ay) * share;
    const near = (line: Vec2[]) => line.filter(([x, y]) => Math.hypot(x - mx, y - my) < 12);
    const a = at(driver.size, ax, ay, turn),
      b = at(driven.size, bx, by, phase);
    for (const p of near(a)) if (inside(p, b)) deepest = Math.max(deepest, toEdge(p, b));
    for (const p of near(b)) if (inside(p, a)) deepest = Math.max(deepest, toEdge(p, a));
  }
  return deepest;
}

/**
 * Every pair that meshes in any answer to any level, once for each way two sizes can meet along a line. It is asked for
 * inside a test and not worked out as this file loads: the mutation gate runs every test there is for what it sees then.
 */
function meshing(): Map<string, { level: Level; a: Part; b: Part }> {
  const pairs = new Map<string, { level: Level; a: Part; b: Part }>();
  for (const level of LEVELS)
    for (const answer of (file as unknown as Answers)[level.id]!.map(wheelsOf)) {
      const wheels = [...fixed(level), ...answer];
      for (const a of wheels)
        for (const b of wheels)
          if (a !== b && meshes(level, a, b)) {
            const [ax, ay] = level.holes[a.hole],
              [bx, by] = level.holes[b.hole];
            pairs.set([a.size, b.size, bx - ax, by - ay].join(), { level, a, b });
          }
    }
  return pairs;
}

describe('the teeth', () => {
  it('number sixteen to a size, standing a module out of a pitch circle as far out as the wheel reaches', () => {
    for (const size of [1, 2, 3, 4] as const) {
      const radii = lines[size - 1].map(([x, y]) => Math.hypot(x, y));
      expect(lines[size - 1].length % (size * TEETH)).toBe(0);
      expect(Math.max(...radii)).toBeCloseTo(size * UNIT + MODULE, 9);
      expect(Math.min(...radii)).toBeCloseTo(size * UNIT - 1.25 * MODULE, 9);
    }
  });

  it('pass clear of each other all the way round, for every two wheels that mesh in an answer', () => {
    const pairs = meshing();
    expect(pairs.size, 'pairs to look at').toBeGreaterThan(12);
    for (const [name, { level, a, b }] of pairs) expect(overlap(level, a, b), name).toBeLessThan(0.02 * MODULE);
  });

  it('run into each other when a wheel is set half a tooth out', () => {
    for (const [name, { level, a, b }] of meshing())
      expect(overlap(level, a, b, 0.5), name).toBeGreaterThan(0.5 * MODULE);
  });
});

describe('the outline of a stepper', () => {
  it('goes once round and never back, from its teeth to where it is cut back between them', () => {
    const outline = stepperOutline();
    let round = 0;
    outline.forEach(([x, y], i) => {
      const [nx, ny] = outline[(i + 1) % outline.length],
        on = Math.atan2(x * ny - y * nx, x * nx + y * ny);
      expect(on, `${i}`).toBeGreaterThan(-1e-9);
      round += on;
    });
    expect(round).toBeCloseTo(2 * Math.PI, 9);
  });
});

describe('where the parts of a wheel begin', () => {
  it('has its roots where the teeth that are drawn have theirs', () => {
    for (const size of SIZES)
      expect(rounds(size).root).toBeCloseTo(Math.min(...toothOutline(size).map(([x, y]) => Math.hypot(x, y))), 9);
  });
  it('gives the smallest no spokes, and the rest a disc, spokes and a ring in that order', () => {
    const { hub, disc, ring } = rounds(1);
    expect([hub, disc]).toEqual([ring, ring]);
    for (const size of [2, 3, 4] as const) {
      const { hub, disc, ring, root } = rounds(size);
      expect(disc).toBeGreaterThan(hub);
      expect(ring - disc, 'long enough to be told as spokes').toBeGreaterThan(5);
      expect(root - ring, 'a ring as wide on every size').toBeCloseTo(5.6 - 1.25 * MODULE, 9);
      // the disc grows with the wheel, but is never lost under the hub
      expect(disc).toBe(size === 2 ? 5.4 : size * UNIT * 0.27);
    }
  });
});
