/** Two smiths at one anvil: what lifts their hammers is a rod under each arm. */
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  carved,
  dabbed,
  dyed,
  DYE,
  faded,
  lathed,
  limb,
  metalled,
  oval,
  shifted,
  sized,
  tipped,
  VARNISH,
} from '../carve';
import { moved } from '../cogs';
import { lamp, mirrored, PAINT, through, tin } from '../craft';
import { FINISH, finished, type Finish } from '../finishes';
import type { Colour } from '../pool';
import { block, disc } from '../sheet';
import { STAGE } from '../stage';
import { BEFORE, BEHIND, FLOOR, PLAYER, THROW, rod, type Boards, type Play } from './boards';

const FIRE: Colour = [1, 0.32, 0.05],
  SPARK: Colour = [1, 0.75, 0.3];
const SKIN = tin(0.62, 0.34, 0.2);
const at = (mesh: Mesh, x: number, y: number, angle = 0): Mesh => moved(mesh, x, y, angle);
/** What is painted behind them. */
const SCENE: Finish = { albedo: [0.07, 0.022, 0.012], roughness: 0.8 };

/** Where a smith's arm is from the middle, how long it is to the head of the hammer, and where along it the rod is. */
const SHOULDER = { x: 13, y: 3.4 },
  ARM = 12.2,
  REST = -0.025;

/** How far up each rod comes, the spring's first, and to which side of where it began. */
export const rods = (): readonly [Mesh, Mesh] => [rod(SHOULDER.y - 0.7), rod(SHOULDER.y - 0.7)];

