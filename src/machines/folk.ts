/**
 * Small animals that look out at us: whoever sews, or waits to be let on to
 * something. A head and a body, each made glad or not, so that it is seen from
 * across a room how it is going. They stand on nought, and are ten high.
 */
import type { Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, carved, darker, DYE, dyed, limb, mixed, shifted, tipped, type Dye } from '../carve';

export const FOLK = ['mouse', 'bear', 'rabbit', 'pig', 'cat', 'badger', 'dog', 'panda'] as const;
export type Folk = (typeof FOLK)[number];

const FUR: Readonly<Record<Folk, Dye>> = {
  mouse: [0.34, 0.31, 0.35],
  bear: [0.34, 0.15, 0.055],
  rabbit: [0.8, 0.74, 0.64],
  pig: [0.86, 0.42, 0.36],
  cat: [0.78, 0.33, 0.06],
  badger: [0.12, 0.12, 0.14],
  dog: [0.6, 0.38, 0.17],
  panda: [0.9, 0.88, 0.83],
};
/** What each has on: none of it is red or blue, which are the spring's and the last wheel's. */
const COAT: Readonly<Record<Folk, Dye>> = {
  mouse: [0.74, 0.46, 0.05],
  bear: [0.09, 0.32, 0.14],
  rabbit: [0.28, 0.1, 0.36],
  pig: [0.06, 0.26, 0.38],
  cat: [0.08, 0.27, 0.22],
  badger: [0.5, 0.18, 0.08],
  dog: [0.16, 0.36, 0.42],
  panda: [0.42, 0.42, 0.08],
};
const WHITE: Dye = [0.95, 0.94, 0.9],
  PINK: Dye = [0.84, 0.4, 0.36],
  GULLET: Dye = [0.12, 0.01, 0.015];
/** What is seen of how it is going, by its face and by what its hands do: a thing that is as it should be, one that is not, and the two that somebody is brought to by a story. */
export type Mood = 'glad' | 'sorry' | 'startled' | 'laughing';
export const MOODS = ['glad', 'sorry', 'startled', 'laughing'] as const satisfies readonly Mood[];

/** How high the middle of a head is over its feet. */
export const HEAD = 7;

/** Its ears, which are most of what it is told by. */
function ears(kind: Folk, fur: Dye): Mesh[] {
  const two = (make: (side: number) => Mesh[]) => [-1, 1].flatMap(make);
  if (kind === 'rabbit')
    return two((s) => [
      dyed(limb([[s * 1.1, 2, 0], [s * 1.5, 4.6, 0], [s * 1.8, 6.6, 0]], [0.85, 0.95, 0.4], 10), fur), // prettier-ignore
      dyed(limb([[s * 1.15, 2.6, 0.55], [s * 1.5, 4.6, 0.6], [s * 1.75, 6, 0.3]], [0.4, 0.5, 0.2], 8), PINK), // prettier-ignore
    ]);
  if (kind === 'cat' || kind === 'pig')
    return two((s) => [
      dyed(shifted(tipped(ball(1.15, kind === 'cat' ? 2 : 1.5, 0.6, 5), 2, s * -0.35), s * 2, 2.5), kind === 'cat' ? fur : darker(fur, 0.8)), // prettier-ignore
    ]);
  // a dog's hang down at the sides of it
  if (kind === 'dog')
    return two((s) => [
      dyed(shifted(tipped(ball(0.95, 2.1, 0.7, 12), 2, s * 0.3), s * 2.9, 0.2, 0.5), darker(fur, 0.4)),
    ]);
  const r = kind === 'mouse' ? 1.9 : 1.15,
    at: Vec3 = kind === 'mouse' ? [2.7, 2.5, -0.3] : [2.1, 2.3, -0.2];
  return two((s) => [
    dyed(shifted(ball(r, r, 0.55, 16), s * at[0], at[1], at[2]), kind === 'panda' ? DYE.ink : fur),
    dyed(shifted(ball(r * 0.66, r * 0.66, 0.4, 12), s * at[0], at[1], at[2] + 0.3), kind === 'mouse' ? PINK : darker(fur, 0.6)), // prettier-ignore
  ]);
}
/**
 * What there is of one to the left of its middle or to the right: what goes out past the end of a row is in two, for the
 * reason that a row is in pieces. What crosses the middle is drawn in to it.
 */
