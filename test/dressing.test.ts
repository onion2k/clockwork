/** The machine as it is drawn: that nothing of it stands in the way of what is played with. */
import type { Vec2 } from 'artshape-render/geom/types';
import { describe, expect, it, vi } from 'vitest';
import { outerLink, pins, plate } from '../src/cogs';
import { Dressing } from '../src/dressing';
import { FINISH } from '../src/finishes';
import { onEasel, type Level, type Point } from '../src/level';
import { IN_PLATE } from './drawn';
import { LEVELS, PARTS } from '../src/levels';
import { figures } from '../src/ornaments';
import type { Pool } from '../src/pool';
import { Rig } from '../src/rig';
import { Rigs } from '../src/rigs';
import { fromLine, PLAQUE } from '../src/room';
import { seat } from '../src/seat';
import { Toy } from '../src/toy';
import { EASEL, eyesFor, holeAt, PLATE, pointAt, seenAt, TIER_Z, TILT } from '../src/view';
import { deep } from '../src/well';
import { roman } from '../src/words';
import { Works } from '../src/works';
import { LONG } from './helpers';

/**
 * A little over what the pipes and gauges, about 23,000, two panes and the fullest of the toys took when those were carved
 * in the round. The plate and the wheels on it are about as many again. It was 57,000 when only the rigs were, and the most
 * of it, on The long way, takes 1.12 ms a frame where Old iron, the most there was till then, takes 0.95. It was 69,000 for as
 * long as it was held with each level's own number: every stroke of that is 420, so that five levels put in before one took it over.
 */
const MOST_DRAWN = 71_000;
/** The number with the most to draw of those there is room for on the plaque. */
const LONGEST = 187;
/** How high one that is turned over goes from where it is. */
const leaning = ({ mesh: { positions: p } }: Pool, m: Float32Array) => {
  let most = -Infinity;
  for (let i = 0; i < p.length; i += 3) most = Math.max(most, m[2] * p[i] + m[6] * p[i + 1] + m[10] * p[i + 2]);
  return most;
};
const height = ({ mesh }: Pool) => {
  let most = -Infinity;
  for (let i = 2; i < mesh.positions.length; i += 3) most = Math.max(most, mesh.positions[i]);
  return most;
};
/** The box each mesh is in, as its least and its most. */
const boxes = new Map<Pool['mesh'], number[]>();
/**
 * Whether the box a mesh is in is, where it has been put, all under the sheet or all past the bench. What is in it is
 * then so too, and need not be gone through a point at a time, which was a third of what this file took.
 */
const boxed = ({ mesh }: Pool, m: Float32Array, sheet: { x: number; y: number; w: number; h: number }) => {
  let box = boxes.get(mesh);
  if (!box) {
    box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    mesh.positions.forEach((v, i) => {
      box![i % 3] = Math.min(box![i % 3], v);
      box![3 + (i % 3)] = Math.max(box![3 + (i % 3)], v);
    });
    boxes.set(mesh, box);
  }
  let under = true,
    past = true;
  for (let c = 0; c < 8; c++) {
    const [px, py, pz] = [box[c & 1 ? 3 : 0], box[c & 2 ? 4 : 1], box[c & 4 ? 5 : 2]],
      at = (n: number) => m[n] * px + m[4 + n] * py + m[8 + n] * pz + m[12 + n];
    under &&= Math.abs(at(0) - sheet.x) < sheet.w / 2 && Math.abs(at(1) - sheet.y) < sheet.h / 2 - 5;
    past &&= at(2) < -11;
  }
  return under || past;
};
/** The least height a chain on the lower tier hangs at, which is lower than any wheel. */
const LOWEST = (() => {
  let least = Infinity;
  for (const mesh of [outerLink(), pins()])
    for (let i = 2; i < mesh.positions.length; i += 3) least = Math.min(least, mesh.positions[i]);
  return TIER_Z[0] + least;
})();

/** The level's toy, its dials so far round and its lamps so bright. */
const toyOf = (level: Level, over: number) => {
  const toy = new Toy();
  toy.opened(level);
  toy.step(
    level.dials.map((_, i) => ({ hand: over * (7.3 + i) })),
    over * 9 - 1,
  );
  return toy;
};

