/**
 * How the plate is lit and shown: one warm lamp high at the upper left that
 * throws the shadows, a smaller one low over the tray, and dusk in the
 * metals. It sets the renderer up once and is asked for nothing again.
 */
import type { Gpu } from 'artshape-render/gpu/context';
import { LightPool } from 'artshape-render/game/lights';
import type { GameRenderer } from 'artshape-render/game/renderer';
import { bakeEnvironment } from 'artshape-render/render/env';
import { PLATE, type Vec3 } from './view';

const LAMP: Vec3 = [-94, 95, 150];

export function light(ctx: Gpu, renderer: GameRenderer) {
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
  const lamps = new LightPool(2);
  const aim: Vec3 = [PLATE.x - LAMP[0], 8 - LAMP[1], -LAMP[2]],
    far = Math.hypot(...aim);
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
  renderer.setLights(lamps, [0]);
}
