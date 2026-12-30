/**
 * The last thing that a machine which has to stop has made, very small, for the
 * page's button that goes over to it: a picture or a smear, an egg in its cup
 * or a broken one, a bottle that is full or milk all round it. It is what the
 * machine says it did, and nothing here knows how that came about. Of three who
 * keep time it is the last thing that each of the other two did, the blue one's
 * at the left and the yellow one's at the right, so that it is seen from the
 * plate which of them is wrong.
 *
 * It is drawn in a square from -1 to 1 each way, with up being up.
 */
import { PLANKS, SITS, type Bridge } from './bridge';
import type { Dye } from './carve';
import { PICTURE, pictures } from './films';
import type { Halt } from './halts';
import type { HaltKind, HaltPlan, PlayKind, TrioKind, TurnerKind } from './level';
import { partOf } from './story';
import type { Struck } from './trio';

type To = CanvasRenderingContext2D;
type Line = readonly (readonly [number, number])[];

/** How many times over a picture is drawn that is a smear. */
const OVER = 9;
const css = (dye: Dye) => `rgb(${dye.map((v) => Math.round(255 * v ** (1 / 2.2))).join(' ')})`;

const shape = (to: To, colour: string, line: Line) => {
  to.fillStyle = colour;
  to.beginPath();
  for (const [x, y] of line) to.lineTo(x, y);
  to.fill();
};
const oval = (to: To, colour: string, x: number, y: number, w: number, h = w, lean = 0) => {
  to.fillStyle = colour;
  to.beginPath();
  to.ellipse(x, y, w, h, lean, 0, 2 * Math.PI);
  to.fill();
};

/** A line of so much through these, round at its ends. */
const line = (to: To, colour: string, wide: number, through: Line) => {
  to.strokeStyle = colour;
  to.lineWidth = wide;
  to.lineCap = to.lineJoin = 'round';
  to.beginPath();
  for (const [x, y] of through) to.lineTo(x, y);
  to.stroke();
};
const box = (x: number, y: number, w: number, h: number): Line => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; // prettier-ignore
/** Somebody who is glad to be on it. */
const face = (to: To, x: number, y: number, fur: string, nose: string) => {
  oval(to, fur, x, y, 0.46, 0.42);
  for (const side of [-1, 1]) oval(to, DARK, x + side * 0.17, y + 0.08, 0.06, 0.08);
  oval(to, nose, x, y - 0.08, 0.13, 0.09);
};

const BLUE = '#3f78d8',
  RED = '#cf3326',
  THREAD = '#d3176f',
  CRUST = '#a8622a',
  CRUMB = '#f6dfa8',
  BRASS = '#d9a94e',
  SHADE = '#2450a0',
  SHELL = '#ecc79c',
  WHITE = '#f7f3e8',
  YELLOW = '#f0b429',
  ASH = '#97939b',
  YOLK = '#ffb41c',
  GLASS = '#bfe0e2',
  DARK = '#1c3a40',
  SCREEN = '#c9b48c';

/** Whose faces are seen of a play, the one at the left first: the fur of each, and its nose. */
const PLAYERS: Readonly<Record<PlayKind, readonly (readonly [fur: string, nose: string])[]>> = {
  sausages: [
    ['#f0a49a', '#d7776d'],
    ['#7dbb4a', '#2c5a1e'],
  ],
  dragon: [
    ['#e59a4a', '#1c3a40'],
    ['#9a6bd0', '#4a2f74'],
  ],
  ghost: [
    [WHITE, '#e08a84'],
    ['#b9c9ea', '#1c3a40'],
  ],
};

/** What is seen of each, by whether anything has been made yet and whether that is as it should be. */
const DRAW: Readonly<
  Record<Exclude<HaltKind, 'show' | 'stamp'>, (to: To, made: boolean, well: boolean, plan: HaltPlan) => void>