/** The level's rig, that has gone so long, in step or not. */
const rigOf = (level: Level, over: number) => {
  const rig = new Rig();
  rig.opened(level);
  const [one, other = 0] = level.dials.map(({ want: { n, d } }) => n / d);
  for (let i = 0; i <= over * 600; i++) rig.step(1 / 60, -i / 60, one, over < 1 ? -1 : i / 60, other);
  return rig;
};

/** Every level that has one, and the drawings that were let into a plate; and what each is let into. */
const RIGGED = [...LEVELS.filter((l) => l.rig), ...IN_PLATE];
const sheetOf = (level: Level) => (onEasel(level) ? EASEL : PLATE);

/** So many moments of a cake's coming on and going off again. */
const CAKES = Array.from({ length: 30 }, (_, i) => 0.5 + i * 0.006);
/** A slate that is wrong, and then so many moments of its coming right. */
const SPONGED = [0.5, 0.8, ...Array.from({ length: 14 }, (_, i) => 1 + (i + 1) / 100), 2];

/** How many things a pool is asked for, from now until what this gives is called, whichever way each is put there: one of those may go by another. */
const counted = (pool: Pool) => {
  let asked = 0,
    within = 0;
  const spies = (['add', 'stretch', 'pose', 'tint', 'dab'] as const).map((way) => {
    const put = pool[way].bind(pool) as (...at: unknown[]) => void;
    return vi.spyOn(pool, way).mockImplementation((...at: unknown[]) => {
      if (!within++) asked++;
      put(...at);
      within--;
    });
  });
  return () => {
    for (const spy of spies) spy.mockRestore();
    return asked;
  };
};

