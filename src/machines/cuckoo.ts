/** A cuckoo and its door: the spring lifts the door, and the last wheel swings the bird out. */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved } from '../cogs';
import { dome, lamp, PAINT, through, tin } from '../craft';
import { FINISH, type Finish } from '../finishes';
import { AXLES } from '../level';
import type { Colour } from '../pool';
import { block, cut, disc } from '../sheet';
import { STAGE } from '../stage';
import { BEFORE, BEHIND, FLOOR, PLAYER, ROD, THROW, rod, type Boards, type Play } from './boards';

const TAU = Math.PI * 2;

const STRAW = tin(0.7, 0.42, 0.1);
const WHITE = tin(0.85, 0.82, 0.74),
  RED = tin(0.62, 0.05, 0.03),
  BLUE = tin(0.04, 0.17, 0.62);
const STAR: Colour = [1, 0.85, 0.35];
const at = (mesh: Mesh, x: number, y: number, angle = 0): Mesh => moved(mesh, x, y, angle);
/** A thing with a round to it, drawn through a few points of its edge. */
const shape = (points: readonly Vec2[], z: number, tall: number): Mesh => cut(through(points, 3), z, tall);
/** What is painted behind them. */
const SCENE: Finish = { albedo: [0.03, 0.09, 0.17], roughness: 0.7 };

/** The door's hinge, and the foot of the arm that the bird is on the end of; and how far from either its rod takes hold of it. */
const HINGE = { x: 5.4, y: 8.4 },
  PIVOT = { x: 3.9, y: FLOOR },
  REACH = 10,
  HORN = 2.6;
/** How far round, from half way, what a rod is lifted by turns either of them. */
const swung = (lifted: number) => Math.asin((THROW * (lifted - 0.5)) / HORN);

/** How far up each rod comes, the spring's first, and to which side of where it began. */
export const rods = (): readonly [Mesh, Mesh] => [
  rod(HINGE.y - THROW / 2 - 0.3, HINGE.x + HORN - AXLES.cuckoo[0][0] * 10),
  rod(PIVOT.y - THROW / 2 - 0.3, PIVOT.x - HORN - AXLES.cuckoo[1][0] * 10, PIVOT.y - THROW / 2 - 0.4),
];

export function play({ set, actor, show, shine }: Boards): Play {
  set(
    SCENE,
    at(block(STAGE.w + 1, STAGE.top - STAGE.foot + 6, 0.05, BEHIND, 1.8), 0, (STAGE.top + STAGE.foot) / 2 + 2),
  );
  // a moon and a tree, and the house, which is seen into
  set(PAINT.cream, at(disc(2.1, BEHIND, 0.3, 24), 15.5, 12.4));
  set(
    PAINT.tree,
    ...[0, 1, 2].map((i) =>
      cut(
        [
          [14 + i, 1 + i * 3.4],
          [21 - i, 1 + i * 3.4],
          [17.5, 7.5 + i * 3],
        ],
        BEHIND,
        0.4 + i * 0.2,
      ),
    ),
  );
  set(PAINT.wood, at(block(1.2, 6, BEHIND, 0.3, 0.2), 17.5, -1.5), at(block(21, 14, BEHIND, 0.5, 0.3), -5.2, 2.6));
  set(PAINT.night, at(block(17.6, 11.4, BEHIND, 0.7, 0.3), -5.2, 2.3));
  set(
    PAINT.plank,
    at(block(1.6, 13.4, PLAYER, 1.8, 0.2), -15.4, 2.4),
    // over the door, and the sill under it
    at(block(1.4, 1.2, PLAYER, 1.8, 0.2), 5.2, 9),
    at(block(1.4, 4.6, PLAYER - 0.6, 0.8, 0.2), 5.2, FLOOR + 2.3),
  );
  const slope = Math.atan2(6, 12.6);
  set(
    RED,
    at(block(17, 1.8, PLAYER, 2.6, 0.3), -11.4, 11.4, slope),
    at(block(17, 1.8, PLAYER, 2.6, 0.3), 1.2, 11.4, -slope),
  );
  set(STRAW, at(disc(1.4, BEHIND + 0.4, 0.5, 20), -5.1, 11));

  const flap = actor(
      mergeMeshes([
        at(block(0.9, 7.6, PLAYER, 2.4, 0.3), 0, -3.9),
        at(block(1.5, 1.3, PLAYER + 2.4, 0.4, 0.2), 0, -5),
        disc(0.8, PLAYER, 3, 14),
      ]),
      PAINT.red,
    ),
    horn = actor(mergeMeshes([at(block(HORN + 0.6, 0.8, ROD - 0.6, 0.6, 0.2), HORN / 2, 0)]), FINISH.axle, 2),
    arm = actor(
      mergeMeshes([at(block(1, REACH, PLAYER, 0.7, 0.3), 0, REACH / 2), disc(1.1, PLAYER, 1, 16)]),
      FINISH.brass,
    );
  const Z = PLAYER + 1;
  const body = actor(
      shape(
        [
          [-2.9, -0.3],
          [-0.9, -2],
          [1.4, -1.6],
          [2.3, 0.4],
          [2.6, 1.9],
          [1.7, 3.2],
          [0.2, 2.7],
          [-0.7, 1.1],
        ],
        Z,
        1.6,
      ),
      BLUE,
    ),
    wing = actor(
      shape(
        [
          [-5, 0.1],
          [-2.4, 1.3],
          [0.5, 0.9],
          [0.9, -0.5],
          [-1, -1.1],
        ],
        Z + 1.6,
        0.6,
      ),
      PAINT.wing,
    ),
    beak = actor(
      cut(
        [
          [2.3, 1.2],
          [3.9, 1.7],
          [2.3, 2.4],
        ],
        Z,
        1.2,
      ),
      PAINT.orange,
    ),
    eye = actor(at(dome(0.5, 0.4, Z + 1.6, 12), 1.5, 2.1), WHITE),
    stars = actor(lamp(), PAINT.lamp, 3, true);
  return ({ pose, jolt }, light, red, blue) => {
    const open = swung(pose.red),
      s = swung(pose.blue),
      x = PIVOT.x + REACH * Math.sin(s),
      y = PIVOT.y + REACH * Math.cos(s),
      shake = 0.12 * jolt * Math.sin(jolt * 22);
    show(flap, HINGE.x, HINGE.y, 0, open - swung(0) + shake);
    show(horn, HINGE.x, HINGE.y, 0, swung(red));
    show(horn, PIVOT.x, PIVOT.y, 0, Math.PI - swung(blue));
    show(arm, PIVOT.x, PIVOT.y, 0, -s);
    // it bobs as it calls, and always sits the right way up
    const nod = shake * 2 + (pose.blue > 0.9 ? 0.16 * Math.sin(light * 3) : 0);
    for (const part of [body, wing, beak, eye]) show(part, x, y, 0, nod);
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(stars, x + 2 + 3 * Math.cos(a), y + 4.4 + 1.1 * Math.sin(a), BEFORE + 1, 0.55, STAR, 2 * jolt);
      }
  };
}
