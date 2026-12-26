/** What the machines are carved from: that each shape is closed to the eye and faces out, so that it is lit as a thing with a form. */
import type { Mesh } from 'artshape-render/mesh/types';
import { describe, expect, it } from 'vitest';
import {
  ball,
  blocked,
  carved,
  darker,
  dyed,
  faded,
  lathed,
  limb,
  mixed,
  oval,
  raked,
  rise,
  shaded,
  sheet,
  shifted,
  sized,
  tipped,
  walled,
} from '../src/carve';
import { pose } from '../src/matrix';

const points = ({ positions: p, normals: n }: Mesh) =>
  Array.from({ length: p.length / 3 }, (_, i) => ({
    p: [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as const,
    n: [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]] as const,
  }));
const dot = (a: readonly number[], b: readonly number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0);

const SHAPES: Record<string, () => Mesh> = {
  ball: () => ball(2, 3, 1),
  carved: () => carved(oval(6, 4), 1, 2),
  plank: () => carved(oval(6, 4), 1, 2, { edge: 0.2, swell: 0 }),
  blocked: () => blocked(5, 3, 0, 2),
  barrel: () => lathed([[0, 0], [2, 0], [2.4, 1.5], [2, 3], [0, 3]], 1), // prettier-ignore
  limb: () => limb([[0, 0, 0], [2, 1, 0], [3, 3, 1]], [1, 0.8, 0.5]), // prettier-ignore
};

