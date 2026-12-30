/**
 * The plate as it is drawn. What stands still, the plate and its holes, the
 * dials' faces and the tray, is made again when a level is opened; what
 * moves is a fixed set of pools, sized once and written into every frame.
 * It is handed a picture of the game, and knows neither the game nor the
 * renderer.
 */
import type { GameGroup } from 'artshape-render/game/renderer';
import type { Mesh } from 'artshape-render/mesh/types';
import { passing, settling } from './arrival';
import { FAINT, lightOf, tailOf, thickOf, type Clues } from './clue';
import { layLinks, MOST_LINKS, type Loop } from './chain';
import * as shape from './cogs';
import { FINISH, turned, type Finish } from './finishes';
import { onEasel, SIZES, type Level, type Point, type Size } from './level';
import { Dressing } from './dressing';
import { STEADY, type Gilding } from './gilding';
import { jumped } from './phase';
import { Pool, type Colour } from './pool';
import { isChain, type Part, type Piece, type Tier } from './train';
import type { Rig } from './rig';
import { isPlain } from './room';
import type { Toy } from './toy';
import { roundRect } from './window';
import type { Works } from './works';
import { planTray, type TrayPlan } from './tray';
import {
  DIAL_Z,
  EASEL,
  HELD_Z,
  holeAt,
  inFront,
  PLATE,
  THICK,
  TIER_Z,
  TOP_Z,
  TRAY,
  UNIT,
  type Eye,
  type Vec3,
} from './view';

/** A wheel on the plate, and how far round it is. */
export interface DrawnWheel extends Part {
  readonly angle: number;
  /** How far off its axle it is, from 0 to 1, as a stepper is while it is turned to the other half of the beat. */
  readonly up: number;
  readonly rusted: boolean;
}

/** A chain round two wheels: their holes and sizes, and how far round the first of them is. */
export interface DrawnChain {
  readonly tier: Tier;
  readonly from: number;
  readonly to: number;
  readonly sizeFrom: Size;
  readonly sizeTo: Size;
  readonly angle: number;
}

/** Everything that changes from frame to frame, as the scene is told it. */
export interface Picture {
  readonly level: Level;
  /** The wheels on the plate, the dials' own first among them and then those rusted on, and the spring's left out. */
  readonly wheels: readonly DrawnWheel[];
  /** The chain on the plate, if there is one. */
  readonly chain: DrawnChain | null;
  readonly spring: number;
  /** How far up from the lower tier to the upper the spring's own wheel is, from 0 to 1: on nearly every level it stays down. */
  readonly lift: number;
  /** Each dial's hand, and the frame that goes round at the speed the hand should. */
  readonly dials: readonly { readonly hole: number; readonly hand: number; readonly frame: number }[];
  /** The wheel in the hand: where its middle is on the plate, and the tier it would go to if let go. */
  readonly held: {
    readonly size: Size;
    readonly x: number;
    readonly y: number;
    readonly tier: Tier;
    readonly ticks: boolean;
  } | null;
  /** The wheels that one would turn, or be turned by, if let go: those with a light round them. */
  readonly links: readonly Part[];
  /** The chain in the hand: where it is on the plate, and the two wheels it would go round if let go. */
  readonly heldChain: { readonly x: number; readonly y: number; readonly on: DrawnChain | null } | null;
  /** What is known to be right, and how brightly each of it is lit. */
  readonly gold: readonly Piece[];
  readonly gilding: Gilding;
  /** The holes what is in the hand would go in. */
  readonly rings: readonly number[];
  readonly hint: Part | null;
  /** How far round that is shown. */
  readonly hintAngle: number;
  readonly hintChain: DrawnChain | null;
  /** What in the tray has been tapped, and so stands up out of it. */
  readonly armed: Size | 'chain' | 'step' | null;
  /** A stack being looked into, and how far its upper wheel has been lifted aside, 0 to 1. */
  readonly peek: { readonly hole: number; readonly amount: number } | null;
  /** How many of each size are left in the tray, 1 to 4; and how many wheels are on the plate. */
  readonly left: readonly number[];
  readonly chainLeft: boolean;
  readonly stepLeft: number;
  readonly used: number;
  /** How long the plate has stood solved, or -1; and when the light through it comes to each hole. */
  readonly solvedFor: number;
  readonly arrivals: readonly number[];
  /** How far a locked train is off where it stopped, as an angle of the spring's. */
  readonly shake: number;
  /** How bright the arrow round each last wheel is, and the spring's. */
  readonly clues: Clues;
  /** What the machine round the puzzle is doing, and the toy that the dials drive, or the rig. */
  readonly works: Works;
  readonly toy: Toy;
  readonly rig: Rig;
}

