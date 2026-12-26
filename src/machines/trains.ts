/** Two trains on rings that cross: the spring takes the one round, and the last wheel the other. */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved } from '../cogs';
import { dome, each, lamp, PAINT, ring, rod, spun, WARM } from '../craft';
import { FINISH, type Finish } from '../finishes';
import { TRACK } from '../level';
import type { Colour } from '../pool';
import { CAR, PUFF_LASTS, PUFFS, type TwoTrains } from '../rig';
import { LAWN, radius, type Seat } from '../seat';
import { block, cut, disc } from '../sheet';
import type { Make, Put, Write } from './boards';
import { gear } from './gear';
import { HALF } from './halves';

const TAU = Math.PI * 2;
/** How high each of the rings stands, and how thick they are: the one passes over the other. */
const LOW = 0.5,
  HIGH = 2.1,
  THIN = 1.3;
const RED: Colour = [1, 0.05, 0.02],
  GREEN: Colour = [0.08, 1, 0.25];
const STEAM: Finish = { albedo: [0.9, 0.92, 0.95], roughness: 1, surface: { metal: 0, glow: 0.7 } };

/** The rails round a ring, and what they lie on. */
const rails = (r: number): Mesh => mergeMeshes([ring(r - 0.72, 0.15, 0.3, 36), ring(r + 0.72, 0.15, 0.3, 36)]);
const PLANK: Vec2[] = [
  [-1.25, -0.28],
  [1.25, -0.28],
  [1.25, 0.28],
  [-1.25, 0.28],
];
const sleepers = (r: number): Mesh => {
  const n = Math.round((TAU * r) / 1.9);
  return each(n, (i) => {
    const a = (i / n) * TAU;
    return moved(cut(PLANK, 0, 0.2, 0.05), r * Math.cos(a), r * Math.sin(a), a);
  });
};

/** A car, along +x, a length of one from its middle to the next one's: its body, and what is black on it. */
const wagon = (): Mesh => block(0.9, 0.86, 0.14, 0.6, 0.1);
const engine = (): Mesh =>
  mergeMeshes([
    block(0.96, 0.82, 0.14, 0.24, 0.1),
    rod(
      [
        [-0.1, 0, 0.58],
        [0.42, 0, 0.58],
      ],
      0.32,
      undefined,
      16,
    ),
    moved(block(0.4, 0.88, 0.14, 0.86, 0.08), -0.28, 0),
  ]);
const chimney = (): Mesh =>
  mergeMeshes([
    moved(
      spun(
        [
          [0.11, 0.8],
          [0.12, 1.1],
          [0.21, 1.2],
          [0.21, 1.3],
          [0, 1.3],
        ],
        16,
      ),
      0.28,
      0,
    ),
    moved(block(0.06, 0.8, 0.1, 0.16, 0.02), 0.49, 0),
  ]);
/** The roofs, which are what is seen of a train from over it: light, so that it is told from the wheels its colour. */
const roof = (): Mesh => block(0.74, 0.6, 0.72, 0.12, 0.1);
const cabRoof = (): Mesh => moved(block(0.44, 0.9, 0.98, 0.1, 0.08), -0.28, 0);

/** A signal: a post, and the black hood its lamp is in. */
const post = (): Mesh => mergeMeshes([disc(1.7, 0, 0.7, 18), disc(0.7, 0.7, 4.4, 8), disc(1.75, 4.6, 0.9, 20)]);

export function drawTrains(at: Seat, teeth: number, put: Put, pool: Make): Write {
  const k = at.scale,
    { middles } = at,
    out = radius(teeth, k) / k - LAWN,
    ground = HIGH + THIN + 0.2,
    r = (radius(teeth, k) * TRACK) / k;
  const rims = HALF.map((finish) => pool(gear(teeth), finish, 1));
  // one lawn over both rings, with their teeth out all round it
  put(disc(out, ground, 0.6, 72), PAINT.grass, middles);
  put(sleepers(r), PAINT.wood, middles, ground + 0.6);
  put(rails(r), FINISH.axle, middles, ground + 0.7);
  put(
    mergeMeshes([
      moved(dome(1.5, 1.5, ground + 0.5, 12), -1.4, 0.8),
      moved(dome(1.1, 1.3, ground + 0.5, 12), 0.9, 1.5),
      moved(dome(1.2, 1.2, ground + 0.5, 12), 0.6, -1.3),
    ]),
    PAINT.tree,
    middles,
  );
  put(post(), FINISH.iron, at.signals);
  const long = CAR * r,
    bodies = HALF.map((_, i) => [
      pool(engine(), i ? PAINT.blue : PAINT.red, 1),
      pool(wagon(), i ? PAINT.blue : PAINT.red, 2),
    ]),
    black = pool(chimney(), PAINT.slate, 2),
    roofs = [pool(cabRoof(), PAINT.cream, 2), pool(roof(), PAINT.cream, 4)],
    signals = pool(lamp(), PAINT.lamp, 2, true),
    lamps = pool(lamp(), PAINT.lamp, 4, true),
    puffs = pool(dome(1, 0.9, 0, 16), STEAM, PUFFS);
  const top = (ground + 0.9) * k;
  return ({ trains, lamps: light }, turned) => {
    const now: TwoTrains = trains!;
    rims.forEach((rim, i) => rim.add(middles[i][0], middles[i][1], (i ? HIGH : LOW) * k, turned[i], k));
    for (let i = 0; i < 2; i++) {
      const [x, y] = now.middles[i],
        way = now.ways[i],
        middle = i ? now.blue : now.red;
      for (let car = 0; car < 3; car++) {
        const a = middle + way * (1 - car) * CAR,
          cx = x + now.rails * Math.cos(a),
          cy = y + now.rails * Math.sin(a),
          along = a + (way * Math.PI) / 2;
        for (const kind of [bodies[i], roofs]) kind[car ? 1 : 0].add(cx, cy, top, along, long * k);
        if (car) continue;
        black.add(cx, cy, top, along, long * k);
        // its lamp, and one behind it on the cab
        const ahead = long * k * 0.52;
        lamps.tint(
          cx + ahead * Math.cos(along),
          cy + ahead * Math.sin(along),
          top + 0.5 * long * k,
          0,
          0.17 * long * k,
          WARM,
          0.3 + 2 * light,
        );
      }
      lamps.tint(x, y, (ground + 0.7) * k, 0, 0.7 * k, WARM, 0.15 + 2 * light);
      const [sx, sy] = at.signals[i],
        green = now.green(i);
      signals.tint(sx, sy, 5.5 * k, 0, 1.25 * k, green ? GREEN : RED, green ? 1.5 : 1.8);
    }
    for (const { age, x, y } of now.puffs) {
      if (age >= PUFF_LASTS) continue;
      const t = age / PUFF_LASTS;
      puffs.add(
        x + t * 1.5 * k,
        y + t * 3 * k,
        top + (0.6 * long + t) * k,
        0,
        (0.5 + 1.6 * Math.sin(Math.PI * t ** 0.7)) * 0.8 * k,
      );
    }
  };
}
