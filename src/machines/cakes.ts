/**
 * The cakes: the spring runs the belt they are on, and the last wheel the
 * hands that put a cherry on each.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved, wire } from '../cogs';
import { dome, each, lamp, mirrored, PAINT, rod, tin, WARM } from '../craft';
import { FINISH, finished, type Finish } from '../finishes';
import type { CakesPlan, Point } from '../level';
import type { Colour } from '../pool';
import { CAKE, type CakeBelt } from '../rig';
import type { CakesSeat } from '../seat';
import { block, cut, disc } from '../sheet';
import { roundRect } from '../window';
import type { Make, Put, Write } from './boards';
import { gear } from './gear';
import { HALF } from './halves';
import { lay, runOf } from './links';

const TAU = Math.PI * 2;
/** How far the belt's chain is flattened. */
const LAID = 0.55;
const FIRE: Colour = [1, 0.3, 0.05];
const cherryRed = tin(0.62, 0.012, 0.03);
const PINK = tin(0.86, 0.3, 0.42),
  CREAM = tin(0.8, 0.7, 0.52),
  SPONGE: Finish = { albedo: [0.55, 0.27, 0.09], roughness: 0.8 },
  STOVE = tin(0.035, 0.04, 0.05);

const cherry = (): Mesh => dome(CAKE.cherry, CAKE.cherry, 0, 16);
const stalk = (): Mesh =>
  rod(
    [
      [0.1, 0.7, 1],
      [0.35, 1.7, 1.1],
      [0.95, 2.35, 1],
    ],
    0.17,
    undefined,
    6,
  );

/** A cake from its side: the plate it is on, what it is baked of, and the icing down over it, from its foot up. */
const { wide: W, tall: T } = CAKE;
const board = (): Mesh => moved(block(W * 0.98, 0.7, 0.7, 3.2, 0.3), 0, 0.35);
const sponge = (): Mesh =>
  mergeMeshes([
    moved(block(W * 0.84, 1.7, 0.7, 2.9, 0.3), 0, 1.5),
    moved(block(W * 0.84, 1.3, 0.7, 2.9, 0.3), 0, 3.15),
  ]);
const cream = (): Mesh => moved(block(W * 0.87, 0.42, 0.7, 3.05, 0.2), 0, 2.42);
function icing(): Mesh {
  const half = W * 0.45,
    drips = 5,
    under: Vec2[] = [];
  // it runs down the front in rounds, no two as far
  for (let i = 0; i <= drips * 8; i++) {
    const u = i / (drips * 8),
      deep = [0.95, 0.45, 1.2, 0.6, 0.85][Math.min(drips - 1, Math.floor(u * drips))];
    under.push([half - 2 * half * u, T - 1.05 - deep * Math.abs(Math.sin(u * drips * Math.PI)) ** 0.7]);
  }
  return cut([[half - 0.5, T], [half, T - 0.5], ...under, [-half, T - 0.5], [0.5 - half, T]], 0.7, 3.3);
}

/** The hands, their tips `reach` out, the first of them along +x; each ends in a cup that a cherry lies in. */
function hands(n: number, reach: number): Mesh {
  const arm = () => {
    const from = 1.4,
      out = reach - CAKE.cherry * 0.9;
    return mergeMeshes([
      cut(
        [
          [from, -0.75],
          [out, -0.42],
          [out, 0.42],
          [from, 0.75],
        ],
        2.2,
        0.8,
      ),
      moved(disc(CAKE.cherry * 1.3, 2, 0.7, 16), reach, 0),
    ]);
  };
  return mergeMeshes([
    each(n, (i) => moved(arm(), 0, 0, (i / n) * TAU)),
    disc(2.2, 2, 1.4, 18),
    dome(1.2, 0.8, 3.3, 12),
  ]);
}

/** What a cake comes out of: iron, with a fire behind a grate, and a mouth on the side it comes out at. */
const TALL = 5.4;
const oven = (w: number, h: number): Mesh =>
  mergeMeshes([
    block(w, h, 0.4, TALL, 0.7),
    moved(block(w * 1.06, h * 0.1, 0.4, TALL + 0.5, 0.3), 0, h * 0.45),
    moved(block(w * 1.06, h * 0.08, 0.4, TALL + 0.5, 0.3), 0, -h * 0.46),
  ]);
const fire = (w: number, h: number): Mesh => finished(cut(roundRect(w * 0.62, h * 0.34, 1), TALL + 0.35, 0.1), 1, 1, 1);
const grate = (w: number, h: number): Mesh =>
  mergeMeshes([
    each(5, (i) => moved(block(0.4, h * 0.34, TALL + 0.35, 0.45, 0.05), w * 0.62 * (i / 4 - 0.5), 0)),
    finished(wire(roundRect(w * 0.66, h * 0.38, 1), 0.36, TALL + 0.5, 5)),
  ]);
