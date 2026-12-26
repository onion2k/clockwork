/**
 * A level's drawing as it stands, very small, on the page's button that goes
 * over to it: so that from the plate it is seen that a wheel draws something,
 * and whether it is coming out as a drawing or as a mess. It is the same marks
 * as are on the slate, and nothing here knows how they come to be made.
 *
 * It is drawn a few times a second and not every frame: it is no bigger than a
 * thumbnail, and nobody sees the difference but the machine.
 */
import type { Marks } from './drawing';
import { BOARD, CASE, SLATE, type ChalkDye } from './level';
import type { Rig } from './rig';

/** What each stick draws, as the page says a colour. */
const INK: Readonly<Record<ChalkDye, string>> = { white: '#f3e6cb', rose: '#f08494', lemon: '#f2c85c', sky: '#8fcbf5' };
/** How wide a line is, in points of the screen: much thicker for its size than on the slate, or it would not be seen. */
const WIDE = 1.15;
/** How long between one and the next, in seconds. */
const EVERY = 1 / 15;
/** How much of the button the slate fills. */
const FILLS = 0.94;

export class Little {
  private readonly to: CanvasRenderingContext2D;
  private since = Infinity;
  /** What it was last drawn of, so that another level's is drawn at once. */
  private of: object | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.to = canvas.getContext('2d')!;
  }

  /** Draws it, if it is time to. `dt` is how long since it was last asked. */
  draw({ drawing, draughtsman }: Rig, dt: number) {
    const of = drawing ?? draughtsman;
    this.since += dt;
    if (!of || (of === this.of && this.since < EVERY)) return;
    this.of = of;
    this.since = 0;
    const { canvas, to } = this,
      side = Math.round(canvas.clientWidth * devicePixelRatio);
    // it is not on the page
    if (!side) return;
    if (canvas.width !== side) canvas.width = canvas.height = side;
    to.setTransform(1, 0, 0, 1, 0, 0);
    to.clearRect(0, 0, side, side);
    to.lineCap = 'round';
    // up the slate is up the screen
    const scaled = (reach: number) => {
      const k = (FILLS * side) / 2 / reach;
      to.setTransform(k, 0, 0, -k, side / 2, side / 2);
      to.lineWidth = (WIDE * devicePixelRatio) / k;
    };
    if (drawing) {
      const { plan, at } = drawing;
      scaled(plan.kind === 'slate' ? SLATE.r : plan.wide / 2 - CASE);
      if (plan.kind === 'slate') to.rotate(-at);
      for (const crank of drawing.cranks)
        for (let pen = 0; pen < crank.plan.pens.length; pen++)
          this.lines(crank.marks, pen, crank.plan.pens[pen].dye, plan.kind === 'slate' ? 0 : at, (i) =>
            drawing.bright(crank, i),
          );
    } else if (draughtsman) {
      scaled(BOARD.w / 2);
      this.lines(draughtsman.marks, 0, draughtsman.plan.dye, 0, (i) => draughtsman.bright(i));
    }
  }

  /** All that one pen drew that has not gone, the whole of it at one stroke. */
  private lines(
    { x, y, along, long, pen, most }: Marks,
    which: number,
    dye: ChalkDye,
    by: number,
    bright: (i: number) => number,
  ) {
    const { to } = this;
    to.beginPath();
    for (let i = 0; i < most; i++) {
      if (pen[i] !== which || !long[i] || bright(i) < 0.5) continue;
      const c = (Math.cos(along[i]) * long[i]) / 2,
        s = (Math.sin(along[i]) * long[i]) / 2;
      to.moveTo(x[i] + by - c, y[i] - s);
      to.lineTo(x[i] + by + c, y[i] + s);
    }
    to.strokeStyle = INK[dye];
    to.stroke();
  }
}