/** The most holes a level is drawn with, the most dials, and the most wheels rusted on: a pool is never sized again. */
export const MOST_HOLES = 9,
  MOST_DIALS = 3,
  MOST_RUSTED = 3;
const MOST_CUPS = 16;

/** Where the shape of a wheel is among all of them: by its size, and the stepper's after those. */
const STEPPER = SIZES.length;
const shapeOf = ({ size, ticks }: { readonly size: Size; readonly ticks?: boolean }) => (ticks ? STEPPER : size - 1);

const BED_Z = -4.4;
/** How far up a stepper goes to be turned: clear of the teeth that it is among. */
const FACED_UP = 7;
/** How far outside its teeth the light round a wheel stands, where a size is `UNIT` of the same. */
const MEETS_OUT = 0.5;
/** The light on what is known to be right, which is the gold that goes through a train come right, at its brightest. */
const GILT = [1, 0.46, 0.08] as const,
  GILT_LIGHT = 1.35;
/** How far outside a wheel's teeth it stands, for brass is as gold as it is; and how far down in them it comes out from. */
const GILT_OUT = 0.7,
  GILT_FROM = 1.2;
/** How much bigger the wheel that has been tapped in the tray is drawn, and how much nearer the eye. */
const ARMED_SCALE = 1.2,
  ARMED_NEAR = 6;

/**
 * The chain as it lies in the tray, and in a hand that is over no wheels: a short loop, so that its links can be drawn
 * large enough to be seen for links.
 */
const SLACK: Loop = { a: [-1.5, 0], sizeA: 1, b: [1.5, 0], sizeB: 1, angle: 0.1 };
const SLACK_HELD = 1;
/** A belt as it lies there: no longer than the chain is, and crossed, so that it is told for what it does. */
const SLACK_BELT: Loop = { a: [-6.9, 0], sizeA: 0.6, b: [6.9, 0], sizeB: 0.6, angle: 0.1, crossed: true };
/** How far a run of a belt is lifted over the other where they cross, and that one pressed down. */
const CROSSING = 1.3;

/** How far outside the teeth the arrow round a wheel goes, and how wide its tail is by its point, and at the end for that. */
const CLUE_OUT = 3.4,
  CLUE_WIDE = 1.9,
  CLUE_ENDS = 0.15;
/** The tail is so many bits to a radian, each a little longer than its share, and no arrow is of more than this. */
const CLUE_BITS = 11,
  CLUE_MOST = Math.ceil(tailOf(9) * CLUE_BITS);
/** Faint, they lie on the plate with the wheels over them; bright, they are over everything. */
const CLUE_LOW = 0.5;
/** Red is the spring's, as its stone is; then the colour of each last wheel's stone, or the gold of a dial's frame. */
const CLUE_RED = [1, 0.1, 0.06] as const,
  CLUE_STONES = [
    [0.12, 0.5, 1.5],
    [1.1, 0.62, 0.04],
  ] as const,
  CLUE_GOLD = [1.1, 0.62, 0.12] as const;