> = {
  hen: (to, made, well) => {
    const wall = (low: number, high: number): Line => [[-1, -0.9], [1, -0.9], [1, high], [0, low], [-1, high]]; // prettier-ignore
    shape(to, SHADE, wall(-0.1, 0.3));
    if (made && well) oval(to, SHELL, 0, 0.12, 0.42, 0.56);
    shape(to, BLUE, wall(-0.42, -0.02));
    if (!made || well) return;
    for (const side of [-1, 1]) oval(to, SHELL, side * 0.62, 0.24, 0.2, 0.3, side * 0.7);
    shape(to, WHITE, [[-0.72, 0.02], [-0.4, 0.24], [0.4, 0.24], [0.74, 0], [0.56, -0.6], [0.4, -0.2], [0.2, -0.24], [0.04, -0.8], [-0.16, -0.24], [-0.4, -0.2], [-0.54, -0.5]]); // prettier-ignore
    oval(to, YOLK, 0, 0.12, 0.27, 0.24);
  },
  sew: (to, made, well) => {
    shape(to, made && !well ? '#b99a68' : '#f0dcb2', box(0, 0.12, 2, 1.36));
    if (made && !well) {
      // the folds of it, that all run to where it was caught
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 2 * Math.PI + 0.3;
        shape(to, '#f3e2bd', [[0, 0.1], [1.5 * Math.cos(a), 0.1 + Math.sin(a) * 0.8], [1.5 * Math.cos(a + 0.34), 0.1 + Math.sin(a + 0.34) * 0.8]]); // prettier-ignore
      }
      line(to, THREAD, 0.13, [[-1, -0.3], [-0.72, 0.62], [-0.2, 0.66], [0, 0.1], [0.16, -0.5], [0.66, -0.44], [0.6, 0.3], [1, 0.4]]); // prettier-ignore
    }
    if (made && well)
      for (const x of [-0.98, 0, 0.98])
        line(to, THREAD, 0.17, [
          [x - 0.32, 0.1],
          [x + 0.32, 0.1],
        ]);
    shape(to, BLUE, box(0, -0.74, 2, 0.4));
  },
  bread: (to, made, well) => {
    const loaf = made && !well;
    oval(to, CRUST, 0, 0.1, 0.82, 0.72);
    // a loaf that is whole yet, a clean end to one, or one that has been torn
    if (!made)
      for (const x of [-0.44, 0, 0.44])
        line(to, '#e0a458', 0.13, [
          [x - 0.12, 0.3],
          [x + 0.14, 0.62],
        ]);
    else if (!loaf) oval(to, CRUMB, 0, 0.1, 0.66, 0.57);
    else {
      shape(to, CRUMB, [[-0.6, 0.5], [-0.3, 0.3], [-0.1, 0.62], [0.12, 0.24], [0.5, 0.56], [0.4, 0.1], [0.74, -0.1], [0.3, -0.2], [0.36, -0.56], [0, -0.26], [-0.26, -0.56], [-0.3, -0.14], [-0.74, -0.1], [-0.36, 0.12]]); // prettier-ignore
      for (const [x, y] of [[-0.8, -0.52], [0.84, -0.5], [0.62, -0.62], [-0.5, -0.64]]) oval(to, CRUMB, x, y, 0.11); // prettier-ignore
    }
    if (made && well) for (const [x, y] of [[-0.3, 0.3], [0.2, 0.36], [0.32, -0.1], [-0.1, -0.16]]) oval(to, '#c99f5f', x, y, 0.08, 0.06); // prettier-ignore
    shape(to, BLUE, box(0, -0.82, 2, 0.26));
  },
  wheel: (to, made, well) => {
    to.save();
    if (made && !well) to.rotate(0.3);
    if (made && well) face(to, 0, 0, '#f0a49a', '#d7776d');
    shape(to, BLUE, [[-0.84, -0.1], [0.84, -0.1], [0.72, -0.62], [0.5, -0.84], [-0.5, -0.84], [-0.72, -0.62]]); // prettier-ignore
    shape(to, BRASS, box(0, -0.14, 1.8, 0.14));
    for (const x of [-0.78, 0.78])
      line(to, BRASS, 0.08, [
        [x, -0.1],
        [x, 0.5],
      ]);
    for (let i = -2; i <= 2; i++) shape(to, i % 2 ? WHITE : '#a02c6c', [[(i - 0.5) * 0.4, 0.44], [(i + 0.5) * 0.4, 0.44], [(i + 0.5) * 0.06, 0.95], [(i - 0.5) * 0.06, 0.95]]); // prettier-ignore
    to.restore();
  },
  station: (to, made, well) => {
    if (made && well) {
      for (const x of [-0.17, 0.17]) oval(to, WHITE, x, 0.7, 0.11, 0.3, -x);
      face(to, 0, 0.14, WHITE, '#e08a84');
    }
    // nobody is on it, and it has not stopped
    if (made && !well)
      for (const y of [0.5, 0.26, 0.02])
        line(to, WHITE, 0.07, [
          [-0.9, y],
          [0.3 + y, y],
        ]);
    shape(to, BLUE, [[-0.94, -0.18], [0.94, -0.18], [0.78, -0.72], [-0.78, -0.72]]); // prettier-ignore
    shape(to, BRASS, box(0, -0.2, 1.96, 0.14));
    for (const x of [-0.46, 0.46]) {
      oval(to, '#d5dbe2', x, -0.76, 0.21);
      oval(to, DARK, x, -0.76, 0.13);
    }
  },
  hoist: (to, made, well) => {
    shape(to, '#0d0b0e', box(0, 0, 1.64, 1.9));
    if (made && well) {
      shape(to, '#f0b45e', box(0, 0, 1.5, 1.76));
      for (const side of [-1, 1]) oval(to, '#7a431d', side * 0.36, 0.16, 0.17);
      shape(to, '#2f6b3c', [[-0.5, -0.88], [0.5, -0.88], [0.36, -0.3], [-0.36, -0.3]]); // prettier-ignore
      face(to, 0, -0.14, '#8a4d22', DARK);
    }
    // the gate is drawn back on nothing but the ropes, and the roof of a car that has gone by
    if (made && !well) {
      for (const x of [-0.14, 0.14]) line(to, '#8b8178', 0.06, [[x, 0.95], [x, -0.6]]); // prettier-ignore
      shape(to, BLUE, box(0, -0.78, 1.5, 0.34));
    }
    for (let i = 0; i < 4; i++) shape(to, RED, box(made ? 0.5 + i * 0.13 : -0.7 + i * 0.467, 0, made ? 0.08 : 0.13, 1.9)); // prettier-ignore
  },
  ducks: (to, made, well) => {
    shape(to, '#565459', box(0, 0.1, 2, 0.9));
    shape(to, BLUE, box(0, 0, 1.3, 2));
    if (!made) {
      for (let i = -2; i <= 2; i++) shape(to, SHADE, box(0, i * 0.4, 1.3, 0.07));
      return;
    }
    to.save();
    if (!well) to.rotate(-0.5);
    for (const side of [-1, 1])
      oval(to, '#e6a51c', side * 0.6, well ? -0.42 : -0.1, 0.2, 0.36, side * (well ? 0.2 : -1));
    oval(to, '#ffc93a', 0, -0.44, 0.62, 0.5);
    oval(to, '#ffc93a', 0, 0.3, 0.52, 0.5);
    for (const side of [-1, 1])
      if (well) oval(to, DARK, side * 0.2, 0.42, 0.08, 0.11);
      else for (const k of [-1, 1]) line(to, DARK, 0.06, [[side * 0.22 - 0.09, 0.42 - k * 0.09], [side * 0.22 + 0.09, 0.42 + k * 0.09]]); // prettier-ignore
    oval(to, '#f07a1a', 0, 0.16, 0.28, well ? 0.12 : 0.19);
    if (!well) oval(to, '#8c2f0c', 0, 0.14, 0.17, 0.09);
    to.restore();
    if (!well) for (const [x, y] of [[-0.7, 0.72], [-0.1, 0.9], [0.62, 0.7]]) shape(to, '#fff0a8', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [x + (i % 2 ? 0.07 : 0.17) * Math.sin((i * Math.PI) / 5), y + (i % 2 ? 0.07 : 0.17) * Math.cos((i * Math.PI) / 5)])); // prettier-ignore
  },
  heron: (to, made, well) => {
    shape(to, '#1d5450', box(0, -0.55, 2, 0.9));
    const swims = (x: number, y: number, lean: number) => {
      to.save();
      to.translate(x, y);
      to.rotate(lean);
      shape(to, '#d3541a', [[-0.36, 0], [-0.76, 0.32], [-0.66, 0], [-0.76, -0.32]]); // prettier-ignore
      oval(to, '#ff8420', 0, 0, 0.52, 0.3);
      oval(to, WHITE, 0.28, 0.07, 0.1);
      oval(to, DARK, 0.3, 0.07, 0.05);
      to.restore();
    };
    if (!made || !well) line(to, BLUE, 0.14, [[made ? 0.66 : 0, -1], [made ? 0.66 : 0, -0.5]]); // prettier-ignore
    if (!made) return swims(0, -0.3, 0);
    if (!well) swims(0.62, -0.42, 0);
    // she looks down it, from the top of the picture
    oval(to, '#d9d6d0', -0.3, 0.72, 0.46, 0.4);
    oval(to, DARK, -0.42, 0.92, 0.42, 0.2, 0.3);
    oval(to, well ? DARK : '#7a2a1c', -0.16, 0.68, 0.09, well ? 0.12 : 0.06);
    shape(to, '#f3a31c', [[-0.02, 0.62], [-0.4, 0.4], [well ? -0.12 : -0.3, well ? -0.2 : -0.36]]); // prettier-ignore
    if (well) swims(-0.06, -0.16, 0.12);
    else for (const [x, y] of [[-0.3, -0.52], [-0.52, -0.3], [-0.06, -0.3]]) oval(to, '#d6efe8', x, y, 0.07, 0.1); // prettier-ignore
  },
  theatre: (to, made, well, { play }) => {
    const [left, right] = PLAYERS[play!];
    shape(to, '#8fc8dc', box(0, 0, 2, 2));
    shape(to, '#5f9a52', [[-1, -0.3], [-0.4, -0.1], [0.3, -0.34], [1, -0.12], [1, -1], [-1, -1]]); // prettier-ignore
    if (made && well) {
      face(to, -0.46, -0.24, ...left);
      face(to, 0.5, -0.2, ...right);
    }
    if (made && !well) {
      // the ends of two scenes, with the post there is between, and whoever is in them thrown over
      shape(to, '#5a3418', box(0, 0, 0.24, 2));
      for (const [x, lean, who] of [
        [-0.66, 1.1, right],
        [0.66, -1.1, left],
      ] as const) {
        // prettier-ignore
        to.save();
        to.translate(x, -0.42);
        to.rotate(lean);
        face(to, 0, 0, ...who);
        to.restore();
      }
    }
    // the curtain, down until something has been put on
    const low = made ? 0.42 : -0.72;
    shape(to, RED, box(0, (1 + low) / 2, 2, 1 - low));
    for (let i = 0; i < 5; i++) shape(to, '#8e1f1a', box(-0.82 + i * 0.41, (1 + low) / 2, 0.13, 1 - low));
    shape(to, BRASS, box(0, low, 2, 0.12));
    shape(to, BLUE, box(0, -0.88, 2, 0.24));
  },
  milk: (to, made, well) => {
    const glass: Line = [[-0.5, -0.72], [0.5, -0.72], [0.5, 0.08], [0.24, 0.5], [0.24, 0.86], [-0.24, 0.86], [-0.24, 0.5], [-0.5, 0.08]]; // prettier-ignore
    shape(to, GLASS, glass);
    shape(to, DARK, glass.map(([x, y]) => [x * 0.84, y * 0.92 + 0.01])); // prettier-ignore
    if (made && well) shape(to, WHITE, [[-0.42, -0.65], [0.42, -0.65], [0.42, 0.08], [0.2, 0.44], [-0.2, 0.44], [-0.42, 0.08]]); // prettier-ignore
    shape(to, BLUE, [[-1, -0.95], [1, -0.95], [1, -0.7], [-1, -0.7]]); // prettier-ignore
    if (!made || well) return;
    shape(to, WHITE, [[-0.42, -0.65], [0.42, -0.65], [0.42, -0.36], [-0.42, -0.36]]); // prettier-ignore
    shape(to, WHITE, [[-0.9, -0.62], [-0.6, -0.48], [0.6, -0.48], [0.92, -0.62], [0.8, -0.8], [0.66, -1], [0.5, -0.78], [-0.1, -0.8], [-0.24, -1], [-0.4, -0.78]]); // prettier-ignore
  },
};