export function play({ set, actor, show, shine }: Boards): Play {
  set(
    SCENE,
    at(block(STAGE.w + 1, STAGE.top - STAGE.foot + 6, 0.05, BEHIND, 1.8), 0, (STAGE.top + STAGE.foot) / 2 + 2),
  );
  // the hearth behind them, and the anvil between
  set(
    PAINT.slate,
    at(block(15, 12, BEHIND, 0.5, 5), 0, 5),
    at(block(5.4, 8, BEHIND, 0.4, 0.4), 0, 12.2),
    at(block(18, 1.4, BEHIND, 0.9, 0.3), 0, -1),
  );
  set(
    FINISH.axle,
    at(block(9.4, 2, PLAYER, 2.4, 0.3), 0, -0.7),
    at(block(3.6, 1.6, PLAYER, 1.8, 0.2), 0, -2.3),
    at(block(6.6, 1.3, PLAYER, 2.4, 0.3), 0, FLOOR + 0.6),
  );
  const smith = (side: 1 | -1) => {
    const from = (mesh: Mesh, x: number, y: number, z: number) => shifted(mesh, side * x, y, z),
      coat = side < 0 ? DYE.red : DYE.blue,
      Z = 6.5;
    set(
      VARNISH,
      // his boots and legs
      ...[13.6, 16.8].flatMap((x) => [
        from(
          dyed(
            limb(
              [
                [0, 0.4, 0],
                [0, 3.6, 0],
              ],
              [0.95, 1.15],
            ),
            DYE.walnut,
          ),
          x,
          FLOOR,
          Z,
        ),
        from(dyed(ball(1.2, 0.8, 1.7, 16), DYE.soot), x - 0.3, FLOOR + 0.7, Z + 0.6),
      ]),
      // his coat, wide at the hem
      from(
        faded(
          sized(
            lathed(
              [
                [0, 0],
                [3.2, 0],
                [3.35, 0.5],
                [3.1, 2.6],
                [2.7, 4.8],
                [1.5, 6.3],
                [0, 6.6],
              ],
              1,
              28,
            ),
            1,
            1,
            0.8,
          ),
          1,
          0,
          3.5,
          [coat[0] * 0.5, coat[1] * 0.5, coat[2] * 0.5],
          coat,
        ),
        15.2,
        FLOOR + 2.9,
        Z,
      ),
      // an apron of leather, and the belt of it
      from(dyed(carved(oval(3.6, 5.2, 20), 0, 0.5, { edge: 0.4, swell: 0.5 }), DYE.oak), 14.7, FLOOR + 5.2, Z + 2.1),
      // his head, with a nose, cheeks and an ear, and his beard down his front
      from(
        dabbed(
          dabbed(dyed(ball(2.05, 2.15, 1.95, 24), DYE.skin), [-side * 1.5, -0.5, 1.2], 1.3, DYE.blush, 0.8),
          [side * 0.4, -0.6, 1.9],
          1.2,
          DYE.blush,
          0.6,
        ),
        14.6,
        7.9,
        Z + 0.3,
      ),
      from(dyed(ball(0.62, 0.55, 0.6, 12), DYE.blush), 12.7, 7.7, Z + 1.3),
      from(dyed(ball(0.4, 0.6, 0.45, 10), DYE.skin), 16.3, 7.7, Z + 0.9),
      from(
        dyed(
          carved(
            through(
              [
                [-side * 1.9, 1],
                [-side * 0.4, 0.5],
                [side * 1.7, 1.3],
                [side * 1.5, -1.6],
                [-side * 0.5, -3.6],
                [-side * 1.8, -1.4],
              ],
              4,
            ),
            0,
            1.5,
            { edge: 1.2, swell: 0.7 },
          ),
          DYE.hair,
        ),
        14.2,
        6.6,
        Z + 0.9,
      ),
      ...[13.1, 14.5].flatMap((x) => [
        from(dyed(ball(0.42, 0.46, 0.3, 12), DYE.ivory), x, 8.35, Z + 2),
        from(dyed(ball(0.22, 0.26, 0.2, 10), DYE.ink), x - 0.1, 8.35, Z + 2.25),
        from(
          tipped(
            dyed(
              limb(
                [
                  [-0.55, 0, 0],
                  [0.55, 0.05, 0],
                ],
                0.2,
                8,
              ),
              DYE.hair,
            ),
            2,
            side * 0.25,
          ),
          x,
          9.05,
          Z + 2.05,
        ),
      ]),
      // his cap
      from(
        dyed(
          lathed(
            [
              [0, 0],
              [2.3, 0],
              [2.4, 0.5],
              [2.15, 0.75],
              [1.9, 1.6],
              [1, 2.3],
              [0, 2.45],
            ],
            1,
            24,
          ),
          coat,
        ),
        14.7,
        8.9,
        Z + 0.2,
      ),
      from(metalled(ball(0.4, 0.4, 0.4, 10), DYE.brass), 14.7, 11.4, Z + 0.2),
    );
    const turn = (mesh: Mesh) => (side > 0 ? mirrored(mesh) : mesh);
    return {
      sleeve: actor(
        turn(mergeMeshes([disc(1.1, PLAYER + 1.6, 0.9, 14), at(block(5.4, 1.5, PLAYER + 1.6, 0.9, 0.6), 2.6, 0)])),
        SKIN,
      ),
      handle: actor(turn(at(block(8, 0.8, PLAYER + 1.7, 0.6, 0.2), 8, 0)), PAINT.plank),
      head: actor(turn(at(block(2.8, 3.8, PLAYER + 1.2, 1.7, 0.3), ARM, 0)), FINISH.iron),
      side,
    };
  };
  const both = [smith(-1), smith(1)],
    fire = actor(lamp(), PAINT.lamp, 5, true),
    iron = actor(finished(block(4, 0.9, PLAYER + 0.4, 1.6, 0.3), 1, 1, 1), PAINT.lamp, 1, true),
    sparks = actor(lamp(), PAINT.lamp, 7, true);
  return ({ pose, sparks: since, jolt }, light) => {
    [-3.4, -1.7, 0, 1.7, 3.4].forEach((x, i) => {
      shine(fire, x, 1.6 + (i % 2) * 1.3, 0.9, 1.6 - Math.abs(x) * 0.2, FIRE, 0.35 + 0.9 * light);
    });
    shine(iron, 0, 0.75, 0, 1, FIRE, 1.1 + 1.6 * Math.exp(-4 * since) + 0.5 * light);
    both.forEach(({ sleeve, handle, head, side }, i) => {
      const up = i ? pose.blue : pose.red,
        angle = Math.asin(REST + (THROW * up) / (SHOULDER.x - 8.5)) + 0.07 * jolt * Math.sin(jolt * 22 + i),
        x = side * SHOULDER.x;
      for (const part of [sleeve, handle, head]) show(part, x, SHOULDER.y, 0, -side * angle);
    });
    if (since < 0.5)
      for (let i = 0; i < 7; i++) {
        const way = (i - 3) * 4.6,
          high = jolt > 0.05 ? 4.6 : 1.6;
        shine(
          sparks,
          way * since,
          high + (15 + ((i * 5) % 7)) * since - 42 * since * since,
          BEFORE + 1,
          0.42 * (1 - 1.6 * since),
          SPARK,
          2.4,
        );
      }
  };
}