export class PlateScene {
  private readonly wheels = SIZES.map(shape.wheel);
  /** One pool to a size and a metal: brass is the lower tier's and the tray's, steel the upper's. */
  private readonly brass = this.wheels.map((m, i) => new Pool(m, turned('brass', SIZES[i]), MOST_HOLES + 2));
  private readonly steel = [
    ...this.wheels.map((m, i) => new Pool(m, turned('steel', SIZES[i]), MOST_HOLES + 1)),
    // a level has two at the most: on the plate, in the hand or in the tray, where one lies for however many there are
    new Pool(shape.stepper(), turned('steel', 2), 2),
  ];
  /** Those that do not come off, on either tier, and the nut that each is held by. */
  private readonly rust = this.wheels.map((m) => new Pool(m, FINISH.rust, MOST_RUSTED));
  private readonly nuts = new Pool(shape.nut(), FINISH.rust, MOST_RUSTED);
  private readonly outlines = [...SIZES.map(shape.wheelLine), shape.stepperLine()];
  private readonly lines = this.outlines.map((m) => new Pool(m, FINISH.faint, 2));
  /** The light on a wheel as it goes through a train that has come right. */
  private readonly gleams = this.outlines.map((m) => new Pool(m, FINISH.lit, MOST_HOLES + 1));
  /** The light on what is known to be right, which has a brightness of its own. */
  private readonly gilt = [...SIZES.map(shape.wheelLight), shape.stepperLight()].map(
    (m) => new Pool(m, FINISH.clue, MOST_HOLES, true),
  );
  private readonly giltLinks = new Pool(shape.linkLight(), FINISH.clue, MOST_LINKS, true);
  /** The light round a wheel that the one in the hand would meet. */
  private readonly meets = this.outlines.map((m) => new Pool(m, FINISH.pale, MOST_HOLES));
  private readonly lowAxles = new Pool(shape.axle(TIER_Z[0] + THICK / 2 + 1.6), FINISH.axle, MOST_HOLES);
  private readonly highAxles = new Pool(shape.axle(TIER_Z[1] + THICK / 2 + 1.6), FINISH.axle, MOST_HOLES);
  private readonly setting = new Pool(shape.setting(), FINISH.gold, 3);
  private readonly ruby = new Pool(shape.ruby(), FINISH.ruby, 1);
  /** On the last wheel of a level with a rig, for that wheel to be to its half as the spring is to the other. */
  private readonly sapphire = new Pool(shape.ruby(), FINISH.sapphire, 1);
  /** And on the other, where there are two. */
  private readonly topaz = new Pool(shape.ruby(), FINISH.topaz, 1);
  private readonly hands = new Pool(shape.hand(), FINISH.ivory, MOST_DIALS);
  private readonly frames = new Pool(shape.frame(), FINISH.lit, MOST_DIALS);
  // one to a hole at the most, the spring's among them
  private readonly tails = new Pool(shape.tail(), FINISH.clue, CLUE_MOST * MOST_HOLES, true);
  private readonly points = new Pool(shape.point(), FINISH.clue, MOST_HOLES, true);
  private readonly studs = new Pool(shape.stud(), FINISH.brass, MOST_CUPS);
  private readonly rings = new Pool(shape.ring(), FINISH.lit, MOST_HOLES);
  private readonly dialLights = new Pool(shape.dialLight(), FINISH.lit, MOST_DIALS);
  private readonly dialRings = new Pool(shape.dialRing(), FINISH.lit, MOST_DIALS);
  // there is one chain at the most, and one hint
  private readonly innerLinks = new Pool(shape.innerLink(), FINISH.copper, MOST_LINKS / 2);
  private readonly outerLinks = new Pool(shape.outerLink(), FINISH.copper, MOST_LINKS / 2);
  private readonly pins = new Pool(shape.pins(), FINISH.gold, MOST_LINKS / 2);
  private readonly straps = new Pool(shape.strap(), FINISH.leather, MOST_LINKS);
  private readonly stitches = new Pool(shape.stitch(), FINISH.thread, MOST_LINKS);
  private readonly linkLines = new Pool(shape.linkLine(), FINISH.faint, MOST_LINKS);
  private readonly dressing = new Dressing();
  /** What moves on every level. */
  private readonly always: readonly Pool[] = [
    ...this.brass,
    ...this.steel,
    ...this.rust,
    this.nuts,
    ...this.lines,
    ...this.gleams,
    ...this.gilt,
    this.giltLinks,
    ...this.meets,
    this.lowAxles,
    this.highAxles,
    this.setting,
    this.ruby,
    this.sapphire,
    this.topaz,
    this.hands,
    this.frames,
    this.tails,
    this.points,
    this.studs,
    this.rings,
    this.dialRings,
    this.dialLights,
    this.innerLinks,
    this.outerLinks,
    this.pins,
    this.straps,
    this.stitches,
    this.linkLines,
  ];
  /** What moves on the open one, in the order the renderer is given it: it is given it again with each level, for the toy or the rig. */
  pools: readonly Pool[] = [...this.always, ...this.dressing.pools];
  /** The box that the window over a rig or a toy fills, for the well under it to be lit. */
  get well() {
    return this.dressing.well;
  }

