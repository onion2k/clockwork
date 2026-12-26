/**
 * How the plate is lit and shown: one warm lamp high at the upper left that
 * throws the shadows, a smaller one low over the tray, and dusk in the
 * metals. A machine let into the plate has two small lamps of its own, just
 * under the lip of its window, which light what is in the well and nothing on
 * the plate; they come up when it has been put right.
 */
import type { Gpu } from 'artshape-render/gpu/context';
import { LightPool } from 'artshape-render/game/lights';
import type { GameRenderer } from 'artshape-render/game/renderer';
import { bakeEnvironment } from 'artshape-render/render/env';
import { PLATE, type Vec3 } from './view';

const LAMP: Vec3 = [-94, 95, 150];

/** Where a window in the plate is, and how large. */
interface Opening {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** Lights the well under a window, by how far its own lamps are up, from 0 to 1; or where there is none, nothing. */
export type LightWell = (window: Opening | null, lit: number) => void;

/** How far under the plate's face a well's lamps hang: nothing on the plate is lit by them. */
const HUNG = -1.4;
/** How many steps they come up in. */
const STEPS = 24;

export function light(ctx: Gpu, renderer: GameRenderer): LightWell {
  renderer.look = {
    ...renderer.look,
    sunDir: [-0.52, 0.42, 0.74],
    sunColour: [0, 0, 0],
    exposure: 1.04,
    ambient: 0.62,
    occlusion: 1.6,
    occlusionRadius: 6,
    occlusionDirect: 0.35,
    shadowSoftness: 2.2,
    // four samples a pixel cost two thirds of the frame, and left bright specks along the edges of the steel
    antialias: 'fxaa',
    background: [0.004, 0.004, 0.005],
    falloffHalf: 200,
    spotSoftness: 0.026,
  };
  renderer.post = { bloom: 0.16, threshold: 1.25, knee: 0.5, vignette: 0.55, grain: 0.012, tone: 'filmic', dither: 1 };
  const env = bakeEnvironment(ctx, 'dusk', { size: 256, mips: 7 });
  renderer.setEnvironment(env.specular, env.brdf, env.mips);
  // there is no sun, and a map of its shadow is drawn and read for nothing: it was a seventh of the frame
  renderer.setSunShadow(null);
  const lamps = new LightPool(4);
  const aim: Vec3 = [PLATE.x - LAMP[0], 8 - LAMP[1], -LAMP[2]],
    far = Math.hypot(...aim);
  const own = () => {
    lamps.set(0, {
      position: LAMP,
      radius: 700,
      colour: [1, 0.8, 0.56],
      intensity: 14,
      direction: [aim[0] / far, aim[1] / far, aim[2] / far],
      cone: [6, 28],
    });
    // off to the side, so that its reflection falls beside the tray and not on a wheel lying in it
    lamps.set(1, {
      position: [-80, -30, 90],
      radius: 400,
      colour: [1, 0.82, 0.6],
      intensity: 3.8,
      direction: [0.642, -0.257, -0.722],
      cone: [8, 30],
    });
  };
  own();
  renderer.setLights(lamps, [0]);

  let was: Opening | null = null,
    up = -1;
  return (window, lit) => {
    const step = Math.round(lit * STEPS);
    if (window === was && step === up) return;
    was = window;
    up = step;
    const bright = 1 + (0.7 * step) / STEPS;
    lamps.clear();
    own();
    const hang = (i: number, across: number, high: number, colour: Vec3, intensity: number) => {
      const { x, y, w, h } = window!;
      lamps.set(i, {
        position: [x + across * w, y + high * h, HUNG],
        radius: 0.9 * Math.max(w, h) + 14,
        colour,
        intensity: intensity * bright,
        direction: [-across, -high * 1.4, -1],
        cone: [50, 84],
      });
    };
    if (window) {
      hang(2, -0.3, 0.44, [1, 0.74, 0.44], 5);
      hang(3, 0.42, -0.1, [0.62, 0.74, 1], 1.6);
    }
    renderer.setLights(lamps, [0]);
  };
}