export function half({ positions, normals, uvs, indices, ...more }: Mesh, side: 1 | -1): Mesh {
  const p = Float32Array.from(positions),
    kept: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const three = [indices[i], indices[i + 1], indices[i + 2]];
    if (three.some((k) => positions[k * 3] * side > 1e-4)) kept.push(...three);
  }
  for (let i = 0; i < p.length; i += 3) if (p[i] * side < 0) p[i] = 0;
  return { ...more, positions: p, normals, uvs, indices: Uint32Array.from(kept) };
}
/** All of one, on its feet. */
export const figure = (kind: Folk, mood: Mood): Mesh =>
  mergeMeshes([body(kind, mood), shifted(head(kind, mood), 0, HEAD)]);

/** Two eyes, and the brows over them where those say anything. */
const eyes = (mood: Mood): Mesh[] =>
  [-1, 1].flatMap((s) => {
    // one that laughs has them shut
    if (mood === 'laughing') return [dyed(limb([[s * 1.95, 0.5, 2.15], [s * 1.25, 1.15, 2.35], [s * 0.55, 0.5, 2.45]], 0.2, 6), DYE.ink)]; // prettier-ignore
    const wide = mood === 'startled' ? 1.3 : 1;
    return [
      dyed(shifted(ball(0.72 * wide, 0.85 * wide, 0.4, 12), s * 1.2, 0.62, 2.1), WHITE, { rough: 0.6 }),
      dyed(shifted(ball(0.4 / wide, 0.5 / wide, 0.3, 10), s * 1.12, mood === 'sorry' ? 0.4 : 0.62, 2.42), DYE.ink, { rough: 0.3 }), // prettier-ignore
      // the brows of one that is sorry go up in the middle, and of one that is startled as far as they will
      ...(mood === 'sorry' ? [dyed(limb([[s * 1.9, 1.45, 2], [s * 0.7, 2.05, 2.15]], 0.17, 5), DYE.ink)] : []), // prettier-ignore
      ...(mood === 'startled' ? [dyed(limb([[s * 1.9, 1.95, 1.75], [s * 1.2, 2.3, 1.75], [s * 0.6, 2.05, 1.9]], 0.17, 5), DYE.ink)] : []), // prettier-ignore
    ];
  });
/** A mouth: a line that goes up or down at its ends, or one that is open. */
const mouth = (mood: Mood): Mesh[] => {
  if (mood === 'startled') return [dyed(shifted(ball(0.62, 0.85, 0.35, 12), 0, -1.75, 2.55), GULLET)];
  if (mood === 'laughing')
    return [
      dyed(shifted(carved([[-1.25, 0.35], [1.25, 0.35], [0.95, -0.55], [0, -1], [-0.95, -0.55]], 0, 0.3, { edge: 0.15, swell: 0.05, steps: 2 }), 0, -1.45, 2.6), GULLET), // prettier-ignore
      dyed(shifted(ball(0.55, 0.3, 0.2, 8), 0, -2.02, 2.9), PINK),
    ];
  const bend = mood === 'glad' ? -0.5 : 0.45;
  return [dyed(limb([[-0.8, -1.45 - bend * 0.5, 2.75], [0, -1.45 + bend * 0.4, 2.95], [0.8, -1.45 - bend * 0.5, 2.75]], 0.16, 5), DYE.ink)]; // prettier-ignore
};