/** A goat's head, with its horns up and out: glad, or cross and wet. */
const billy = (to: To, x: number, y: number, coat: string, collar: string, cross: boolean) => {
  for (const s of [-1, 1])
    line(to, '#8d7248', 0.11, [[x + s * 0.12, y + 0.24], [x + s * 0.26, y + 0.6], [x + s * 0.5, y + 0.66], [x + s * 0.58, y + 0.44]]); // prettier-ignore
  for (const s of [-1, 1]) oval(to, coat, x + s * 0.4, y + (cross ? -0.06 : 0.12), 0.2, 0.1, s * (cross ? -1 : -0.3));
  shape(to, collar, box(x, y - 0.42, 0.52, 0.2));
  oval(to, coat, x, y, 0.31, 0.4);
  for (const s of [-1, 1]) {
    oval(to, DARK, x + s * 0.13, y + 0.08, 0.055, 0.075);
    if (cross) line(to, DARK, 0.06, [[x + s * 0.25, y + 0.28], [x + s * 0.05, y + 0.18]]); // prettier-ignore
  }
  oval(to, '#d08a80', x, y - 0.24, 0.13, 0.09);
};
/** Two rows of goats at a bridge that holds one: whoever is on it now, or two that have met, in the water under it. */
function pass(to: To, { rows, fell, way }: Bridge) {
  shape(to, '#9cc6d8', box(0, 0, 2, 2));
  shape(to, '#5f9a52', [[-1, -1], [-1, -0.12], [-0.62, -0.12], [-0.5, -1]]); // prettier-ignore
  shape(to, '#5f9a52', [[1, -1], [1, -0.12], [0.62, -0.12], [0.5, -1]]); // prettier-ignore
  shape(to, '#1f6f70', [[-0.52, -1], [-0.58, -0.6], [0.58, -0.6], [0.52, -1]]); // prettier-ignore
  shape(to, '#8a5a30', box(0, -0.16, 1.4, 0.12));
  if (fell.since < SITS) {
    HERDS.forEach(([coat, collar], i) => billy(to, i ? way * 0.42 : way * -0.42, -0.28, coat, collar, true));
    shape(to, '#1f6f70', box(0, -0.88, 1.3, 0.3));
    for (const x of [-0.42, 0.42]) line(to, WHITE, 0.07, [[x - 0.34, -0.74], [x + 0.34, -0.74]]); // prettier-ignore
    return;
  }
  // each is seen for as long as it is on it
  rows.forEach(({ isOn, past }, i) => {
    if (isOn) billy(to, ((i ? -way : way) * past * 0.62) / PLANKS, 0.32, ...HERDS[i], false);
  });
}
/** A waiter's head over a bow: a black cat with somebody's dinner, or a pig with a pile of plates; and with that on its head. */
const waiter = (to: To, x: number, y: number, pig: boolean, wears: boolean, way: number) => {
  const fur = pig ? '#e9a294' : '#3a3a44';
  for (const s of [-1, 1]) shape(to, fur, [[x + s * 0.32, y + 0.5], [x + s * 0.34, y + 0.1], [x + s * 0.06, y + 0.3]]); // prettier-ignore
  oval(to, fur, x, y, 0.36, 0.34);
  oval(to, pig ? '#d08a80' : WHITE, x, y - 0.13, 0.17, 0.12);
  for (const s of [-1, 1]) {
    oval(to, WHITE, x + s * 0.14, y + 0.1, 0.09, 0.11);
    oval(to, DARK, x + s * 0.13, y + (wears ? 0.06 : 0.1), 0.045, 0.06);
    shape(to, pig ? BRASS : BLUE, [[x, y - 0.4], [x + s * 0.26, y - 0.3], [x + s * 0.26, y - 0.52]]); // prettier-ignore
  }
  const [u, v] = wears ? [x, y + 0.3] : [x + way * 0.44, y + 0.16];
  if (pig)
    for (const k of [0, 1, 2]) oval(to, k % 2 ? '#c9c2b2' : WHITE, u + (wears ? 0.05 * (k - 1) : 0), v + 0.12 * k, 0.36, 0.07); // prettier-ignore
  else {
    if (!wears) oval(to, WHITE, u, v, 0.4, 0.07);
    oval(to, PASTA, u, v + 0.1, 0.27, 0.15);
    if (wears) for (const k of [-3, -2, 2, 3]) line(to, PASTA, 0.08, [[u + k * 0.07, v + 0.1], [u + k * 0.125, v - 0.12], [u + k * 0.125, v - 0.4 + 0.05 * Math.abs(k)]]); // prettier-ignore
    oval(to, '#b5402a', u, v + 0.21, 0.13, 0.08);
  }
};
const PASTA = '#efc45e';
/** Two rows of waiters at a swing door: whoever is through it now, or two that have met, on either side of it. */
function doorway(to: To, { rows, fell, way }: Bridge) {
  shape(to, '#cfccbd', box(-0.5, 0, 1, 2));
  shape(to, '#7d3a52', box(0.5, 0, 1, 2));
  shape(to, '#8a5a30', box(0, -0.86, 2, 0.28));
  const hit = fell.since < SITS,
    on = hit ? -1 : rows.findIndex(({ isOn }) => isOn),
    goes = on ? -way : way;
  // it is shut, or swung round before whoever it is
  shape(to, '#2d7d55', on < 0 ? box(0, 0, 0.12, 1.5) : [[0, -0.72], [goes * 0.5, -0.6], [goes * 0.5, 0.64], [0, 0.76]]); // prettier-ignore
  if (hit) for (const i of [0, 1]) waiter(to, (i ? way : -way) * 0.5, -0.2, i === 1, true, i ? -way : way);
  else if (on >= 0) waiter(to, (goes * rows[on].past * 0.62) / PLANKS - goes * 0.1, -0.08, on === 1, false, goes);
}
/** A robin's head in a knitted hat, that looks the way it goes with a worm in its bill, or out at us with a cross to each eye. */
const robin = (to: To, x: number, y: number, hat: string, way: number, knocked: boolean) => {
  oval(to, '#6b4a34', x, y, 0.3, 0.29);
  oval(to, '#e8742c', x + (knocked ? 0 : way * 0.08), y - 0.07, 0.23, 0.21);
  shape(to, hat, [[x - 0.31, y + 0.12], [x + 0.31, y + 0.12], [x + 0.2, y + 0.38], [x - 0.2, y + 0.38]]); // prettier-ignore
  oval(to, WHITE, x, y + 0.42, 0.09);
  if (knocked) {
    for (const s of [-1, 1]) for (const k of [-1, 1]) line(to, DARK, 0.05, [[x + s * 0.12 - 0.06, y - k * 0.06], [x + s * 0.12 + 0.06, y + k * 0.06]]); // prettier-ignore
    shape(to, DARK, [[x - 0.05, y - 0.1], [x + 0.05, y - 0.1], [x, y - 0.21]]); // prettier-ignore
    return;
  }
  oval(to, DARK, x + way * 0.12, y + 0.02, 0.05, 0.06);
  shape(to, DARK, [[x + way * 0.25, y + 0.01], [x + way * 0.25, y - 0.12], [x + way * 0.42, y - 0.07]]); // prettier-ignore
  line(to, '#e07f8c', 0.08, [
    [x + way * 0.4, y - 0.05],
    [x + way * 0.5, y - 0.17],
    [x + way * 0.42, y - 0.29],
  ]);
};
/** Two rows of robins at a nest: a chick with its bill open and whoever is over it now; or one that bawls, for two that have met. */
function nestling(to: To, { rows, fell, way }: Bridge) {
  shape(to, '#a9d8d6', box(0, 0, 2, 2));
  shape(to, '#5f9a52', box(0, -0.9, 2, 0.24));
  const hit = fell.since < SITS,
    on = hit ? -1 : rows.findIndex(({ isOn }) => isOn),
    fed = on >= 0 && rows[on].past > 0;
  oval(to, '#c9c5cc', 0, -0.2, 0.52, 0.5);
  for (const s of [-1, 1])
    if (hit || fed)
      line(to, DARK, 0.07, hit ? [[s * 0.42, 0.18], [s * 0.24, 0.08], [s * 0.42, -0.02]] : [[s * 0.36, 0], [s * 0.25, 0.1], [s * 0.14, 0]]); // prettier-ignore
    else oval(to, DARK, s * 0.32, 0.06, 0.07, 0.08);
  oval(to, '#f0a92c', 0, -0.26, hit ? 0.33 : fed ? 0.3 : 0.27, hit ? 0.3 : fed ? 0.1 : 0.22);
  if (!fed) oval(to, '#a5241c', 0, -0.25, hit ? 0.24 : 0.18, hit ? 0.21 : 0.13);
  shape(to, '#8f6233', [[-0.74, -0.52], [0.74, -0.52], [0.5, -0.94], [-0.5, -0.94]]); // prettier-ignore
  line(to, '#c08f50', 0.06, [[-0.62, -0.62], [0.1, -0.68], [0.64, -0.6]]); // prettier-ignore
  const HATS = [BLUE, YELLOW];
  if (hit) for (const i of [0, 1]) robin(to, (i ? way : -way) * 0.68, 0.3, HATS[i], 1, true);
  else if (on >= 0) robin(to, ((on ? -way : way) * rows[on].past * 0.5) / PLANKS, 0.5, HATS[on], on ? -way : way, false); // prettier-ignore
}
/** A penguin from its cap to its ring, that looks the way it goes: glad, or cross; and upside down where it goes in. */
const penguin = (to: To, x: number, y: number, has: string, way: number, cross: boolean, dives = false) => {
  const up = dives ? -1 : 1,
    at = (u: number, v: number) => [x + way * u, y + up * v] as const;
  oval(to, '#30303a', ...at(0, -0.34), 0.29, 0.4);
  oval(to, WHITE, ...at(0.08, -0.36), 0.18, 0.32);
  line(to, has, 0.15, [at(-0.27, -0.46), at(0.27, -0.46)]); // prettier-ignore
  oval(to, '#30303a', ...at(0, 0.12), 0.27, 0.27);
  oval(to, WHITE, ...at(0.11, 0.07), 0.14, 0.15);
  oval(to, DARK, ...at(0.13, 0.1), 0.045, 0.06);
  shape(to, has, [at(-0.28, 0.18), at(0.28, 0.18), at(0.18, 0.4), at(-0.18, 0.4)]);
  shape(to, '#f0a02c', [at(0.22, 0.06), at(0.22, -0.08), at(0.42, -0.05)]);
  if (cross) line(to, DARK, 0.06, [at(0.04, 0.22), at(0.24, 0.14)]); // prettier-ignore
};
/** Two rows of penguins at a hole in the ice: whoever is through it now, up or down, or two that are stuck in it. */
function floe(to: To, { rows, fell, way }: Bridge) {
  shape(to, '#e8b6a4', box(0, 0.5, 2, 1));
  shape(to, '#2c96a2', box(0, -0.6, 2, 0.8));
  shape(to, '#bcd8e6', box(0, -0.1, 2, 0.2));
  for (const s of [-1, 1]) shape(to, '#eef6fb', box(s * 0.78, -0.12, 0.44, 0.3));
  const hit = fell.since < SITS,
    on = hit ? -1 : rows.findIndex(({ isOn }) => isOn);
  if (hit) for (const i of [0, 1]) penguin(to, (i ? way : -way) * 0.3, 0.22, i ? YELLOW : BLUE, i ? -way : way, true);
  else if (on >= 0) penguin(to, 0, ((on ? -1 : 1) * rows[on].past * 0.5) / PLANKS, on ? YELLOW : BLUE, on ? -way : way, false, on === 1); // prettier-ignore
}
/** What there is to see of two that take turns. */
const CROSSES: Readonly<Record<TurnerKind, (to: To, bridge: Bridge) => void>> = {
  bridge: pass,
  door: doorway,
  nest: nestling,
  icehole: floe,
};
export const crossing = (to: To, bridge: Bridge) => {
  CROSSES[bridge.kind](to, bridge);
};
/** The coat of each row, and what it has round its neck. */
const HERDS: readonly (readonly [coat: string, collar: string])[] = [
  [WHITE, BLUE],
  ['#96602f', BRASS],
];