describe('what the machines are carved from', () => {
  it.each(Object.entries(SHAPES))(
    'is a %s of numbers, each place facing one way, and that out from its middle',
    (_, make) => {
      const all = points(make()),
        middle = [0, 1, 2].map((k) => all.reduce((sum, { p }) => sum + p[k], 0) / all.length);
      let out = 0;
      for (const { p, n } of all) {
        expect(p.every(Number.isFinite)).toBe(true);
        expect(Math.hypot(...n)).toBeCloseTo(1, 3);
        if (dot(p.map((v, k) => v - middle[k]), n) > -1e-3) out++; // prettier-ignore
      }
      // an elbow has an inside to it, and nothing else does
      expect(out / all.length).toBeGreaterThan(0.85);
    },
  );

  it('stands on what it is told and is as tall, with its swell over that', () => {
    const z = points(carved(oval(6, 4), 1, 2, { edge: 0.5, swell: 0.7 })).map(({ p }) => p[2]);
    expect(Math.min(...z)).toBe(1);
    expect(Math.max(...z)).toBeCloseTo(3.7, 5);
    const flat = points(blocked(5, 3, 0, 2)).map(({ p }) => p[2]);
    expect(Math.max(...flat)).toBeCloseTo(2, 5);
  });

  it('goes along the axis it is told, from nought', () => {
    const spool = [[0, 0], [1, 0], [1, 4], [0, 4]] as [number, number][]; // prettier-ignore
    for (const axis of [0, 1, 2] as const) {
      const all = points(lathed(spool, axis));
      const along = all.map(({ p }) => p[axis]);
      expect(Math.min(...along)).toBeCloseTo(0, 5);
      expect(Math.max(...along)).toBeCloseTo(4, 5);
    }
  });

  it('has round ends on a limb, half as far again out as it is thick there', () => {
    const y = points(limb([[0, 0, 0], [0, 5, 0]], [1, 0.5])).map(({ p }) => p[1]); // prettier-ignore
    expect(Math.min(...y)).toBeCloseTo(-1, 1);
    expect(Math.max(...y)).toBeCloseTo(5.5, 1);
  });

  it('is turned the same as a thing that moves is, about each of the three', () => {
    const at = [0.3, -0.7, 1.1] as const,
      m = new Float32Array(16);
    pose(m, 0, 1, 2, 3, ...at, 2);
    const mesh = shifted(tipped(tipped(tipped(sized(ball(1, 2, 3), 2), 0, at[0]), 1, at[1]), 2, at[2]), 1, 2, 3),
      was = points(ball(1, 2, 3));
    points(mesh).forEach(({ p }, i) => {
      for (let r = 0; r < 3; r++)
        expect(p[r]).toBeCloseTo(m[r] * was[i].p[0] + m[4 + r] * was[i].p[1] + m[8 + r] * was[i].p[2] + m[12 + r], 3);
    });
  });

  it('is leant to the front with what it faces: a side of it still looks out, and square off it', () => {
    const plain = points(blocked(4, 4, 0, 3)),
      leant = points(raked(blocked(4, 4, 0, 3), 0.5));
    plain.forEach(({ p: [x, y, z], n }, i) => {
      expect(leant[i].p[0]).toBeCloseTo(x, 5);
      expect(leant[i].p[1]).toBeCloseTo(y - 0.5 * z, 5);
      expect(leant[i].p[2]).toBeCloseTo(z, 5);
      expect(Math.hypot(...leant[i].n)).toBeCloseTo(1, 4);
      // two ways along what it faces were square to that, and leant as it is they still are
      const [u, v, w] = n;
      for (const [a, b, c] of [
        [v, -u, 0],
        [0, w, -v],
        [w, 0, -u],
      ])
        // prettier-ignore
        expect(dot([a, b - 0.5 * c, c], leant[i].n)).toBeCloseTo(0, 4);
    });
  });
  it('is painted a place at a time: a colour, one that goes over to another, and a shade', () => {
    const at = (mesh: Mesh, v: number) => Array.from(mesh.surface!.subarray(v * 8, v * 8 + 8));
    const mesh = dyed(ball(1), [0.5, 0.25, 0.1], { rough: 0.5, metal: 1, glow: 0.25 });
    [1, 0.5, 0.2, 1, 0, 1, 0.5, 0.25].forEach((v, i) => expect(at(mesh, 3)[i]).toBeCloseTo(v, 5));
    faded(mesh, 1, -1, 1, [0, 0, 0], [1, 1, 1]);
    shaded(mesh, 1, -1, 1, 0.2);
    points(mesh).forEach(({ p }, v) => {
      if (p[1] > 0.999) expect(at(mesh, v).slice(0, 4).map((x) => Math.round(x * 100) / 100)).toEqual([2, 2, 2, 1]); // prettier-ignore
      if (p[1] < -0.999) expect(at(mesh, v).slice(0, 4).map((x) => Math.round(x * 100) / 100)).toEqual([0, 0, 0, 0.2]); // prettier-ignore
    });
  });

  it('has a well’s side face into it, all the way round and down', () => {
    const line = oval(20, 10, 32).map(([x, y]): [number, number] => [x, y]);
    for (const { p, n } of points(
      walled(line, [
        [0, 0],
        [0, -5],
        [-1, -9],
      ]),
    ))
      // prettier-ignore
      expect(p[0] * n[0] + p[1] * n[1]).toBeLessThan(0);
  });

  it('is a sheet that faces us, and is bent and painted by how far across it and up it is', () => {
    const flat = points(sheet(2, 1, (u, v) => [u * 4, v * 3, 0]));
    expect(flat.map(({ p }) => p)).toEqual([[0, 0, 0], [2, 0, 0], [4, 0, 0], [0, 3, 0], [2, 3, 0], [4, 3, 0]]); // prettier-ignore
    for (const { n } of flat) expect(n[2]).toBeCloseTo(1);

    const mesh = sheet(1, 1, (u, v) => [u, v, 0], (u) => [u, 0.5, 0], { metal: 1, rough: 0.4, glow: 0.2 }); // prettier-ignore
    expect(Array.from(mesh.surface!.slice(8, 16)).map((v) => +v.toFixed(3))).toEqual([2, 1, 0, 1, 0, 1, 0.4, 0.2]);
  });
  it('is a sheet that meets itself with no seam, where it goes all the way round', () => {
    const tube = points(
      sheet(12, 2, (u, v) => [Math.sin(u * 2 * Math.PI) * (2 + v), v * 5, Math.cos(u * 2 * Math.PI) * (2 + v)]),
    );
    for (const row of [0, 13, 26]) {
      const [a, b] = [tube[row], tube[row + 12]];
      for (let k = 0; k < 3; k++) {
        expect(a.p[k]).toBeCloseTo(b.p[k], 5);
        expect(a.n[k]).toBeCloseTo(b.n[k], 5);
      }
      expect(a.n[2]).toBeGreaterThan(0.9);
    }
  });
  it('is of one colour with some of another in it, or more or less bright', () => {
    expect(mixed([0, 0.2, 1], [1, 0.4, 0], 0.25).map((v) => +v.toFixed(3))).toEqual([0.25, 0.25, 0.75]);
    expect(mixed([0, 0, 0], [1, 1, 1], 7)).toEqual([1, 1, 1]);
    expect(darker([0.4, 0.2, 0.1], 0.5)).toEqual([0.2, 0.1, 0.05]);
  });
  it('goes from one thing to another gently, and no further', () => {
    expect([1, 2, 3, 4, 5].map((v) => rise(2, 4, v))).toEqual([0, 0, 0.5, 1, 1]);
    expect(rise(0, 1, 0.1)).toBeLessThan(0.1);
  });
});