  // where the links being laid go: written before each loop, since nothing is made in a frame, a function included
  private readonly laying = {
    x: 0,
    y: 0,
    z: 0,
    scale: 1,
    top: 0,
    ex: 0,
    ey: 0,
    ez: 1,
    lines: false,
    belt: false,
    gold: 0,
    wide: 1,
  };
  private readonly link = (lx: number, ly: number, along: number, inner: boolean, over: number) => {
    const { x, y, z, scale, top, ex, ey, ez, lines, belt, gold, wide } = this.laying;
    // as `inFront` has it, for a loop that is to be seen over everything
    const k = (top - z) / (ez - z),
      px = x + lx * scale,
      py = y + ly * scale;
    const sx = px + (ex - px) * k,
      sy = py + (ey - py) * k,
      size = scale * (1 - k);
    if (gold)
      this.giltLinks.dab(sx, sy, top + (belt ? over * CROSSING * size : 0), along, size, size * wide, GILT, gold);
    else if (lines) this.linkLines.add(sx, sy, top, along, size);
    else if (belt) {
      const lifted = top + over * CROSSING * size;
      this.straps.add(sx, sy, lifted, along, size);
      this.stitches.add(sx, sy, lifted, along, size);
    } else if (inner) this.innerLinks.add(sx, sy, top, along, size);
    else {
      this.outerLinks.add(sx, sy, top, along, size);
      this.pins.add(sx, sy, top, along, size);
    }
  };

  private tray: TrayPlan | null = null;
  private trayOf: Level | null = null;
  private readonly fittings = furniture();

  dynamic(): GameGroup[] {
    return this.pools.map((p) => p.group());
  }

  /** What stands still, for this level, which is the `number`th of `of`. */
  still(level: Level, number: number, of: number): GameGroup[] {
    const holes = level.holes.map((_, i) => holeAt(level, i));
    const tray = this.plan(level),
      dressed = this.dressing.still(level, number, of);
    this.pools = [...this.always, ...this.dressing.pools];
    const beside = onEasel(level),
      plate = metal(PLATE, number * 37, beside ? [] : dressed.ports, holes, dressed.panes);
    const { bush, dark, face, bezel, marks, cup, bar } = this.fittings;
    const at = (mesh: Mesh, finish: Finish, points: readonly Point[], z: number) => {
      const pool = new Pool(mesh, finish, points.length);
      for (const [x, y] of points) pool.add(x, y, z);
      return pool;
    };
    // a level with a rig is read off that, and has no dial
    const dials = level.rig ? [] : level.dials.map((d) => holes[d.hole]);
    const pools = [
      ...this.fittings.always,
      ...(isPlain(level) ? this.fittings.plain : this.fittings.scrolled),
      this.fittings.benches[beside ? 2 : level.rig || level.toy ? 1 : 0],
      ...(beside ? [...this.fittings.easel, metal(EASEL, number * 37 + 19, dressed.ports)] : []),
      ...dressed.pools,
      plate,
      at(bush, FINISH.brass, holes, 0),
      at(dark, FINISH.dark, holes, 0),
      at(face, FINISH.enamel, dials, DIAL_Z),
      at(bezel, FINISH.brass, dials, DIAL_Z),
      at(marks, FINISH.gold, dials, DIAL_Z + 0.55),
      at(
        cup,
        FINISH.iron,
        tray.cups.map(({ x, y }): Point => [x, y]),
        BED_Z,
      ),
    ];
    if (tray.par) pools.push(at(bar, FINISH.gold, [[tray.par.x, tray.par.y]], BED_Z + 0.4));
    if (tray.lost) {
      // turned as a wheel of its size lies there, and flat on the felt, so that one behind a wheel is under it
      const { size, x, y, r } = tray.lost,
        engraved = new Pool(shape.emptyPlace(size, r), FINISH.steel, 1);
      engraved.add(x, y, BED_Z + 0.3, 0.35 * size);
      pools.push(engraved);
    }
    return pools.map((p) => p.group());
  }

  private plan(level: Level): TrayPlan {
    if (!this.tray || this.trayOf !== level) {
      this.tray = planTray(level);
      this.trayOf = level;
    }
    return this.tray;
  }

