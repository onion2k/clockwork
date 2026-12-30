/**
 * The shapes everything is made of: the wheels, the plate they stand on, the
 * tray, the dials and the small fittings. Each is built once, about its own
 * middle, and stood where it goes by whoever draws it.
 *
 * Z is up, out of the plate, whose face is at nought.
 */
import { circleOutline } from 'artshape-render/geom/outline';
import { circle } from 'artshape-render/geom/profile';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { extrude } from 'artshape-render/mesh/extrude';
import { revolve } from 'artshape-render/mesh/revolve';
import { sweep } from 'artshape-render/mesh/sweep';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { LINK } from './chain';
import { finished } from './finishes';
import type { Size } from './level';
import { FAN, rounds, stepperOutline, toothOutline } from './teeth';
import { DIAL_R, THICK, TIER_Z, UNIT } from './view';
import { roundRect } from './window';

export { THICK, TIER_Z };

const TAU = Math.PI * 2;

/** How far out a dial reaches, bezel and all: inside the teeth of the smallest wheel, so that one can be seen under it. */
export const DIAL = DIAL_R;

// ---- the few ways of making a shape ----

/** A shape turned on a lathe, from [radius, height]: run so that the stuff of it is on the left, or it is made inside out. */
export const turned = (points: Vec2[], segments = 72): Mesh =>
  revolve({ points, sharp: points.map(() => false) }, { segments });

/** A wire bent round a closed line that lies flat at `z`. */
export const wire = (line: Vec2[], thick: number, z = 0, around = 8): Mesh =>
  sweep(
    line.map(([x, y]): Vec3 => [x, y, z]),
    { profile: circle(thick, around), closed: true },
  );

/** A round hole to be cut out of something, wound the way a hole is. */
export const cut = (x: number, y: number, r: number, segments = 40): Vec2[] =>
  circleOutline(r, segments)
    .map(([a, b]): Vec2 => [a + x, b + y])
    .reverse();

/** A mesh turned by `angle` about its middle and then moved; the mesh itself is changed. */
export function moved(mesh: Mesh, x: number, y: number, angle = 0): Mesh {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    p = mesh.positions,
    n = mesh.normals;
  for (let i = 0; i < p.length; i += 3) {
    [p[i], p[i + 1]] = [p[i] * c - p[i + 1] * s + x, p[i] * s + p[i + 1] * c + y];
    [n[i], n[i + 1]] = [n[i] * c - n[i + 1] * s, n[i] * s + n[i + 1] * c];
  }
  return mesh;
}

/** The mesh as a mirror held along y shows it; the mesh itself is changed. */
function mirrored(mesh: Mesh): Mesh {
  for (let i = 0; i < mesh.positions.length; i += 3) {
    mesh.positions[i] *= -1;
    mesh.normals[i] *= -1;
  }
  // a mirror turns every triangle's face away, so each is wound the other way
  for (let i = 0; i < mesh.indices.length; i += 3)
    [mesh.indices[i], mesh.indices[i + 1]] = [mesh.indices[i + 1], mesh.indices[i]];
  return mesh;
}

// ---- the wheels ----

/** Crack the Safe 2's swept spoke: it is wide at the hub, flares into the rim, and leans as it goes out. */
const spoke = (start: number, u: number, inner: number, outer: number): Vec2 => [
  inner + (outer - inner) * u,
  start + 0.42 * u + 0.17 * Math.sin(Math.PI * u),
];

