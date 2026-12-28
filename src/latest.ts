/**
 * The last thing that a machine which has to stop has made, very small, for the
 * page's button that goes over to it: a picture or a smear, an egg in its cup
 * or a broken one, a bottle that is full or milk all round it. It is what the
 * machine says it did, and nothing here knows how that came about.
 *
 * It is drawn in a square from -1 to 1 each way, with up being up.
 */
import type { Dye } from './carve';
import { PICTURE, pictureOf, pictures } from './films';
import { isWell, type Halt } from './halts';
import type { HaltKind, HaltPlan } from './level';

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

const BLUE = '#3f78d8',
  SHADE = '#2450a0',
  SHELL = '#ecc79c',
  WHITE = '#f7f3e8',
  YOLK = '#ffb41c',
  GLASS = '#bfe0e2',
  DARK = '#1c3a40',
  SCREEN = '#c9b48c';

/** What is seen of each, by whether anything has been made yet and whether that is as it should be. */
const DRAW: Readonly<Record<Exclude<HaltKind, 'show' | 'stamp'>, (to: To, made: boolean, well: boolean) => void>> = {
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

export class Latest {
  /** The film's pictures, each of its shapes with its colour as the page says one. */
  private readonly film: readonly (readonly { readonly line: Line; readonly colour: string }[])[];
  constructor(private readonly plan: HaltPlan) {
    this.film = plan.film
      ? pictures(plan.film).map((cels) => cels.map(({ line, dye }) => ({ line, colour: css(dye) })))
      : [];
  }

  draw(to: To, { last }: Halt) {
    const { kind, flip } = this.plan;
    if (kind === 'stamp') return;
    if (flip) to.scale(-1, 1);
    if (kind !== 'show') {
      DRAW[kind](to, last.marks > 0, isWell(last));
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
      for (let n = -1; n <= 1; n++)
        if (Math.abs(along + n) < 1) {
          to.save();
          to.translate((along + n) * w, 0);
          for (const { line, colour } of this.film[pictureOf(last.which - n)]) shape(to, colour, line);
          to.restore();
        }
    }
    to.restore();
  }
}