  /** Everything that moves, where it is this frame. */
  write(picture: Picture, eye: Eye) {
    for (const pool of this.pools) pool.count = 0;
    const { level, wheels, held, peek, hint } = picture;
    const isDial = (hole: number) => !level.rig && level.dials.some((d) => d.hole === hole);
    // a rig's last wheels are the level's own, and the first there are
    const { angle: last } = wheels[0],
      { angle: other } = wheels[Math.min(1, wheels.length - 1)];
    this.dressing.write(picture.works, picture.toy, picture.rig, picture.spring + picture.shake, last, other);

    // the spring's own wheel is between the tiers while it goes from the one to the other, and its axle comes up with it
    const [sx, sy] = holeAt(level, 0),
      { lift } = picture,
      at = TIER_Z[0] + (TIER_Z[1] - TIER_Z[0]) * lift,
      onSpring = at + THICK / 2;
    this.brass[0].add(sx, sy, at, picture.spring + picture.shake);
    if (lift) this.highAxles.add(sx, sy, at - TIER_Z[1] - 1, picture.spring);
    else this.lowAxles.add(sx, sy, -1, picture.spring);
    this.setting.add(sx, sy, onSpring, picture.spring);
    this.ruby.add(sx, sy, onSpring);
    if (level.rig) {
      for (let i = 0; i < level.dials.length; i++) {
        const { hole, tier } = level.dials[i],
          [x, y] = holeAt(level, hole),
          top = TIER_Z[tier] + THICK / 2;
        this.setting.add(x, y, top, i ? other : last);
        (i ? this.topaz : this.sapphire).add(x, y, top);
      }
    }

    for (let hole = 1; hole < level.holes.length; hole++) {
      const [x, y] = holeAt(level, hole);
      const upper = wheels.some((w) => w.hole === hole && w.tier === 1),
        lower = wheels.some((w) => w.hole === hole && w.tier === 0);
      if (upper || isDial(hole)) this.highAxles.add(x, y, 0);
      else if (lower) this.lowAxles.add(x, y, 0);
    }

    for (const w of wheels) {
      const [x, y] = holeAt(level, w.hole);
      const angle = w.angle + picture.shake / w.size;
      if (peek?.hole === w.hole && w.tier === 1 && peek.amount > 0) {
        // up off its axle and away up the plate, clear of the finger that holds it, with its line left behind
        const u = peek.amount * peek.amount * (3 - 2 * peek.amount);
        this.steel[shapeOf(w)].add(x, y + u * (w.size * UNIT + 14), TIER_Z[1] + u * 16, angle);
        this.lines[shapeOf(w)].add(x, y, TIER_Z[1], angle);
      } else if (w.rusted) {
        this.rust[w.size - 1].add(x, y, TIER_Z[w.tier], angle);
        this.nuts.add(x, y, TIER_Z[w.tier] + THICK / 2 + 0.6, angle);
      } else (w.tier ? this.steel : this.brass)[shapeOf(w)].add(x, y, TIER_Z[w.tier] + FACED_UP * w.up, angle);
    }

    const { chain, heldChain, hintChain, shake } = picture;
    // with its wheel lifted aside to be looked under, a chain is a line as the wheel is
    const aside =
      !!chain && !!peek && peek.amount > 0 && chain.tier === 1 && [chain.from, chain.to].includes(peek.hole);
    if (chain) this.chain(level, chain, eye, shake, aside);
    if (hintChain) this.chain(level, hintChain, eye, 0, true, TOP_Z);
    if (heldChain?.on) this.chain(level, heldChain.on, eye, shake, false, HELD_Z);
    else if (heldChain) this.slack(level.crossed, heldChain.x, heldChain.y, HELD_Z, SLACK_HELD);

    if (!level.rig)
      for (const d of picture.dials) {
        const [x, y] = holeAt(level, d.hole);
        this.frames.add(x, y, DIAL_Z + 0.95, d.frame);
        this.hands.add(x, y, DIAL_Z + 1.9, d.hand);
      }

    const { clues } = picture;
    const dyeOf = (dial: number) => (level.rig ? CLUE_STONES[dial] : CLUE_GOLD);
    for (let i = 0; i < level.dials.length; i++) {
      const { hole, tier, size } = level.dials[i];
      this.clue(level, eye, hole, tier, size, clues.goals[i], picture.dials[i].frame, clues.each[i], dyeOf(i));
    }
    for (let hole = 1; hole < level.holes.length; hole++) {
      const bright = clues.joined[hole],
        speed = clues.asked[hole];
      if (!bright) continue;
      // one to an axle, round the largest wheel on it, or that would hide it
      let on: DrawnWheel | null = null;
      for (const w of wheels) if (w.hole === hole && (!on || w.size > on.size)) on = w;
      if (!on) continue;
      const dye = dyeOf(clues.by[hole]),
        beat = clues.beats[hole],
        // the second of two that take turns goes half a beat after the first, as its dial's arrow does
        after = beat && level.steps === 2 && clues.by[hole] ? (Math.PI * beat.d) / beat.n : 0,
        at = (beat ? jumped(picture.spring + after, beat) : picture.spring) * speed;
      this.clue(level, eye, hole, on.tier, on.size, speed, at, bright, dye);
    }
    this.clue(level, eye, 0, lift < 0.5 ? 0 : 1, 1, 1, picture.spring, clues.spring, CLUE_RED);

    const tray = this.plan(level);
    for (const { size, x, y, r } of tray.cells)
      if (picture.left[size - 1] > 0) this.lie(this.brass[size - 1], size, x, y, r, picture.armed === size, eye);
    if (tray.step && picture.stepLeft > 0) {
      const { x, y, r } = tray.step;
      this.lie(this.steel[STEPPER], 2, x, y, r, picture.armed === 'step', eye);
    }
    if (tray.chain && picture.chainLeft) {
      const { x, y, scale } = tray.chain;
      const up = picture.armed === 'chain';
      this.slack(
        level.crossed,
        x,
        y,
        BED_Z + THICK * scale * 0.5 + (up ? ARMED_NEAR : 0),
        scale * (up ? ARMED_SCALE : 1),
      );
    }
    if (tray.par) for (let i = 0; i < Math.min(picture.used, tray.cups.length); i++) this.stud(tray.cups[i]);
    else {
      const seen = [0, 0, 0, 0];
      let steps = 0;
      for (const cup of tray.cups) {
        const { size } = cup;
        if (size === 'chain' ? picture.chainLeft : size === 'step' && steps++ < picture.stepLeft) this.stud(cup);
        if (typeof size === 'number' && seen[size - 1]++ < picture.left[size - 1]) this.stud(cup);
      }
    }

    for (const piece of picture.gold) this.gild(picture, piece, eye, aside);
    if (picture.solvedFor >= 0) this.arrive(picture);
    for (const link of picture.links) {
      const { hole, tier, size } = link;
      const [x, y] = holeAt(level, hole);
      const turned = wheels.find((w) => w.hole === hole && w.tier === tier)?.angle ?? picture.spring;
      // a little outside the teeth, so that it is seen against the plate and not lost on the metal
      const out = 1 + MEETS_OUT / (size * UNIT);
      this.meets[shapeOf(link)].add(x, y, TIER_Z[tier] + THICK / 2 + 0.2, turned + picture.shake / size, out);
    }

    for (const hole of picture.rings) {
      const [x, y] = holeAt(level, hole);
      // round the dial where there is one, since that is what is seen of the hole, and else round what stands in it
      const dial = isDial(hole);
      let top = dial ? DIAL_Z : 0;
      if (!dial) for (const w of wheels) if (w.hole === hole) top = Math.max(top, TIER_Z[w.tier] + THICK / 2);
      const p = inFront(eye, x, y, top, TOP_Z);
      (dial ? this.dialRings : this.rings).add(p.x, p.y, TOP_Z, 0, p.k);
    }
    if (hint) {
      const [x, y] = holeAt(level, hint.hole);
      const p = inFront(eye, x, y, TIER_Z[hint.tier], TOP_Z);
      this.lines[shapeOf(hint)].add(p.x, p.y, TOP_Z, picture.hintAngle, p.k);
    }
    if (held) (held.tier ? this.steel : this.brass)[shapeOf(held)].add(held.x, held.y, HELD_Z);
  }