/** What is cut out of a wheel, one opening to each size so that a size is told by counting, and the ridge down each spoke. */
function openings(size: Size): { holes: Vec2[][]; ridges: Vec3[][] } {
  // the smallest has no room for spokes, and one round hole
  if (size === 1) return { holes: [cut(5.15, 0, 1.25, 24)], ridges: [] };
  const { disc: inner, ring: outer } = rounds(size);
  const half = (u: number, r: number) => (1.55 + 0.75 * (1 - u) + 2 * (2 * u - 1) ** 6) / r;
  const holes: Vec2[][] = [],
    ridges: Vec3[][] = [];
  const flat = ([r, a]: Vec2): Vec2 => [r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < size; i++) {
    const start = (i / size) * TAU,
      next = start + TAU / size,
      loop: Vec2[] = [];
    // out along one spoke, round under the rim, back along the next, and round the hub
    for (let j = 0; j <= 18; j++) {
      const [r, a] = spoke(start, j / 18, inner, outer);
      loop.push([r, a + half(j / 18, r)]);
    }
    const rimFrom = spoke(start, 1, inner, outer)[1] + half(1, outer),
      rimTo = spoke(next, 1, inner, outer)[1] - half(1, outer),
      along = Math.ceil(((rimTo - rimFrom) * outer) / 1.4);
    for (let j = 1; j < along; j++) loop.push([outer, rimFrom + ((rimTo - rimFrom) * j) / along]);
    for (let j = 18; j >= 0; j--) {
      const [r, a] = spoke(next, j / 18, inner, outer);
      loop.push([r, a - half(j / 18, r)]);
    }
    const hub = half(0, inner),
      back = Math.ceil(((TAU / size) * inner) / 1.2);
    for (let j = back - 1; j > 0; j--) loop.push([inner, start + hub + ((TAU / size - 2 * hub) * j) / back]);
    holes.push(loop.map(flat).reverse());
    ridges.push(
      Array.from({ length: 22 }, (_, j): Vec3 => {
        const [x, y] = flat(spoke(start, 0.02 + (j / 21) * 0.97, inner, outer));
        return [x, y, THICK / 2];
      }),
    );
  }
  return { holes, ridges };
}

export function wheel(size: Size): Mesh {
  const R = size * UNIT,
    T = THICK / 2,
    { holes, ridges } = openings(size);
  const parts = [finished(extrude({ outline: toothOutline(size), holes, thickness: THICK, bevel: 0.32 }))];
  if (size > 1) {
    for (const inside of [2.7, 4.7]) parts.push(finished(wire(circleOutline(R - inside, 60 * size), 0.36, T, 10)));
    for (const path of ridges)
      parts.push(finished(sweep(path, { profile: circle(0.42, 10), caps: true, taper: (t) => 1.25 - 0.45 * t })));
  }
  parts.push(boss(rounds(size).hub));
  return mergeMeshes(parts);
}

/** What stands round the axle, on the upper face of a wheel. */
function boss(h: number): Mesh {
  const T = THICK / 2;
  const hub: Vec2[] = [
    [h, T - 0.2],
    [h, T + 0.45],
    [h - 0.35, T + 0.8],
    [h - 1.1, T + 0.8],
    [h - 1.35, T + 0.5],
    [1.5, T + 0.5],
  ];
  return finished(turned(hub), 1, 0.7);
}

/**
 * The stepper: two fans of teeth, and nothing between them, so that it is told from a whole wheel by its outline. Each has
 * one opening, like a window over a door, and the two lines round its rim that a wheel has.
 */
