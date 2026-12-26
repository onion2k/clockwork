/** Placements of one mesh in one finish, and how many of them are live: made once, and written into each frame. */
import type { GameGroup } from 'artshape-render/game/renderer';
import type { Mesh } from 'artshape-render/mesh/types';
import type { Finish } from './finishes';
import { place } from './matrix';

export type Colour = readonly [number, number, number];

export class Pool {
  count = 0;
  readonly matrices: Float32Array;
  /** The colour and roughness of each, where they are not all the finish's own. */
  readonly tints: Float32Array | null;
  /** How much less high all of it is drawn than it is told, and how far down: what is let down into the plate is written as if it stood on it. */
  flat = 1;
  down = 0;
  constructor(
    readonly mesh: Mesh,
    readonly finish: Finish,
    readonly most: number,
    tinted = false,
  ) {
    this.matrices = new Float32Array(most * 16);
    this.tints = tinted ? new Float32Array(most * 4) : null;
  }
  add(x: number, y: number, z: number, angle = 0, scale = 1) {
    this.stretch(x, y, z, angle, scale, scale, scale);
  }
  /** One that is not as large every way. */
  stretch(x: number, y: number, z: number, angle: number, sx: number, sy: number, sz: number) {
    if (this.count < this.most)
      place(this.matrices, this.count++, x, y, z * this.flat - this.down, angle, sx, sy, sz * this.flat);
  }
  /** One of a colour of its own, so many times as bright. */
  tint(x: number, y: number, z: number, angle: number, scale: number, colour: Colour, bright: number) {
    if (this.count >= this.most) return;
    const o = this.count * 4,
      t = this.tints!;
    for (let k = 0; k < 3; k++) t[o + k] = colour[k] * bright;
    t[o + 3] = this.finish.roughness;
    this.add(x, y, z, angle, scale);
  }
  group(): GameGroup {
    const { albedo, roughness, surface } = this.finish;
    // what gives light of its own is a mark and not a thing, and a mark throws no shadow
    const shadow = !surface?.glow;
    const group = { mesh: this.mesh, matrices: this.matrices, count: this.count, albedo, roughness, surface, shadow };
    return this.tints ? { ...group, materials: this.tints } : group;
  }
}
