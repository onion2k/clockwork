/**
 * How the wheels' metal is worked, read from the relief as the picture lays it on. The marks of the lathe were deep,
 * uneven and right across the teeth and the spokes, and brass looked like sawn wood.
 */
import type { Relief } from 'artshape-render/game/surface';
import { beforeAll, describe, expect, it } from 'vitest';
import { reliefs, turned } from '../src/finishes';
import type { Size } from '../src/level';
import { seeded } from '../src/random';
import { MODULE, rounds } from '../src/teeth';
import { UNIT } from '../src/view';

// made as the tests run and not as they load, where the mutation gate would not see it go wrong
let layers: Relief[];
beforeAll(() => {
  layers = reliefs(seeded(7));
});

/** How far the metal of a wheel of this size leans at so far out from its middle: outward is more than nought. */
function lean(size: Size, r: number, angle: number): number {
  const { relief, scale, slope } = turned('brass', size).surface!,
    { side, data } = layers[relief! - 1];
  const c = Math.cos(angle),
    s = Math.sin(angle);
  // between the middles of four texels, as the renderer reads it
  const u = r * c * scale! * side - 0.5,
    v = r * s * scale! * side - 0.5,
    x = Math.floor(u),
    y = Math.floor(v);
  // a byte says level as 127 or 128, there being none between
  const texel = (i: number, j: number, way: number) => {
    const b = data[(((j + side) % side) * side + ((i + side) % side)) * 4 + way];
    return Math.abs(b - 127.5) < 1 ? 0 : b / 127.5 - 1;
  };
  const read = (way: number) =>
    (texel(x, y, way) * (1 - u + x) + texel(x + 1, y, way) * (u - x)) * (1 - v + y) +
    (texel(x, y + 1, way) * (1 - u + x) + texel(x + 1, y + 1, way) * (u - x)) * (v - y);
  return (read(0) * c + read(1) * s) * slope!;
}

describe.each([1, 2, 3, 4] as const)('the metal of a wheel of size %i', (size) => {
  const angles = [0.3, 1.1, 2.9, 4, 5.6];
  /** The most it leans anywhere between two rounds. */
  const most = (from: number, to: number) => {
    let far = 0;
    for (let r = from; r < to; r += 0.02) for (const a of angles) far = Math.max(far, Math.abs(lean(size, r, a)));
    return far;
  };

  it('is plain on its teeth, its spokes and its hub', () => {
    const { hub, disc, ring, root } = rounds(size),
      tip = size * UNIT + MODULE,
      // the texel or two that the edge of a mark is told in
      edge = 0.2;
    expect(most(root + edge, tip)).toBe(0);
    expect(most(disc + edge, ring - edge)).toBe(0);
    expect(most(0, hub - edge)).toBe(0);
  });
  it('is turned on its ring and round its hub, and no deeper than catches the light', () => {
    const { hub, disc, ring, root } = rounds(size);
    for (const [from, to] of [
      [ring, root],
      [hub, disc],
    ])
      if (to - from > 1) {
        expect(most(from, to)).toBeGreaterThan(0.025);
        expect(most(from, to)).toBeLessThan(0.06);
      }
  });
  it('is told steep enough that a byte has steps for it, or a seam shows where it turns from one side to the other', () => {
    const { data } = layers[turned('steel', size).surface!.relief! - 1];
    expect(data.reduce((far, b, i) => (i % 4 < 2 ? Math.max(far, Math.abs(b - 127.5)) : far), 0)).toBeGreaterThan(64);
  });
  it('has the same mark all the way round', () => {
    const { ring, root } = rounds(size);
    for (let r = ring + 0.5; r < root - 0.5; r += 0.05)
      for (const a of angles) expect(Math.abs(lean(size, r, a) - lean(size, r, 0.7))).toBeLessThan(0.012);
  });
});