/** A head, about its own middle, in its own fur unless it is told of another. */
export function head(kind: Folk, mood: Mood, fur: Dye = FUR[kind]): Mesh {
  const pale = kind === 'pig' ? darker(fur, 0.86) : mixed(fur, [1, 0.94, 0.84], kind === 'badger' ? 1 : 0.6);
  return mergeMeshes([
    ...ears(kind, fur),
    dyed(ball(3, 2.8, 2.6, 20), fur),
    // a badger is white down the middle and the sides, with a black band over each eye
    ...(kind === 'badger' ? [dyed(shifted(ball(0.85, 2.7, 2.5, 14), 0, 0.2, 0.25), WHITE), ...[-1, 1].map((s) => dyed(shifted(ball(0.7, 1.7, 1.6, 12), s * 2.45, -0.4, 0.4), WHITE))] : []), // prettier-ignore
    ...(kind === 'panda' ? [-1, 1].map((s) => dyed(shifted(tipped(ball(0.95, 1.3, 0.5, 12), 2, s * -0.4), s * 1.3, 0.5, 1.95), DYE.ink)) : []), // prettier-ignore
    dyed(shifted(ball(1.35, 1, 0.9, 14), 0, -0.95, 2.05), pale),
    dyed(shifted(ball(kind === 'pig' ? 0.8 : 0.45, kind === 'pig' ? 0.6 : 0.36, 0.35, 10), 0, -0.5, 2.85), kind === 'pig' || kind === 'rabbit' ? darker(PINK, 0.75) : DYE.ink), // prettier-ignore
    ...eyes(mood),
    ...mouth(mood),
  ]);
}
/** Where its arm goes on its right side, from the shoulder to the hand, and where that is. */
const ARMS: Readonly<Record<Mood, readonly [arm: readonly Vec3[], hand: Vec3]>> = {
  glad: [[[1.8, 4, 0.4], [3.4, 4.6, 0.7], [4.2, 6.4, 0.9]], [4.3, 6.8, 1]], // prettier-ignore
  sorry: [[[1.8, 4, 0.4], [2.8, 2.8, 0.8], [2.6, 1.6, 1]], [2.6, 1.2, 1]], // prettier-ignore
  startled: [[[1.8, 4, 0.4], [3.6, 5.2, 0.5], [4, 7.8, 0.6]], [4, 8.4, 0.7]], // prettier-ignore
  // it holds its sides
  laughing: [[[1.8, 4, 0.4], [3.3, 3, 1], [1.8, 2.4, 2]], [1.4, 2.4, 2.2]], // prettier-ignore
};
/** All the rest of it, on its feet, with its hands up where it is glad and by its sides where it is not. */
export const body = (kind: Folk, mood: Mood): Mesh =>
  mergeMeshes([
    trunk(kind),
    ...[-1, 1].flatMap((s) => [
      dyed(
        limb(
          ARMS[mood][0].map(([x, y, z]): Vec3 => [s * x, y, z]),
          [0.85, 0.7, 0.55],
          10,
        ),
        darker(COAT[kind], 0.85),
      ),
      dyed(shifted(ball(0.75, 0.75, 0.7, 10), s * ARMS[mood][1][0], ARMS[mood][1][1], ARMS[mood][1][2]), FUR[kind]),
    ]),
  ]);
/** The same with no arms, for one whose arms are worked: `arm` is one of those. Either may be in another coat. */
export const trunk = (kind: Folk, coat: Dye = COAT[kind]): Mesh =>
  mergeMeshes([
    ...[-1, 1].map((s) => dyed(shifted(ball(1.05, 0.6, 1.4, 12), s * 1.15, 0.55, 0.5), darker(FUR[kind], 0.8))),
    dyed(shifted(ball(2.3, 2.7, 1.9, 20), 0, 2.9), coat),
    ...[2, 3.4].map((y) => dyed(shifted(ball(0.3, 0.3, 0.25, 8), 0, y, 1.85), DYE.brass)),
  ]);
/** Where an arm that is worked comes from, on its right side. */
export const SHOULDER: Vec3 = [1.8, 4, 0.4];
/** One arm by itself, from its shoulder on nought out along x to the middle of its hand. */
export const arm = (kind: Folk, long: number, coat: Dye = COAT[kind]): Mesh =>
  mergeMeshes([
    dyed(limb([[0, 0, 0], [long / 2, 0, 0], [long, 0, 0]], [0.85, 0.72, 0.55], 10), darker(coat, 0.85)), // prettier-ignore
    dyed(shifted(ball(0.75, 0.75, 0.7, 10), long, 0), FUR[kind]),
  ]);