const starred = (to: To, colour: string, x: number, y: number, r: number) =>
  shape(to, colour, Array.from({ length: 10 }, (_, i) => {
    const far = i % 2 ? r * 0.45 : r,
      a = Math.PI / 2 - (i / 10) * 2 * Math.PI;
    return [x + far * Math.cos(a), y + far * Math.sin(a)];
  })); // prettier-ignore

/** What each of the two did last, of three who keep time: nothing yet, what it should, or not. */
const KEPT: Readonly<Record<TrioKind, (to: To, colour: string, last: Struck, which: number) => void>> = {
  // a cake that has gone up from its pan, and a drop of what is poured; or one that has flopped, and a splash
  fry: (to, colour, last, which) => {
    const wrong = last < 0;
    if (which) {
      if (!wrong) {
        shape(to, colour, [[0, 0.74], [0.32, -0.02], [-0.32, -0.02]]); // prettier-ignore
        oval(to, colour, 0, -0.2, 0.37);
      } else {
        oval(to, ASH, 0, -0.42, 0.52, 0.17);
        for (const [x, y, r] of [[-0.42, 0.02, 0.1], [0, 0.22, 0.13], [0.4, -0.02, 0.1]] as const) oval(to, ASH, x, y, r); // prettier-ignore
      }
      return;
    }
    line(to, wrong ? ASH : colour, 0.2, [[-0.5, -0.24], [-0.34, -0.5], [0.24, -0.5], [0.4, -0.24]]); // prettier-ignore
    oval(to, wrong ? ASH : '#e39a45', wrong ? 0.16 : -0.06, wrong ? 0.36 : 0.3, 0.42, 0.17, wrong ? -0.9 : 0.2);
  },
  // two hands that have met, and the star over them; or one that has nobody's to take
  swings: (to, colour, last, which) => {
    const wrong = last < 0;
    // each is on the side of the spring's that it is on
    if (which) to.scale(-1, 1);
    line(to, colour, 0.24, [[-0.62, -0.5], wrong ? [-0.3, -0.34] : [-0.06, -0.12]]); // prettier-ignore
    line(to, wrong ? '#5a5560' : '#d6452f', 0.24, [[0.62, -0.5], wrong ? [0.44, -0.4] : [0.06, -0.12]]); // prettier-ignore
    if (!wrong) starred(to, '#ffd76a', 0, 0.42, 0.34);
    else for (const s of [-1, 1]) line(to, ASH, 0.11, [[s * 0.06, 0.62], [s * 0.2, 0.36], [s * 0.05, 0.16]]); // prettier-ignore
  },
  // a note, or a broken one that has fallen over
  band: (to, colour, last) => {
    const broken = last < 0,
      ink = broken ? ASH : colour;
    if (broken) to.rotate(0.5);
    if (broken) for (const s of [-1, 1]) oval(to, ink, s * 0.17 - 0.06, -0.52 + s * 0.05, 0.15, 0.2, 0.5 + s * 0.3);
    else oval(to, ink, -0.1, -0.5, 0.3, 0.22, 0.4);
    line(to, ink, 0.1, broken ? [[0.2, -0.46], [0.3, -0.02], [0.02, 0.16], [0.26, 0.5]] : [[0.16, -0.44], [0.16, 0.66]]); // prettier-ignore
    line(to, ink, 0.13, broken ? [[0.26, 0.5], [0.5, 0.2], [0.44, -0.04]] : [[0.16, 0.66], [0.46, 0.36], [0.42, 0.04]]); // prettier-ignore
  },
};
export function drawKept(to: To, kind: TrioKind, made: readonly [Struck, Struck]) {
  for (let i = 0; i < 2; i++) {
    to.save();
    to.translate(i ? 0.38 : -0.44, i ? -0.06 : 0.06);
    to.scale(0.82, 0.82);
    // one that has done nothing yet is hardly there
    if (!made[i]) to.globalAlpha = 0.3;
    KEPT[kind](to, i ? YELLOW : BLUE, made[i], i);
    to.restore();
  }
}