describe('the machine as it is drawn', LONG, () => {
  it('lies under the lowest chain wherever it is on the plate, whatever it is doing', () => {
    const dressing = new Dressing(),
      tops = new Map<Pool, number>(),
      wrong: string[] = [];
    const top = (pool: Pool) => tops.get(pool) ?? tops.set(pool, height(pool)).get(pool)!;
    // a rig is not on the plate at all, as is said below
    LEVELS.filter((l) => !l.rig).forEach((level) => {
      const { pools } = dressing.still(level, LEVELS.indexOf(level) + 1, LEVELS.length);
      for (const over of [0, 0.5, 1]) {
        const works = Object.assign(new Works(), {
          lever: over,
          light: over,
          liquid: 0.3 + 0.6 * over,
          turned: over * 9,
        });
        for (const pool of dressing.pools) pool.count = 0;
        dressing.write(works, toyOf(level, over), rigOf(level, over), 0, 0, 0);
        for (const pool of [...pools, ...dressing.pools])
          for (let k = 0; k < pool.count; k++) {
            const m = pool.matrices.subarray(k * 16, k * 16 + 16);
            // what is round the plate is under nothing: nothing is ever put there
            if (Math.abs(m[12] - PLATE.x) > PLATE.w / 2 || Math.abs(m[13] - PLATE.y) > PLATE.h / 2) continue;
            if (!(m[14] + m[10] * top(pool) < LOWEST)) wrong.push(`${level.id}: ${pools.indexOf(pool)}`);
          }
      }
    });
    expect(wrong).toEqual([]);
  });

  it('has all of a rig under the plate or the easel and in an opening of it, but for the frames round them: what is on top is the player’s', () => {
    const rigs = new Rigs(),
      tops = new Map<Pool, number>();
    const top = (pool: Pool) => tops.get(pool) ?? tops.set(pool, height(pool)).get(pool)!;
    let red = 0,
      over = 0;
    const wrong: string[] = [];
    // half of them in step, and half not
    RIGGED.forEach((level, i) => {
      const { pools, openings } = rigs.still(level),
        { ports, eyes, rod, scale, under } = seat(level)!,
        // the chains are made first of all that moves: three pools to each
        links = new Set(rigs.pools.slice(0, 3 * under.length));
      expect(openings, level.id).toHaveLength(1 + ports.length + eyes.length + (rod ? 1 : 0));
      const by = i % 2 || 0.5;
      for (const pool of rigs.pools) pool.count = 0;
      rigs.write(rigOf(level, by), -by * 9, by * 5, by * 4);
      let frames = 0;
      for (const pool of [...pools, ...rigs.pools])
        for (let k = 0; k < pool.count; k++) {
          const m = pool.matrices.subarray(k * 16, k * 16 + 16),
            high = m[14] + (m[2] || m[6] ? leaning(pool, m) : m[10] * top(pool)),
            must = (is: boolean, rule: string) => {
              if (!is) wrong.push(`${level.id}: ${pools.indexOf(pool)}, ${rigs.pools.indexOf(pool)}: ${rule}`);
            };
          // the frames are the plate's own, and lie lower than anything of the player's
          if (high > 0) {
            frames++;
            must(pool.finish === FINISH.bronze, 'bronze');
            must(high < 1.2, 'low');
            continue;
          }
          // and none of it goes down past the floor of the well
          must(m[14] > -deep(level.rig!) - 0.01, 'over the floor');
          // a chain that drives it is drawn at its own port and nowhere else
          if (!links.has(pool)) continue;
          if (onEasel(level)) {
            // and one that goes over to an easel, between the two, with its ends under both
            over++;
            must(m[12] > PLATE.x + PLATE.w / 2 - 4, 'right of the plate');
            must(m[12] < EASEL.x - EASEL.w / 2 + 4, 'left of the easel');
            continue;
          }
          red++;
          const at: Point = [m[12], m[13] + m[14] * Math.tan(TILT)];
          must(
            Math.min(...ports.map((port) => fromLine(at, port!.from, port!.to) - port!.r)) < 3.4 * scale,
            'at its port',
          );
        }
      expect(frames, level.id).toBe(openings.length);
    });
    expect(wrong).toEqual([]);
    expect(red).toBeGreaterThan(450);
    expect(over).toBeGreaterThan(100);
  });

  it('is seen through openings with none of the plate left over them, on every level that has a rig or a toy', () => {
    const dressing = new Dressing();
    const inside = (line: readonly (readonly number[])[], x: number, y: number) => {
      let is = false;
      line.forEach(([ax, ay], i) => {
        const [bx, by] = line[(i || line.length) - 1];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is;
      });
      return is;
    };
    [...RIGGED, ...LEVELS.filter((l) => l.toy)].forEach((level, i) => {
      const sheet = sheetOf(level),
        from = ([x, y]: readonly number[]): Vec2 => [x - sheet.x, y - sheet.y],
        ports = dressing.still(level, i + 1, RIGGED.length).ports.map((line) => line.map(from)),
        holes = onEasel(level) ? [] : level.holes.map((_, hole) => from(holeAt(level, hole))),
        { positions: p, indices } = plate(sheet.w, sheet.h, holes, [], ports);
      const asked = ports.map((line) => {
        const [xs, ys] = [0, 1].map((k) => line.map((at) => at[k])),
          [left, low] = [Math.min(...xs), Math.min(...ys)],
          [wide, tall] = [Math.max(...xs) - left, Math.max(...ys) - low];
        const at = Array.from({ length: 81 }, (_, k): Vec2 => [
          left + (wide * (1 + (k % 9))) / 10,
          low + (tall * (1 + Math.floor(k / 9))) / 10,
        ]).filter(([x, y]) => inside(line, x, y));
        return { at, left, low, right: left + wide, high: low + tall };
      });
      const side = (a: number, b: number, x: number, y: number) =>
        (p[b] - p[a]) * (y - p[a + 1]) - (p[b + 1] - p[a + 1]) * (x - p[a]);
      let over = 0;
      for (let t = 0; t < indices.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => indices[t + k] * 3);
        for (const { at, left, low, right, high } of asked) {
          // most of the plate is nowhere near an opening
          if (Math.max(p[a], p[b], p[c]) < left || Math.min(p[a], p[b], p[c]) > right) continue;
          if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < low || Math.min(p[a + 1], p[b + 1], p[c + 1]) > high) continue;
          for (const [x, y] of at) {
            const u = side(a, b, x, y),
              v = side(b, c, x, y),
              w = side(c, a, x, y);
            if ((u > 1e-4 && v > 1e-4 && w > 1e-4) || (u < -1e-4 && v < -1e-4 && w < -1e-4)) over++;
          }
        }
      }
      expect(over, level.id).toBe(0);
    });
  });

  it('has nothing of a rig come out from under the plate past its edge, where there is no plate over it', () => {
    const rigs = new Rigs(),
      eyes = eyesFor(390, 844, true),
      out = new Set<string>();
    for (const level of RIGGED) {
      const sheet = sheetOf(level),
        eye = onEasel(level) ? eyes.easel : eyes.plate,
        // what stands still is the same at every moment of it
        { pools } = rigs.still(level),
        // the chains to an easel are seen to go over to it
        chains = onEasel(level) ? 3 * seat(level)!.under.length : 0;
      // a cake is a second and a half going by, and is looked at all the way, and so is a sponge on its way off a slate
      const moments = level.rig!.kind === 'cakes' ? CAKES : level.rig!.kind === 'slate' ? SPONGED : [0.5, 0.8, 1];
      for (const over of moments) {
        for (const pool of rigs.pools) pool.count = 0;
        rigs.write(rigOf(level, over), -over * 9, over * 5, over * 4);
        for (const pool of over === moments[0] ? [...pools, ...rigs.pools.slice(chains)] : rigs.pools.slice(chains)) {
          const p = pool.mesh.positions;
          for (let k = 0; k < pool.count; k++) {
            const m = pool.matrices.subarray(k * 16, k * 16 + 16);
            // what is in a box that is all under the sheet, or all past the bench, is so too
            if (boxed(pool, m, sheet)) continue;
            for (let i = 0; i < p.length; i += 3) {
              const at = (n: number) => m[n] * p[i] + m[4 + n] * p[i + 1] + m[8 + n] * p[i + 2] + m[12 + n];
              // past the bench it is not seen at all, and what is over the edge may be behind the plate from where the eye is
              const [x, y, z] = [at(0), at(1), at(2)];
              if (z < -11 || (Math.abs(x - sheet.x) < sheet.w / 2 && Math.abs(y - sheet.y) < sheet.h / 2 - 5)) continue;
              const [u, v] = pointAt(eye, ...seenAt(eye, x, y, z));
              if (Math.abs(u - sheet.x) > sheet.w / 2 || Math.abs(v - sheet.y) > sheet.h / 2) out.add(level.id);
            }
          }
        }
      }
    }
    expect([...out]).toEqual([]);
  });

  it('is drawn with few enough triangles for a phone, on the fullest plate there is', () => {
    const dressing = new Dressing();
    // whatever its number comes to be, which is only how many are before it; but the first are dressed by theirs, and keep it
    const drawn = LEVELS.map((level, i) => {
      const { pools } = dressing.still(level, i < 69 ? i + 1 : LONGEST, LEVELS.length);
      for (const pool of dressing.pools) pool.count = 0;
      dressing.write(new Works(), toyOf(level, 1), rigOf(level, 1), 0, 0, 0);
      return [...pools, ...dressing.pools].reduce((n, pool) => n + (pool.count * pool.mesh.indices.length) / 3, 0);
    });
    expect(Math.max(...drawn)).toBeLessThan(MOST_DRAWN);
  });

  it('has every number there is on its plaque, between the two screws', () => {
    // each part is numbered by itself, and the 188th of one would be the first with no room for its number
    expect(Math.max(...PARTS.map(({ chapters }) => chapters.flatMap(({ levels }) => levels).length))).toBeLessThan(188);
    for (let n = 1; n < 188; n++) {
      const { positions } = figures(roman(n), PLAQUE.figure),
        across = positions.filter((_, i) => i % 3 === 0),
        tall = positions.filter((_, i) => i % 3 === 1);
      expect(Math.max(...across), roman(n)).toBeLessThan(PLAQUE.w / 2 - 2.3);
      expect(Math.min(...across), roman(n)).toBeGreaterThan(-PLAQUE.w / 2 + 2.3);
      // as tall as the last, whether or not there is a serif on it
      const high = (Math.max(...tall) - Math.min(...tall)) / PLAQUE.figure;
      expect(high, roman(n)).toBeGreaterThan(0.98);
      expect(high, roman(n)).toBeLessThan(1.08);
    }
  });

  it('has the room for everything on every plate: nothing is asked of a pool that is full', () => {
    const dressing = new Dressing();
    LEVELS.forEach((level, i) => {
      // a third of them, and the last, which has the most
      if (i % 3 && i < LEVELS.length - 1) return;
      dressing.still(level, i + 1, LEVELS.length);
      const asked = dressing.pools.map((pool) => {
        pool.count = 0;
        return counted(pool);
      });
      dressing.write(new Works(), toyOf(level, 1), rigOf(level, 1), 0, 0, 0);
      expect(
        dressing.pools.map((pool) => pool.count),
        level.id,
      ).toEqual(asked.map((stop) => stop()));
    });
  });
});