/** What it goes into: a box of slats. */
const crate = (w: number, h: number): Mesh =>
  mergeMeshes([
    ...[-0.36, -0.12, 0.12, 0.36].map((y) => moved(block(w * 0.98, h * 0.2, 0.4, TALL - 0.4, 0.2), 0, y * h)),
    ...[-0.42, 0.42].map((x) => moved(block(w * 0.13, h, 0.4, TALL + 0.2, 0.2), x * w, 0)),
  ]);
/** What the cherries come down: a hopper with its mouth to the hands, for ones that go right. */
const hopper = (w: number, h: number): Mesh =>
  cut(
    [
      [-w / 2, h / 2],
      [-w / 2, h * 0.05],
      [w * 0.12, -h / 2],
      [w / 2, -h / 2],
      [w / 2, -h * 0.12],
      [w * 0.36, h / 2],
    ],
    2.2,
    1,
  );

export function drawCakes(at: CakesSeat, { hands: n, sprocket, scale }: CakesPlan, put: Put, pool: Make): Write {
  const k = scale,
    { star, way, start, end, top, oven: o, crate: c, spout: s, drive } = at,
    far: Point = [drive[0] === start || Math.abs(drive[0] - start) < 0.01 ? end : start, drive[1]],
    belt = runOf(pool, HALF[0], [drive, sprocket], [far, sprocket], { z: 1.9 * k, flat: LAID, scale: k });
  // the wheel at the far end goes as the one that drives it does, and so does nothing else
  const spare = pool(gear(sprocket, 1), HALF[0], 2);
  const middle = (start + end) / 2,
    long = Math.abs(end - start) / k;
  put(block(long, 1.6, 0.3, 0.9, 0.3), FINISH.bronze, [[middle, drive[1]]]);
  put(oven(o.w / k, o.h / k), STOVE, [[o.x, o.y]]);
  put(grate(o.w / k, o.h / k), FINISH.bronze, [[o.x, o.y]]);
  put(crate(c.w / k, c.h / k), PAINT.plank, [[c.x, c.y]]);
  const spout = hopper(s.w / k, s.h / k);
  // it is made for cakes that go to the right, with its mouth to the hands on that side of it
  put(way > 0 ? spout : mirrored(spout), FINISH.brass, [[s.x, s.y]]);

  const fires = pool(fire(o.w / k, o.h / k), PAINT.lamp, 1, true),
    lamps = pool(lamp(), PAINT.lamp, 8, true),
    boards = pool(board(), CREAM, 8),
    sponges = pool(sponge(), SPONGE, 8),
    creams = pool(cream(), CREAM, 8),
    icings = pool(icing(), PINK, 8),
    cherries = pool(cherry(), cherryRed, 40),
    stalks = pool(stalk(), PAINT.leaf, 40),
    wheel = pool(hands(n, at.reach / k), HALF[1], 1);
  const berry = (x: number, y: number, z: number, angle = 0) => {
    cherries.add(x, y, z * k, angle, k);
    stalks.add(x, y, z * k, angle, k);
  };
  return ({ cakes, lamps: light }, [turned]) => {
    const now: CakeBelt = cakes!;
    lay(belt, turned);
    spare.add(drive[0], drive[1], 1.4 * k, turned, k);
    spare.add(far[0], far[1], 1.4 * k, turned, k);
    fires.tint(o.x, o.y, 0, 0, k, FIRE, 0.7 + 1.1 * light);
    for (let i = 0; i < 3; i++) {
      const out = (i - 1) * 0.3;
      lamps.tint(o.x + out * o.w, o.y + o.h * 0.45, (TALL + 0.9) * k, 0, 0.62 * k, WARM, 0.12 + 2 * light);
      lamps.tint(c.x + out * c.w, c.y + c.h * 0.43, (TALL - 0.1) * k, 0, 0.62 * k, WARM, 0.12 + 2 * light);
    }
    for (const cake of now.cakes) {
      if (!cake.live) continue;
      const x = star[0] + way * (cake.past * now.pitch + cake.knock * 1.6 * k),
        lean = -way * cake.knock * 0.22;
      for (const part of [boards, sponges, creams, icings]) part.add(x, top, 0, lean, k);
      if (cake.topped) berry(x, top + (T + CAKE.cherry * 0.8) * k, 1.2);
    }
    // the hands go round over the belt the way the cakes go
    const angle = -Math.PI / 2 + way * now.hands * (TAU / n);
    wheel.add(star[0], star[1], 0, angle, k);
    for (let i = 0; i < n; i++) {
      if (!now.full[i]) continue;
      const a = angle - way * i * (TAU / n);
      berry(star[0] + at.reach * Math.cos(a), star[1] + at.reach * Math.sin(a), 2.9);
    }
    for (const c of now.loose) if (c.live) berry(star[0] + way * c.x, top + c.y, 3.6, c.x);
    for (let i = 0; i < 4; i++) {
      const x = s.x + (((i % 3) - 1) * 1.5 - 0.5 * way) * k;
      berry(x, s.y + (i < 3 ? 1.5 : 2.9) * k, 3.1);
    }
  };
}