export function stepper(): Mesh {
  const R = 2 * UNIT,
    T = THICK / 2,
    { disc, ring } = rounds(2);
  const arc = (r: number, from: number, to: number, n = 18): Vec2[] =>
    Array.from({ length: n + 1 }, (_, i): Vec2 => {
      const a = from + ((to - from) * i) / n;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
  const both = [0, Math.PI];
  // narrower toward the hub, so that what is left on either side of it is as broad all the way out
  const holes = both.map((middle) => {
    const wide = FAN - 2.6 / ring,
      close = FAN - 2.6 / (disc + 1.4);
    return [
      ...arc(disc + 1.4, middle - close, middle + close, 8),
      ...arc(ring, middle + wide, middle - wide),
    ].reverse();
  });
  const parts = [finished(extrude({ outline: stepperOutline(), holes, thickness: THICK, bevel: 0.32 }))];
  for (const middle of both)
    for (const inside of [2.7, 4.7])
      parts.push(
        finished(
          sweep(
            arc(R - inside, middle - FAN + 0.05, middle + FAN - 0.05).map(([x, y]): Vec3 => [x, y, T]),
            { profile: circle(0.36, 10), caps: true },
          ),
        ),
      );
  return mergeMeshes([...parts, boss(rounds(2).hub)]);
}

/** A wheel drawn as a line round its teeth: what a hint shows, and what is left where a wheel is lifted aside. */
export const wheelLine = (size: Size): Mesh => finished(wire(toothOutline(size), 0.3, 0, 6), 1, 1, 1);

export const stepperLine = (): Mesh => finished(wire(stepperOutline(), 0.3, 0, 6), 1, 1, 1);

/** The same, heavy enough to be a light round the wheel and not a mark on it: a phone draws the other a hair wide. */
export const wheelLight = (size: Size): Mesh => finished(wire(toothOutline(size), 0.55, 0, 6), 1, 1, 1);
export const stepperLight = (): Mesh => finished(wire(stepperOutline(), 0.55, 0, 6), 1, 1, 1);

/**
 * The empty place of a wheel that the tray has lost: the outline of one that reaches `r`, engraved and no more, with the
 * round of its axle so that it is read as a wheel. It is made at the size it is drawn, so that its line is as heavy round a
 * small wheel as round a large one, which a shape drawn smaller would not be.
 */
export function emptyPlace(size: Size, r: number): Mesh {
  const scale = r / (size * UNIT);
  const teeth = toothOutline(size).map(([x, y]): Vec2 => [x * scale, y * scale]);
  return mergeMeshes(
    [teeth, circleOutline(EMPTY_HUB * r, 36)].map((line) => finished(wire(line, EMPTY_LINE, 0, 6), 1, 1, 0)),
  );
}
/** How heavy that line is, which a phone has to show, and how far out the round in the middle of it is, for how far the wheel reaches. */
const EMPTY_LINE = 0.26,
  EMPTY_HUB = 0.22;

// ---- the chain ----

/** How far out a link's plate goes round its joint, how narrow it is between, and how thick it is. */
const CHEEK = 1.2,
  WAIST = 0.72,
  CHEEK_THICK = 0.36;

/** A link's plate, along x, from joint to joint and round each. */
function cheek(): Vec2[] {
  const half = LINK / 2,
    // where the round of an end gives way to the waist
    a = Math.PI - Math.asin(WAIST / CHEEK) - 0.25;
  const end = Array.from({ length: 15 }, (_, i): Vec2 => {
    const at = -a + (2 * a * i) / 14;
    return [half + CHEEK * Math.cos(at), CHEEK * Math.sin(at)];
  });
  return [...end, [0, WAIST], ...end.map(([x, y]): Vec2 => [-x, -y]), [0, -WAIST]];
}

/** A straight strip with a round end, along x: `half` from its middle to each joint, and `wide` to each side. */
const strip = (half: number, wide: number, around = 6): Vec2[] => {
  const end = Array.from({ length: around + 1 }, (_, i): Vec2 => {
    const at = (i / around - 0.5) * Math.PI;
    return [half + wide * Math.cos(at), wide * Math.sin(at)];
  });
  return [...end, ...end.map(([x, y]): Vec2 => [-x, -y])];
};
/** How wide a belt is to either side, seen from above, and how far it stands over the wheel it is on and under it. */
const LEATHER = 1.35,
  OVER = 0.75;
/** What a belt is made of, a tooth's length at a time, its ends round so that it bends where they meet. */
export const strap = (): Mesh =>
  finished(extrude({ outline: strip(LINK / 2, LEATHER), thickness: THICK + 2 * OVER, bevel: 0.35 }), 1, 0.9);
/** The stitch along the middle of it, by which it is seen to go. */
export const stitch = (): Mesh => {
  const mesh = finished(extrude({ outline: strip(LINK * 0.23, 0.36, 4), thickness: 0.4, bevel: 0.1 }));
  for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += THICK / 2 + OVER + 0.1;
  return mesh;
};

/** Something standing at each of a link's two joints. */
const atJoints = (make: () => Mesh): Mesh[] => [moved(make(), -LINK / 2, 0), moved(make(), LINK / 2, 0)];
/** Its plates at `z` over and under the wheel it is on. */
const cheeks = (z: number): Mesh[] =>
  [z, -z].map((at) => {
    const plate = finished(extrude({ outline: cheek(), thickness: CHEEK_THICK, bevel: 0.1 }), 1, 0.7);
    for (let i = 2; i < plate.positions.length; i += 3) plate.positions[i] += at;
    return plate;
  });

/**
 * The two links a chain is made of by turns, each about its own middle and that of the wheel's thickness. The inner
 * has the rollers that lie between the teeth, and the outer goes over it, with the pins through both.
 */
export const innerLink = (): Mesh =>
  mergeMeshes([
    ...cheeks(THICK / 2 + 0.22),
    ...atJoints(() => finished(extrude({ outline: circleOutline(0.95, 20), thickness: THICK }))),
  ]);
export const outerLink = (): Mesh => mergeMeshes(cheeks(THICK / 2 + 0.6));
export const pins = (): Mesh =>
  mergeMeshes(
    atJoints(() => {
      const top = THICK / 2 + 0.78;
      return finished(
        turned(
          [
            [0.62, top - 0.2],
            [0.62, top + 0.06],
            [0.45, top + 0.17],
            [0, top + 0.2],
          ],
          20,
        ),
      );
    }),
  );
/** A link drawn as a line of light, for a hint. */
export const linkLine = (): Mesh =>
  finished(extrude({ outline: roundRect(LINK * 0.72, 0.7, 0.34, 4), thickness: 0.3 }), 1, 1, 1);

/** The light along both edges of a link, whether of a chain or of a belt: it lies under it, over the wheel, and is wider. */
export const linkLight = (): Mesh => {
  const mesh = finished(extrude({ outline: strip(LINK / 2, 2.1), thickness: 0.2 }), 1, 1, 1);
  for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += THICK / 2 + 0.11;
  return mesh;
};

/** An axle standing up through the plate to `z`. */
export const axle = (z: number, r = 1.7): Mesh =>
  finished(
    turned(
      [
        [r, -5],
        [r, z - 0.5],
        [r - 0.15, z - 0.15],
        [r - 0.5, z],
        [0, z],
      ],
      40,
    ),
  );

/** The gold setting that holds the ruby on the spring's wheel, and the ruby, both from the wheel's upper face. */
export const setting = (): Mesh =>
  finished(
    turned([
      [3.4, 0.3],
      [3.5, 1.4],
      [3.2, 1.8],
      [2.75, 1.7],
      [2.6, 1.2],
    ]),
    1,
    0.7,
  );
export const ruby = (): Mesh =>
  finished(
    turned(
      Array.from({ length: 14 }, (_, i): Vec2 => {
        const a = (i / 13) * (Math.PI / 2);
        return [2.75 * Math.cos(a), 1.1 + 1.9 * Math.sin(a)];
      }),
      56,
    ),
    1,
    1,
  );

// ---- the plate and the tray ----

/** Finished, and worn along what is not its face: its edges, and where it is cut. */
function handled(mesh: Mesh, face: number, edge: number): Mesh {
  const cap = mesh.cap;
  finished(mesh, face, edge);
  for (let v = 0; v < mesh.positions.length / 3; v++) if (!cap?.[v]) mesh.surface![v * 8 + 4] = 0.5;
  return mesh;
}

/** The plate with the level's holes cut in it, its panes, and openings of any other shape, each from the plate's own middle. Its face is at nought. */
export const plate = (
  w: number,
  h: number,
  holes: readonly Vec2[],
  panes: readonly Vec3[] = [],
  ports: readonly (readonly Vec2[])[] = [],
): Mesh =>
  handled(
    extrude({
      outline: roundRect(w, h, 9, 14),
      holes: [
        ...holes.map(([x, y]) => cut(x, y, 2.5)),
        ...panes.map(([x, y, r]) => cut(x, y, r, 72)),
        // a hole is wound the other way
        ...ports.map((outline) => [...outline].reverse()),
      ],
      thickness: 6,
      bevel: 1.1,
    }),
    1,
    0.6,
  );

/** The two gold lines let into the plate's border. */
export const inlay = (w: number, h: number): Mesh =>
  mergeMeshes([finished(wire(roundRect(w - 7, h - 7, 6), 0.34)), finished(wire(roundRect(w - 9.4, h - 9.4, 5), 0.17))]);

/** The tray's frame, and the bed of it that the wheels lie on. */
export const trayFrame = (w: number, h: number): Mesh =>
  handled(
    extrude({
      outline: roundRect(w, h, 9, 14),
      holes: [roundRect(w - 9, h - 9, 5).reverse()],
      thickness: 6,
      bevel: 1.1,
    }),
    1,
    0.6,
  );
export const trayBed = (w: number, h: number): Mesh =>
  finished(extrude({ outline: roundRect(w - 8, h - 8, 5), thickness: 1 }), 1, 1);
export const trayLine = (w: number, h: number): Mesh => finished(wire(roundRect(w - 7, h - 7, 6), 0.3));

/** The bench under it all, with the room in it that a machine under the plate goes down into. */
export const bench = (room: readonly Vec2[] = []): Mesh =>
  finished(
    extrude({
      outline: [
        [-400, -400],
        [400, -400],
        [400, 400],
        [-400, 400],
      ],
      holes: room.length ? [[...room].reverse()] : [],
      thickness: 2,
    }),
    1,
    1,
  );

/** A screw's head, and the slot across it. */
export const screw = (): Mesh =>
  finished(extrude({ outline: circleOutline(2.4, 48), thickness: 1.6, bevel: 0.4 }), 1, 0.5);
export const slot = (): Mesh =>
  finished(
    extrude({
      outline: [
        [-2, -0.3],
        [2, -0.3],
        [2, 0.3],
        [-2, 0.3],
      ],
      thickness: 0.3,
    }),
    1,
    1,
  );

/** The scrolls let into the plate at a corner: one along each side, mirrored in the corner's own diagonal. */
export function scrolls(): Mesh {
  const curl = Array.from({ length: 61 }, (_, i): Vec3 => {
    const u = i / 60,
      a = 0.2 + u * 7.4,
      r = 3.6 * Math.pow(1 - u * 0.86, 1.15);
    return [r * Math.cos(a), r * Math.sin(a), 0];
  });
  const [x0, y0] = curl[0];
  const tail = Array.from({ length: 24 }, (_, i): Vec3 => {
    const u = 1 - i / 24;
    return [x0 + 0.9 * Math.sin(u * 2.2), y0 - u * 9.5, 0];
  });
  const one = () =>
    finished(
      sweep([...tail, ...curl], {
        profile: circle(0.24, 8),
        caps: true,
        taper: (t) => 0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.05)),
      }),
    );
  return mergeMeshes([moved(one(), 0, -8.6), moved(mirrored(one()), -8.6, 0, -Math.PI / 2)]);
}

