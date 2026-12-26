/** Two bears with a saw between them: a stand-in, until it is carved. */
import type { Mesh } from 'artshape-render/mesh/types';
import { ball, DYE, dyed, lathed, shifted, VARNISH } from '../carve';
import { AXLES } from '../level';
import { FOOT, ROD, THROW, type Boards, type Play } from './boards';

const stick = (): Mesh =>
  shifted(
    lathed(
      [
        [0, FOOT],
        [0.8, FOOT],
        [0.8, 0],
        [0, 0],
      ],
      1,
      14,
    ),
    0,
    0,
    ROD,
  );
export const rods = (): readonly [Mesh, Mesh] => [stick(), stick()];

export function play({ actor, show }: Boards): Play {
  const balls = AXLES.bears.map((_, i) => actor(dyed(ball(1.6), i ? DYE.blue : DYE.red), VARNISH));
  return (_stage, _light, red, blue) => {
    [red, blue].forEach((v, i) => {
      show(balls[i], AXLES.bears[i][0] * 10, 2 + THROW * v, ROD);
    });
  };
}