  /** A wheel lying in its place in the tray, or standing up out of it where it has been tapped. */
  private lie(pool: Pool, size: Size, x: number, y: number, r: number, up: boolean, eye: Eye) {
    const scale = (r / (size * UNIT)) * (up ? ARMED_SCALE : 1);
    const z = BED_Z + THICK * scale * 0.5;
    // toward the eye and not straight up, so that it stays where the finger tapped it
    const near = up ? ARMED_NEAR / Math.hypot(eye.position[0] - x, eye.position[1] - y, eye.position[2] - z) : 0;
    pool.add(
      x + (eye.position[0] - x) * near,
      y + (eye.position[1] - y) * near,
      z + (eye.position[2] - z) * near,
      0.35 * size,
      scale,
    );
  }

  /** The arrow round a wheel that should go at `speed` for the spring's one: `at` is how far round it has gone. */
  private clue(
    level: Level,
    eye: Eye,
    hole: number,
    tier: Tier,
    size: Size,
    speed: number,
    at: number,
    bright: number,
    dye: Colour,
  ) {
    if (bright <= 0) return;
    const [x, y] = holeAt(level, hole),
      up = Math.max(0, (bright - FAINT) / (1 - FAINT)),
      z = CLUE_LOW + (TOP_Z - CLUE_LOW) * up,
      p = inFront(eye, x, y, TIER_Z[tier], z),
      r = (size * UNIT + CLUE_OUT) * p.k,
      // the spring goes clockwise, and so does what should go the same way as it
      way = speed < 0 ? 1 : -1,
      long = tailOf(speed),
      bits = Math.ceil(long * CLUE_BITS),
      each = long / bits,
      thick = thickOf(bright) * p.k;
    for (let i = 0; i < bits; i++) {
      const u = (i + 0.5) / bits,
        a = at - way * (i + 0.5) * each,
        wide = CLUE_WIDE * (1 - (1 - CLUE_ENDS) * u) * thick;
      this.tails.dab(
        p.x + r * Math.cos(a),
        p.y + r * Math.sin(a),
        z,
        a + Math.PI / 2,
        each * r * 1.15,
        wide,
        dye,
        lightOf(bright, u),
      );
    }
    this.points.tint(
      p.x + r * Math.cos(at),
      p.y + r * Math.sin(at),
      z + 0.05,
      at + (way * Math.PI) / 2,
      thick,
      dye,
      lightOf(bright, 0),
    );
  }