/** The bush that lines a hole, and the dark at the bottom of an empty one. */
export const bush = (): Mesh =>
  finished(
    turned([
      [4.1, -0.4],
      [4.1, 0],
      [3.9, 0.7],
      [3.3, 1],
      [2.45, 1],
      [2.2, 0.7],
      [2.2, -5],
    ]),
    1,
    1,
  );
export const dark = (): Mesh =>
  finished(
    turned(
      [
        [2.4, -5.4],
        [0, -5.4],
      ],
      32,
    ),
    1,
    1,
  );

// ---- the dial ----

const FACE = DIAL - 0.9;
/** The enamel, from the dial's own middle. */
export const dialFace = (): Mesh =>
  finished(extrude({ outline: circleOutline(FACE, 128), holes: [cut(0, 0, 1.6)], thickness: 1, bevel: 0.2 }), 1, 1);
export const bezel = (): Mesh =>
  finished(
    turned(
      [
        [FACE - 0.4, -0.7],
        [FACE + 0.8, -0.7],
        [FACE + 0.9, 0.2],
        [FACE + 0.75, 0.9],
        [FACE + 0.35, 1.15],
        [FACE - 0.1, 0.9],
        [FACE - 0.3, 0.4],
      ],
      128,
    ),
    1,
    1,
  );
