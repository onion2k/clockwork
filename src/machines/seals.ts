/** Two seals and a ball: each is lifted on its drum, and tosses it to the other. */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved } from '../cogs';
import { dome, each, lamp, mirrored, PAINT, through, tin, up } from '../craft';
import { type Finish } from '../finishes';
import { AXLES } from '../level';
import type { Colour } from '../pool';
import { block, cut } from '../sheet';
import { STAGE } from '../stage';
import { BEFORE, BEHIND, FLOOR, PLAYER, THROW, rod, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;

const SEAL = tin(0.1, 0.12, 0.16);
const WHITE = tin(0.85, 0.82, 0.74),
  RED = tin(0.62, 0.05, 0.03),
  BLUE = tin(0.04, 0.17, 0.62);
const STAR: Colour = [1, 0.85, 0.35];
const at = (mesh: Mesh, x: number, y: number, angle = 0): Mesh => moved(mesh, x, y, angle);
/** A thing with a round to it, drawn through a few points of its edge. */
const shape = (points: readonly Vec2[], z: number, tall: number): Mesh => cut(through(points, 3), z, tall);
/** What is painted behind them. */
const SCENE: Finish = { albedo: [0.1, 0.02, 0.1], roughness: 0.7 };

/** Where a seal's nose is from the middle of its drum, how large the ball is, and how high it is tossed. */
const NOSE = { x: 4.7, y: 6.6 },
  DRUM = 2.6,
  BALL = 1.9,
  TOSS = 3;

/** How far up each rod comes, the spring's first, and to which side of where it began. */
export const rods = (): readonly [Mesh, Mesh] => [rod(FLOOR + 0.6), rod(FLOOR + 0.6)];

export function play({ set, actor, show, shine }: Boards): Play {
  set(
    SCENE,
    at(block(STAGE.w + 1, STAGE.top - STAGE.foot + 6, 0.05, BEHIND, 1.8), 0, (STAGE.top + STAGE.foot) / 2 + 2),
  );
  // an awning, in stripes with round ends
  const flaps = (from: number) =>
    [0, 1, 2, 3].map((i) => {
      const x = -18.4 + (2 * i + from) * 5.25;
      return cut(
        [
          [x - 2.6, 16.6],
          [x - 2.6, 14],
          ...Array.from({ length: 7 }, (_, j): Vec2 => [
            x - 2.6 * Math.cos((j / 6) * Math.PI),
            13.6 - 1.6 * Math.sin((j / 6) * Math.PI),
          ]),
          [x + 2.6, 14],
          [x + 2.6, 16.6],
        ],
        BEHIND,
        1.2,
      );
    });
  set(PAINT.cream, ...flaps(0));
  set(PAINT.rose, ...flaps(1));
  const seal = (side: 1 | -1) => {
    const turn = (mesh: Mesh) => (side > 0 ? mirrored(mesh) : mesh);
    const drum = actor(at(block(8.4, DRUM, PLAYER - 0.4, 2, 0.4), 0, -DRUM / 2), side < 0 ? RED : BLUE),
      band = actor(at(block(8.6, 0.8, PLAYER - 0.4, 2.3, 0.2), 0, -DRUM / 2), PAINT.cream),
      body = actor(
        turn(
          mergeMeshes([
            shape(
              [
                [-4.3, 0.2],
                [-1.6, 0],
                [1.8, 0.1],
                [2.9, 2.2],
                [3.2, 4.4],
                [4.7, 6.3],
                [3.9, 7],
                [1.7, 6.6],
                [0.4, 4.6],
                [-1.4, 2.3],
                [-4.2, 1.3],
              ],
              PLAYER,
              1.7,
            ),
            // its tail and its fore flipper
            cut(
              [
                [-3.6, 0.4],
                [-6, 2.6],
                [-5.2, 0.6],
                [-6.4, -0.4],
              ],
              PLAYER,
              1,
            ),
            cut(
              [
                [1.2, 1.8],
                [2.6, 1.6],
                [3.6, -0.2],
                [1.6, 0],
              ],
              PLAYER,
              2.2,
            ),
          ]),
        ),
        SEAL,
      ),
      ruff = actor(turn(at(block(3.4, 1, PLAYER, 2.1, 0.4), 1.7, 3.9, -0.5)), side < 0 ? RED : BLUE),
      eye = actor(turn(at(dome(0.36, 0.3, PLAYER + 1.7, 10), 3, 6)), WHITE);
    return { side, parts: [body, ruff, eye], drum, band };
  };
  const both = [seal(-1), seal(1)],
    ball = [actor(dome(BALL, BALL, 0, 20), WHITE), actor(mergeMeshes(each3(BALL)), RED)] as const,
    stars = actor(lamp(), PAINT.lamp, 3, true);
  const top = FLOOR + 0.4 + DRUM,
    x = AXLES.seals[1][0] * 10 - NOSE.x,
    high = top + NOSE.y + THROW + BALL * 0.9;
  return ({ pose, jolt }, _light, red, blue) => {
    both.forEach(({ side, parts, drum, band }, i) => {
      const y = top + THROW * (i ? blue : red),
        px = side * AXLES.seals[1][0] * 10;
      show(drum, px, y);
      show(band, px, y);
      for (const part of parts) show(part, px, y);
    });
    const b = pose.ball;
    if (b.live) {
      const px = b.x * x,
        py = b.y >= 0 ? high + TOSS * b.y : high + b.y * (high - FLOOR - BALL);
      for (const part of ball) show(part, px, py, BEFORE, -px / 3);
    }
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(stars, x + 3 * Math.cos(a), high + 2 + 1.1 * Math.sin(a), BEFORE + 1.4, 0.55, STAR, 2 * jolt);
      }
  };
}
/** The stripes on the ball: three leaves of it. */
function each3(r: number): Mesh[] {
  return [
    each(3, (i) => {
      const a = (i / 3) * TAU;
      return up(
        cut(
          [
            [0, 0],
            [r * 0.8 * Math.cos(a), r * 0.8 * Math.sin(a)],
            [r * 0.8 * Math.cos(a + 0.9), r * 0.8 * Math.sin(a + 0.9)],
          ],
          r * 0.75,
          0.3,
        ),
        0,
      );
    }),
  ];
}
