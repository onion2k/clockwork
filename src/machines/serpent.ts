/** A sea serpent on a row of rods: a stand-in, until it is carved. */
import type { Mesh } from 'artshape-render/mesh/types';
import { ball, DYE, dyed, VARNISH } from '../carve';
import { AXLES } from '../level';
import { ROD, shaft, THROW, type Boards, type Play } from './boards';

/** How far off the back of the well each shaft stands. */
export const stands = [ROD, ROD] as const;
export const rods = (): readonly [Mesh, Mesh] => [shaft(2, DYE.red), shaft(2, DYE.blue)];

export function play({ actor, show }: Boards): Play {
  const balls = AXLES.serpent.map((_, i) => actor(dyed(ball(1.6), i ? DYE.blue : DYE.red), VARNISH));
  return (_stage, _light, red, blue) => {
    [red, blue].forEach((v, i) => {
      show(balls[i], AXLES.serpent[i][0] * 10, 2 + THROW * (v - Math.floor(v)), ROD);
    });
  };
}