  /** The light on a piece that is known to be right: round a wheel's teeth, or along both edges of a chain. */
  private gild({ level, wheels, chain, gilding, shake, peek }: Picture, piece: Piece, eye: Eye, aside: boolean) {
    const bright = gilding.of(piece);
    if (!bright) return;
    // it is a thing and is not seen through: coming, it has the light it will keep, and grows out of what it is round
    const light = Math.max(bright, STEADY) * GILT_LIGHT,
      out = Math.min(1, bright / STEADY);
    if (isChain(piece)) {
      if (!chain || aside) return;
      this.laying.wide = out;
      this.chain(level, chain, eye, shake, false, TIER_Z[chain.tier], light);
      return;
    }
    const { hole, tier, size } = piece;
    // one lifted aside to be looked under is not where its light would be
    if (tier === 1 && peek?.hole === hole && peek.amount > 0) return;
    let turned = 0;
    for (const w of wheels) if (w.hole === hole && w.tier === tier) turned = w.angle;
    const [x, y] = holeAt(level, hole),
      z = TIER_Z[tier] + THICK / 2 - GILT_FROM * (1 - out),
      scale = 1 + (GILT_OUT - 2 * GILT_FROM * (1 - out)) / (size * UNIT);
    this.gilt[shapeOf(piece)].tint(x, y, z, turned + shake / size, scale, GILT, light);
  }

  /** The light through a train that has come right: on each wheel as it goes by, and round a dial once it is there. */
  private arrive({ level, wheels, spring, solvedFor, arrivals }: Picture) {
    const on = (hole: number, tier: Tier, shape: number, angle: number) => {
      if (!passing(solvedFor, arrivals[hole])) return;
      const [x, y] = holeAt(level, hole);
      this.gleams[shape].add(x, y, TIER_Z[tier] + THICK / 2 + 0.2, angle);
    };
    on(0, 0, 0, spring);
    for (const w of wheels) on(w.hole, w.tier, shapeOf(w), w.angle);
    if (level.rig) return;
    for (const { hole } of level.dials) {
      const wide = settling(solvedFor, arrivals[hole]);
      if (!wide) continue;
      const [x, y] = holeAt(level, hole);
      this.dialLights.add(x, y, DIAL_Z, 0, wide);
    }
  }

  /** A chain round its two wheels, at its own height or seen over everything, as itself or as a line. */
  private chain(
    level: Level,
    chain: DrawnChain,
    eye: Eye,
    shake: number,
    lines = false,
    top: number = TIER_Z[chain.tier],
    gold = 0,
  ) {
    const { laying } = this;
    laying.x = laying.y = 0;
    laying.z = TIER_Z[chain.tier];
    laying.top = top;
    laying.scale = 1;
    laying.lines = lines;
    laying.gold = gold;
    laying.belt = level.crossed;
    [laying.ex, laying.ey, laying.ez] = eye.position;
    layLinks(
      {
        a: holeAt(level, chain.from),
        sizeA: chain.sizeFrom,
        b: holeAt(level, chain.to),
        sizeB: chain.sizeTo,
        angle: chain.angle + shake / chain.sizeFrom,
        crossed: level.crossed,
      },
      this.link,
    );
  }

