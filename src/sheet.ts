/**
 * Small things cut from a sheet, with a slope round the upper edge for the light
 * to catch: what the rigs are mostly made of.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import type { Vec2 } from 'artshape-render/geom/types';
import type { Mesh } from 'artshape-render/mesh/types';
import { wound } from './craft';
import { finished } from './finishes';
import { roundRect } from './window';

/** How wide the slope is round the edge of a sheet: what catches the light, on something this small. */
const SLOPE = 0.16;

/**
 * Something cut from a sheet, standing on `z`, with a slope round its upper edge and nothing under it. There are
 * hundreds of these on a plate, all small, and none is seen but from over it: this is a tenth or less of what one of the
 * player's own is. Its outline has to be seen the whole way round from its middle.
 */
export function cut(outline: readonly Vec2[], z: number, tall: number, slope = SLOPE): Mesh {
  const o = wound([...outline]),
    n = o.length,
    top = z + tall,
    out = o.map(([x, y], i): Vec2 => {
      const [u, v] = o[(i + 1) % n],
        long = Math.hypot(u - x, v - y) || 1;
      return [(v - y) / long, (x - u) / long];
    });
  // each corner is drawn in by both of the sides that meet at it
  const inner = o.map(([x, y], i): Vec2 => {
    const [ax, ay] = out[(i + n - 1) % n],
      [bx, by] = out[i],
      k = slope / Math.max(0.5, 1 + ax * bx + ay * by);
    return [x - (ax + bx) * k, y - (ay + by) * k];
  });
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const point = (x: number, y: number, h: number, normal: readonly number[]) => {
    positions.push(x, y, h);
    normals.push(...normal);
    return positions.length / 3 - 1;
  };
  const UPRIGHT = [0, 0, 1],
    mean = (k: 0 | 1) => o.reduce((sum, p) => sum + p[k], 0) / n,
    middle = point(mean(0), mean(1), top, UPRIGHT),
    face = inner.map(([x, y]) => point(x, y, top, UPRIGHT));
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n,
      [nx, ny] = out[i],
      lean = [nx * Math.SQRT1_2, ny * Math.SQRT1_2, Math.SQRT1_2],
      quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, a, c, d);
    indices.push(middle, face[i], face[next]);
    quad(
      point(...o[i], top - slope, lean),
      point(...o[next], top - slope, lean),
      point(...inner[next], top, lean),
      point(...inner[i], top, lean),
    );
    quad(
      point(...o[i], z, [nx, ny, 0]),
      point(...o[next], z, [nx, ny, 0]),
      point(...o[next], top - slope, [nx, ny, 0]),
      point(...o[i], top - slope, [nx, ny, 0]),
    );
  }
  const mesh: Mesh = {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    uvs: new Float32Array((positions.length / 3) * 2),
    indices: Uint32Array.from(indices),
  };
  return finished(mesh, 1, 1);
}
/** A disc, and a block with its corners taken off. */
export const disc = (r: number, z: number, tall: number, n = 24): Mesh => cut(circleOutline(r, n), z, tall);
export const block = (w: number, h: number, z: number, tall: number, corner = 0.2): Mesh =>
  cut(roundRect(w, h, corner, 2), z, tall, Math.min(SLOPE, w / 5, h / 5, tall / 3));
