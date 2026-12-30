/**
 * A level's drawing as it stands, very small, on the page's button that goes
 * over to it: so that from the plate it is seen that a wheel draws something,
 * and whether it is coming out as a drawing or as a mess. A machine that has to stop shows the last thing it made
 * (`latest.ts`). It is the same marks
 * as are on the slate or in the sand, and nothing here knows how they come to be made. In a garden with no pattern a stone
 * that a rake has run over is marked, so that it is seen from the plate on a phone.
 *
 * It is drawn a few times a second and not every frame: it is no bigger than a
 * thumbnail, and nobody sees the difference but the machine.
 */
import type { Drawing, Marks } from './drawing';
import { BOARD, CASE, SLATE, type ChalkDye, type Garden } from './level';
import { crossing, drawKept, Latest } from './latest';
import type { Rig } from './rig';

/** What each stick draws, as the page says a colour. */
const INK: Readonly<Record<ChalkDye, string>> = { white: '#f3e6cb', rose: '#f08494', lemon: '#f2c85c', sky: '#8fcbf5' };
/** A bed of sand, what a rake leaves there, and a stone. */
const BED = '#c3ad85',
  FURROW = '#8a744f',
  STONE = '#5d5a57',
  RUN_OVER = '#e2461c';
/** How much of the room round a stone is the stone. */
const STANDS = 0.75;
/** What is left by one rake, as so much of its width each over the last: two furrows and the ridge between, which is all there is the room for. */
const RAKED = [
  [1, FURROW],
  [0.55, BED],
  [0.16, FURROW],
] as const;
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
  /** What draws the last thing that was made, where that is what there is to see. */
  private latest: Latest | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.to = canvas.getContext('2d')!;
  }

  /** Draws it, if it is time to. `dt` is how long since it was last asked. */
  draw({ drawing, draughtsman, halt, bridge, trio }: Rig, dt: number) {
    const of = drawing ?? draughtsman ?? halt ?? bridge ?? trio;
    this.since += dt;
    if (!of || (of === this.of && this.since < EVERY)) return;
    if (of !== this.of) this.latest = halt && new Latest(halt.plan);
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
      const { plan, at } = drawing,
        round = plan.kind === 'slate';
      if (plan.garden) {
        to.fillStyle = BED;
        to.fillRect(0, 0, side, side);
      }
      scaled(round ? SLATE.r : plan.wide / 2 - CASE);
      if (round) to.rotate(-at);
      for (const crank of drawing.cranks)
        for (let pen = 0; pen < crank.plan.pens.length; pen++) {
          const { dye, wide } = crank.plan.pens[pen];
          this.lines(crank.marks, pen, round ? 0 : at, (i) => drawing.bright(crank, i));
          if (!plan.garden) this.stroke(INK[dye]);
          else
            for (const [of, colour] of RAKED) {
              to.lineWidth = wide * of;
              this.stroke(colour);
            }
        }
      if (plan.garden) this.stones(plan.garden, drawing);
    } else if (draughtsman) {
      scaled(BOARD.w / 2);
      this.lines(draughtsman.marks, 0, 0, (i) => draughtsman.bright(i));
      this.stroke(INK[draughtsman.plan.dye]);
    } else if (halt) {
      scaled(1);
      this.latest!.draw(to, halt);
    } else if (bridge) {
      scaled(1);
      crossing(to, bridge);
    } else if (trio) {
      scaled(1);
      drawKept(to, trio.plan.kind, trio.made);
    }
  }

  private stroke(colour: string) {
    this.to.strokeStyle = colour;
    this.to.stroke();
  }

  /** What stands in a bed of sand, and over that the stones a rake has run over, where there is no pattern to say so. */
  private stones(garden: Garden, drawing: Drawing) {
    this.stand(STONE, garden, drawing, false);
    if (garden.guide !== 'pressed') this.stand(RUN_OVER, garden, drawing, true);
  }

  /** Those that have been run over, or the rest: round a long bed each is the same again and again. */
  private stand(colour: string, { stones, middle, reach, guide }: Garden, drawing: Drawing, run: boolean) {
    const { to } = this,
      { plan, at, cranks, over } = drawing;
    to.fillStyle = colour;
    to.beginPath();
    for (let i = 0; i < stones.length; i++) {
      const { x, y, r } = stones[i];
      if ((guide !== 'pressed' && over[i]) !== run) continue;
      if (plan.kind === 'slate') {
        this.dot(x, y, r * STANDS);
        continue;
      }
      const again = cranks[0].stones,
        half = plan.wide / 2;
      // from off the one side of the button to off the other
      for (let u = ((x + at + half) % again) - half - again; u < half + again; u += again) this.dot(u, y, r * STANDS);
    }
    if (!run && middle !== 'none') this.dot(0, 0, reach * STANDS);
    to.fill();
  }
  private dot(x: number, y: number, r: number) {
    this.to.moveTo(x + r, y);
    this.to.arc(x, y, r, 0, 2 * Math.PI);
  }

  /** The way all goes that one pen drew and that has not gone, for the whole of it to be drawn at one stroke. */
  private lines({ x, y, along, long, pen, most }: Marks, which: number, by: number, bright: (i: number) => number) {
    const { to } = this;
    to.beginPath();
    for (let i = 0; i < most; i++) {
      if (pen[i] !== which || !long[i] || bright(i) < 0.5) continue;
      const c = (Math.cos(along[i]) * long[i]) / 2,
        s = (Math.sin(along[i]) * long[i]) / 2;
      to.moveTo(x[i] + by - c, y[i] - s);
      to.lineTo(x[i] + by + c, y[i] + s);
    }
  }
}
