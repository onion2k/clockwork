/** Placements of one mesh in one finish, and how many of them are live: made once, and written into each frame. */
import type { GameGroup } from 'artshape-render/game/renderer';
import type { Mesh } from 'artshape-render/mesh/types';
import type { Finish } from './finishes';
import { place, pose } from './matrix';

export type Colour = readonly [number, number, number];

export class Pool {
  count = 0;
  readonly matrices: Float32Array;
  /** The colour and roughness of each, where they are not all the finish's own. */
  readonly tints: Float32Array | null;
  /** How far down all of it is drawn from where it is told, and how far up the plate: what is let down into it is written as if it stood on it. */
  down = 0;
  aslant = 0;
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
      place(this.matrices, this.count++, x, y + this.aslant, z - this.down, angle, sx, sy, sz);
  }
  /** One that is turned about each of the three: first about x, then about y, and then as any other is. */
  pose(x: number, y: number, z: number, ax: number, ay: number, az: number, scale = 1) {
    if (this.count < this.most) pose(this.matrices, this.count++, x, y + this.aslant, z - this.down, ax, ay, az, scale);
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
  /** One that is so long and so wide, of a colour of its own: a mark of chalk, of which there are hundreds. */
  dab(x: number, y: number, z: number, angle: number, long: number, wide: number, colour: Colour, bright: number) {
    if (this.count >= this.most) return;
    const o = this.count * 4,
      t = this.tints!;
    t[o] = colour[0] * bright;
    t[o + 1] = colour[1] * bright;
    t[o + 2] = colour[2] * bright;
    t[o + 3] = this.finish.roughness;
    this.stretch(x, y, z, angle, long, wide, 1);
  }
  group(): GameGroup {
    const { albedo, roughness, surface } = this.finish;
    // what gives light of its own is a mark and not a thing, and a mark throws no shadow
    const shadow = this.finish.solid ?? !surface?.glow;
    const group = { mesh: this.mesh, matrices: this.matrices, count: this.count, albedo, roughness, surface, shadow };
    return this.tints ? { ...group, materials: this.tints } : group;
  }
}
