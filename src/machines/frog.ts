/** A frog and a rope: the spring turns the rope, and the last wheel throws the frog over it. */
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

const FROG = tin(0.1, 0.36, 0.05),
  BELLY = tin(0.55, 0.6, 0.22);
/** An egg on its side. */
const egg = (w: number, h: number, z: number, tall: number): Mesh =>
  cut(
    Array.from({ length: 20 }, (_, i): Vec2 => [
      (w / 2) * Math.cos((i / 20) * TAU),
      (h / 2) * Math.sin((i / 20) * TAU),
    ]),
    z,
    tall,
  );
const HAIR = tin(0.2, 0.07, 0.02),
  WHITE = tin(0.85, 0.82, 0.74),
  RED = tin(0.62, 0.05, 0.03),
  BLUE = tin(0.04, 0.17, 0.62);
const STAR: Colour = [1, 0.85, 0.35];
const at = (mesh: Mesh, x: number, y: number, angle = 0): Mesh => moved(mesh, x, y, angle);
/** A thing with a round to it, drawn through a few points of its edge. */
const shape = (points: readonly Vec2[], z: number, tall: number): Mesh => cut(through(points, 3), z, tall);
/** What is painted behind them. */
const SCENE: Finish = { albedo: [0.02, 0.1, 0.09], roughness: 0.7 };

/** Where the rope's crank is, and where it is taken hold of at its other end; how high its middle swings; and how high the frog goes. */
const CRANK = { x: -14, y: 4.2, r: THROW / 2 },
  FAR = 18,
  SWING = 7.4,
  JUMP = 7.2,
  BEADS = 27;

/** How far up each rod comes, the spring's first, and to which side of where it began. */
export const rods = (): readonly [Mesh, Mesh] => [rod(CRANK.y - CRANK.r), rod(FLOOR)];

export function play({ set, actor, show, shine }: Boards): Play {
  set(
    SCENE,
    at(block(STAGE.w + 1, STAGE.top - STAGE.foot + 6, 0.05, BEHIND, 1.8), 0, (STAGE.top + STAGE.foot) / 2 + 2),
  );
  set(PAINT.pond, at(block(38, 5, BEHIND, 0.3, 0.4), 0, FLOOR + 2.4));
  set(
    PAINT.leaf,
    ...[-18.4, -9.6, 11, 13.6].map((x, i) =>
      cut(
        [
          [x - 0.7, FLOOR],
          [x + 0.7, FLOOR],
          [x + [1.6, 0, 0, -0.4][i], [8, 11, 12, 9][i]],
        ],
        BEHIND,
        0.5,
      ),
    ),
  );
  set(HAIR, ...[-9.6, 11].map((x, i) => at(block(1.3, 4, BEHIND, 0.9, 0.6), x, 9.4 + i)));
  set(
    FINISH.brass,
    at(block(1.1, CRANK.y - FLOOR, PLAYER - 0.6, 0.8, 0.2), CRANK.x, (CRANK.y + FLOOR) / 2),
    at(block(1.4, CRANK.y - FLOOR + 1.4, PLAYER, 1.4, 0.3), FAR, (CRANK.y + FLOOR) / 2),
    at(disc(1.1, PLAYER, 2.2, 14), FAR, CRANK.y),
  );
  const crank = actor(
      mergeMeshes([disc(2.7, PLAYER - 0.2, 0.9, 28), at(disc(0.6, PLAYER + 0.7, 1.6, 12), 0, -CRANK.r)]),
      RED,
    ),
    // the rod has a slot across its top, for the crank's pin to go to and fro in
    yoke = actor(at(block(5.2, 1.7, ROD, 0.5, 0.5), 0, 0), RED),
    beads = [actor(dome(0.62, 0.62, 0, 10), RED, BEADS), actor(dome(0.62, 0.62, 0, 10), PAINT.cream, BEADS)] as const,
    pad = actor(at(block(7.4, 1.1, PLAYER - 0.4, 2.4, 0.4), 0, 0), BLUE);
  const Z = PLAYER;
  const green = actor(
      mergeMeshes([
        shape(
          [
            [-3, 0.4],
            [0, -0.2],
            [3, 0.4],
            [3.3, 2.6],
            [2.4, 5.2],
            [0, 5.9],
            [-2.4, 5.2],
            [-3.3, 2.6],
          ],
          Z,
          1.4,
        ),
        ...[-1, 1].flatMap((side) => [
          at(disc(1.35, Z, 1.9, 16), side * 1.7, 6),
          at(egg(3, 2.3, Z, 1.8), side * 3.1, 1.2),
          at(egg(3, 0.9, Z, 1.2), side * 3.6, 0.1),
        ]),
      ]),
      FROG,
    ),
    belly = actor(at(egg(3.6, 3.3, Z + 1.4, 0.3), 0, 1.9), BELLY),
    white = actor(mergeMeshes([-1, 1].map((side) => at(disc(0.85, Z + 1.9, 0.3, 14), side * 1.7, 6.1))), WHITE),
    dark = actor(
      mergeMeshes([
        ...[-1, 1].map((side) => at(disc(0.42, Z + 2.2, 0.2, 10), side * 1.6, 6.1)),
        at(block(3.4, 0.28, Z + 1.4, 0.3, 0.1), 0, 4.5),
      ]),
      FINISH.ink,
    ),
    bow = actor(
      mergeMeshes(
        [-1, 1].map((side) =>
          cut(
            [
              [0, 3.6],
              [side * 1.7, 4.3],
              [side * 1.7, 2.9],
            ],
            Z + 1.4,
            0.7,
          ),
        ),
      ),
      BLUE,
    ),
    stars = actor(lamp(), PAINT.lamp, 3, true);
  const middle = AXLES.frog[1][0] * 10,
    half = (FAR - CRANK.x) / 2,
    centre = (FAR + CRANK.x) / 2;
  return ({ pose, jolt }, _light, red, blue) => {
    const u = pose.red * TAU;
    show(crank, CRANK.x, CRANK.y, 0, u);
    show(yoke, CRANK.x, CRANK.y - CRANK.r + THROW * red);
    for (let i = 0; i < BEADS; i++) {
      const t = (i + 0.5) / BEADS,
        out = Math.sin(Math.PI * t) ** 0.7,
        x = centre + half * (2 * t - 1);
      show(beads[i % 2], x, CRANK.y - SWING * out * Math.cos(u), 3 + 3 * out * Math.sin(u));
    }
    const thrown = THROW * blue;
    show(pad, middle, FLOOR + 0.4 + thrown);
    const lies = pose.down,
      y = FLOOR + 1 + Math.max(thrown, JUMP * pose.blue) + 1.6 * Math.sin(lies * 1.4);
    for (const part of [green, belly, white, dark, bow]) show(part, middle + 2.6 * lies, y, 0, 1.5 * lies);
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(stars, middle - 3 + 3 * Math.cos(a), y + 6 + 1.1 * Math.sin(a), BEFORE + 1.4, 0.55, STAR, 2 * jolt);
      }
  };
}