/** The twelve marks round the enamel, the quarters longer. */
export const dialMarks = (): Mesh =>
  mergeMeshes(
    Array.from({ length: 12 }, (_, i) => {
      const long = i % 3 ? 0.8 : 1.3,
        a = (i / 12) * TAU,
        r = FACE - 0.55 - long / 2;
      const mark = finished(extrude({ outline: roundRect(long, 0.34, 0.16, 4), thickness: 0.4, bevel: 0.08 }), 1, 1);
      return moved(mark, r * Math.cos(a), r * Math.sin(a), a);
    }),
  );
/** The hand, pointing along +x, with the cap that holds it. */
export const hand = (): Mesh =>
  mergeMeshes([
    finished(
      extrude({
        outline: [
          [-2.9, -0.4],
          [-1.4, -0.5],
          [0, -0.95],
          [1.4, -0.5],
          [3, -0.45],
          [3.8, -1.15],
          [6.2, 0],
          [3.8, 1.15],
          [3, 0.45],
          [1.4, 0.5],
          [0, 0.95],
          [-1.4, 0.5],
          [-2.9, 0.4],
        ],
        thickness: 0.6,
        bevel: 0.14,
      }),
      0.8,
      0.6,
    ),
    finished(
      turned(
        [
          [1.5, -0.3],
          [1.5, 0.5],
          [1.15, 0.85],
          [0, 1],
        ],
        40,
      ),
    ),
  ]);