export class Latest {
  /** The film's pictures, each of its shapes with its colour as the page says one. */
  private readonly film: readonly (readonly { readonly line: Line; readonly colour: string }[])[];
  constructor(private readonly plan: HaltPlan) {
    this.film = plan.film
      ? pictures(plan.film).map((cels) => cels.map(({ line, dye }) => ({ line, colour: css(dye) })))
      : [];
  }

  draw(to: To, { last, good }: Halt) {
    const { kind, flip } = this.plan;
    if (kind === 'stamp') return;
    if (flip) to.scale(-1, 1);
    if (kind !== 'show') {
      DRAW[kind](to, last.marks > 0, good, this.plan);
      return;
    }
    const { w, h } = PICTURE,
      [{ from, to: until }] = last.mark,
      times = until - from < 0.02 ? 1 : OVER;
    to.scale(2 / w, 2 / w);
    to.save();
    to.beginPath();
    to.rect(-w / 2, -h / 2, w, h);
    to.clip();
    oval(to, SCREEN, 0, 0, w);
    for (let i = 0; i < times && last.marks; i++) {
      // each is let through by as much as makes all of them alike
      to.globalAlpha = 1 / (i + 1);
      const along = from + (until - from) * (times > 1 ? i / (times - 1) : 0.5);
      // the film goes up, with the next picture under this one
      for (let n = -1; n <= 1; n++)
        if (Math.abs(n - along) < 1) {
          to.save();
          to.translate(0, (n - along) * h);
          for (const { line, colour } of this.film[partOf(last.which - n)]) shape(to, colour, line);
          to.restore();
        }
    }
    to.restore();
  }
}