  /** The chain, or the belt, when it is round nothing. */
  private slack(belt: boolean, x: number, y: number, z: number, scale: number) {
    const { laying } = this;
    laying.x = x;
    laying.y = y;
    laying.z = laying.top = z;
    laying.scale = scale;
    laying.lines = false;
    laying.gold = 0;
    laying.belt = belt;
    layLinks(belt ? SLACK_BELT : SLACK, this.link);
  }

  private stud({ x, y }: { x: number; y: number }) {
    this.studs.add(x, y, BED_Z);
  }
}

/** A sheet of metal with so much cut out of it. Each is its own piece: what it is worn with is read from another part of the same tile. */
function metal(
  { x: x0, y: y0, w, h }: typeof PLATE | typeof EASEL,
  from: number,
  ports: readonly (readonly (readonly [number, number])[])[],
  holes: readonly Point[] = [],
  panes: readonly Vec3[] = [],
): Pool {
  const off = ([x, y]: readonly [number, number]): [number, number] => [x - x0, y - y0];
  const mesh = shape.plate(
    w,
    h,
    holes.map(off),
    panes.map(([x, y, r]): Vec3 => [x - x0, y - y0, r]),
    ports.map((port) => port.map(off)),
  );
  const pool = new Pool(shape.moved(mesh, from, from), FINISH.plate, 1);
  pool.add(x0 - from, y0 - from, -3);
  return pool;
}

/** The fittings that are the same for every level: those that never move, and the shapes a level stands about. */
function furniture() {
  const always: Pool[] = [],
    easel: Pool[] = [],
    scrolled: Pool[] = [],
    plain: Pool[] = [];
  const put = (
    mesh: Mesh,
    finish: Finish,
    places: readonly (readonly [number, number, number, number?])[],
    to = always,
  ) => {
    const pool = new Pool(mesh, finish, places.length);
    for (const [x, y, z, angle] of places) pool.add(x, y, z, angle);
    to.push(pool);
  };
  const lines = shape.inlay(PLATE.w, PLATE.h),
    [screw, slot, scrolls] = [shape.screw(), shape.slot(), shape.scrolls()];
  for (const [{ x: x0, y: y0, w, h }, to] of [
    [PLATE, always],
    [EASEL, easel],
  ] as const) {
    put(lines, FINISH.gold, [[x0, y0, 0]], to);
    const corners = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([i, j]): Point => [x0 + i * (w / 2 - 9), y0 + j * (h / 2 - 9)]);
    // each screw stopped at an angle of its own, as screws are
    const each = (z: number, angle: (k: number) => number) => corners.map(([x, y], k) => [x, y, z, angle(k)] as const);
    put(
      screw,
      FINISH.brass,
      each(0.8, (k) => 0.5 + k * 1.1),
      to,
    );
    put(
      slot,
      FINISH.dark,
      each(1.5, (k) => 0.5 + k * 1.1),
      to,
    );
    // all four, or the two at the head of a plate that has something let into it right across its foot
    for (const [n, into] of to === always ? [[4, scrolled] as const, [2, plain] as const] : [[4, to] as const])
      put(scrolls, FINISH.gold, each(0, (k) => (k * Math.PI) / 2).slice(0, n), into);
  }
  put(shape.trayFrame(TRAY.w, TRAY.h), FINISH.plate, [[TRAY.x, TRAY.y, -3]]);
  put(shape.trayBed(TRAY.w, TRAY.h), FINISH.felt, [[TRAY.x, TRAY.y, -5]]);
  put(shape.trayLine(TRAY.w, TRAY.h), FINISH.gold, [[TRAY.x, TRAY.y, 0]]);
  // the second is for a level whose machine goes down past the top of it: the room for that is nowhere to be seen, and it
  // goes as far up as the plate does, since a well goes up under that as it goes down; and the third is for one on an easel
  const under = ({ x: x0, y: y0, w, h }: typeof PLATE | typeof EASEL) =>
      roundRect(w - 8, h - 3, 6).map(([x, y]): [number, number] => [x + x0, y + y0 + 2.5]),
    benches = [shape.bench(), shape.bench(under(PLATE)), shape.bench(under(EASEL))].map((mesh) => {
      const pool = new Pool(mesh, FINISH.bench, 1);
      pool.add(0, 0, -11);
      return pool;
    });
  return {
    benches,
    easel,
    always,
    scrolled,
    plain,
    bush: shape.bush(),
    dark: shape.dark(),
    face: shape.dialFace(),
    bezel: shape.bezel(),
    marks: shape.dialMarks(),
    cup: shape.cup(),
    bar: shape.parBar(),
  };
}