/** The motion asked for: an open frame, about +x, that the hand's tip sits in while the two go round together. */
export function frame(): Mesh {
  const arc = (r0: number, r1: number, wide: number, n = 14): Vec2[] =>
    [
      ...Array.from({ length: n + 1 }, (_, i): Vec2 => [r1, -wide + (2 * wide * i) / n]),
      ...Array.from({ length: n + 1 }, (_, i): Vec2 => [r0, wide - (2 * wide * i) / n]),
    ].map(([r, a]): Vec2 => [r * Math.cos(a), r * Math.sin(a)]);
  return finished(
    extrude({ outline: arc(4.7, 8.1, 0.38), holes: [arc(5.3, 7.5, 0.29).reverse()], thickness: 0.45, bevel: 0.1 }),
    1,
    1,
    1,
  );
}

/** A bit of the tail of the arrow round a wheel, a unit each way, of which the tail is made; and its point, along +x. */
export const tail = (): Mesh => flat(roundRect(1, 1, 0.01, 1));
export const point = (): Mesh =>
  flat([
    [2.9, 0],
    [-1.6, 2.6],
    [-0.7, 0],
    [-1.6, -2.6],
  ]);
/** A mark of light, with a front and nothing else to it. */
const flat = (outline: Vec2[]): Mesh =>
  finished(
    {
      positions: Float32Array.from(outline.flatMap(([x, y]) => [x, y, 0])),
      normals: Float32Array.from(outline.flatMap(() => [0, 0, 1])),
      uvs: new Float32Array(outline.length * 2),
      // from the third of the point's four, which is where it is bent in, so that no triangle lies outside it
      indices: Uint32Array.from(
        outline.slice(2).flatMap((_, i) => [2, (i + 3) % outline.length, (i + 4) % outline.length]),
      ),
    },
    1,
    1,
    1,
  );

// ---- the small things ----

/** A cup sunk in the tray for each part there is, and the stud that sits in it. */
export const cup = (): Mesh =>
  finished(
    turned(
      [
        [1.6, 0],
        [1.5, 0.4],
        [1.15, 0.35],
        [1, 0],
        [0, -0.1],
      ],
      32,
    ),
    1,
    1,
  );
/** What holds a rusted wheel on: six-sided, standing on the wheel's face with the axle up through it. */
export const nut = (): Mesh =>
  finished(
    moved(
      extrude({
        outline: Array.from({ length: 6 }, (_, i): Vec2 => [
          2.75 * Math.cos((i * TAU) / 6),
          2.75 * Math.sin((i * TAU) / 6),
        ]),
        holes: [],
        thickness: 1.5,
        bevel: 0.3,
      }),
      0,
      0,
      0.2,
    ),
    1,
    0.9,
  );

export const stud = (): Mesh =>
  finished(
    turned(
      [
        [1.15, 0],
        [1.1, 0.55],
        [0.75, 0.95],
        [0, 1.1],
      ],
      32,
    ),
    1,
    1,
  );
/** The bar across the row of cups at par. */
export const parBar = (): Mesh =>
  finished(extrude({ outline: roundRect(0.7, 6.4, 0.34, 5), thickness: 0.7, bevel: 0.15 }), 1, 1);
/** What is lit round a hole that the part in the hand would go in, and round a dial. */
export const ring = (): Mesh => finished(wire(circleOutline(5.6, 72), 0.5, 0, 10), 1, 1, 1);
export const dialRing = (): Mesh => finished(wire(circleOutline(DIAL + 1.4, 96), 0.5, 0, 10), 1, 1, 1);
/** The rim of a dial alight, once it is turned as it should be: it lies along the top of the bezel. */
export const dialLight = (): Mesh => finished(wire(circleOutline(FACE + 0.55, 96), 0.5, 1.05, 10), 1, 1, 1);
