/**
 * The machines that rake: a round bed of sand that the spring turns, and a long one that it takes along, with a rake that
 * the last wheel swings over it. They are the slate and the cloth by another name, and all but what is drawn on and what
 * draws is theirs. What each is to rake is pressed in the sand already, hardly to be seen; and stones stand where that
 * leaves room for them, so that the right rake goes round every one and a wrong one is lifted over them. A garden that is
 * guided by something else has nothing pressed in it.
 *
 * What a rake leaves is flat, and wide, with its furrows worked in it as the scratches are in metal: a thousand of them
 * are two thousand triangles, and each new one lies over all that are older. A levelling board lies on a round bed until
 * the plate is right, in as many boards as it takes to go over the stones, each on two pins; a long one is levelled in the
 * case it goes into.
 *
 * It is all in the rig's own measure, from the middle of the bed, whose sand is at `FACE`.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import {
  ball,
  blocked,
  dabbed,
  darker,
  DYE,
  dyed,
  GRAIN,
  hewn,
  limb,
  MATT,
  mixed,
  POURED,
  shifted,
  sized,
  tipped,
  VARNISH,
  type Dye,
} from '../carve';
import { each, PAINT } from '../craft';
import { Drawing, DULL, type Swung } from '../drawing';
import { LEVELLED, raked, TINES, type Finish } from '../finishes';
import {
  bedTurns,
  holdOf,
  MIDDLE_R,
  SLATE,
  type Crank,
  type CrankedPlan,
  type Garden,
  type Level,
  type Pen,
  type Point,
  type RollPlan,
  type SlatePlan,
  type Stone,
} from '../level';
import type { Colour } from '../pool';
import type { Make, Put, Write } from './boards';
import { lit, mark, painted, spun } from './chalk';
import { between, cased, cranked, FACE, holder, hoop, mod, openOf, show } from './cranked';

const TAU = Math.PI * 2;

/** The sand, and what is pressed in it for the rake to go over. */
const SAND: Dye = [0.66, 0.55, 0.385],
  PRESSED: Dye = darker(SAND, 0.74);
/** How deep what is raked is, and then one that has been left, which fills in a step at a time; and what each is, darker for the shade in its furrows. */
const FILLS = [1, 0.62, 0.3] as const,
  TURNED = FILLS.map((deep) => mixed(SAND, darker(SAND, 0.83), deep));
/** How wide that is, and how high it lies. */
const LINE = 0.55,
  PRESSED_ON = 0.02;
/** How high the rings round the stones lie, and what is raked on them; and how much higher the newest of that is than the oldest. */
const RINGED = 0.035,
  RAKED_ON = 0.05,
  NEWEST = 0.42;
/** How high a rake's bar is, how high the arm that swings it goes round, and how far one is lifted to go over a stone. */
const BAR = FACE + 0.8,
  SWEEP = FACE + 4.2,
  LIFT = 2.6;
/** How much higher all that is over that is than where there is only chalk, and how high a stone may be to go under it. */
const RAISED = 1.8,
  TALL = 2.6;

// ---- what stands in the sand ----

const GREY: Dye = [0.2, 0.195, 0.19],
  BROWN: Dye = [0.235, 0.175, 0.125],
  PALE: Dye = [0.42, 0.4, 0.37],
  LICHEN: Dye = [0.075, 0.13, 0.03],
  FRESH: Dye = [0.15, 0.21, 0.05];

/** One stone, its foot in the sand, and paler where the light gets to it. */
function boulder(x: number, y: number, r: Vec3, turn: number, seed: number, dye: Dye, around: number): Mesh {
  const mesh = tipped(dyed(hewn(ball(...r, around), seed, 0.88, 0.16), dye), 2, turn);
  dabbed(mesh, [-r[0] * 0.3, r[1] * 0.3, r[2]], r[0] * 1.2, PALE, 0.55);
  dabbed(mesh, [0, 0, 0], r[0] * 0.8, darker(dye, 0.5), 0.5);
  return shifted(mesh, x, y, FACE - 0.15);
}
/** A cushion of moss: so many small round heads of it. */
const moss = (x: number, y: number, r: number, seed: number): Mesh =>
  each(11, (i) => {
    const a = i * 2.4 + seed,
      d = r * 0.8 * Math.sqrt(i / 11),
      s = r * (0.34 + 0.12 * ((i * 0.618) % 1));
    return shifted(
      dyed(ball(s, s, s * 0.8, 9), mixed(LICHEN, FRESH, (i * 0.37) % 1)),
      x + d * Math.cos(a),
      y + d * Math.sin(a),
      FACE - 0.05,
    );
  });
/** What stands at each place there is a stone: a large one and a small one with moss at the foot of them, all within its reach. No two running are alike. */
function stones(all: readonly Stone[]): readonly [Mesh, Mesh] {
  const rocks: Mesh[] = [],
    green: Mesh[] = [];
  all.forEach(({ x, y, r }, i) => {
    const a = 2.4 * i + 0.6,
      at = (out: number, by: number): Point => [x + out * r * Math.cos(a + by), y + out * r * Math.sin(a + by)],
      tall = [0.85, 0.55, 0.95][i % 3],
      dye = i % 2 ? BROWN : GREY;
    rocks.push(
      boulder(...at(0.12, 0), [r * 0.8, r * 0.66, Math.min(TALL, r * tall)], a, 3 * i + 1, dye, 11),
      boulder(...at(0.68, 2.3), [r * 0.34, r * 0.28, r * 0.42], a + 1, 3 * i + 2, dye, 8),
    );
    green.push(moss(...at(0.64, 4), r * 0.4, i), moss(...at(0.78, 5), r * 0.24, i + 1));
  });
  return [mergeMeshes(rocks), mergeMeshes(green)];
}

const HEWN: Dye = [0.31, 0.3, 0.28];
/** A stone lantern: a foot, a post, a box with four windows in it, a wide roof, and a bud on the top of that. */
function lantern(): Mesh {
  const six = (dye: Dye, ...p: number[]) => tipped(spun(dye, false, 6, ...p), 2, 0.3),
    f = FACE;
  return mergeMeshes([
    six(HEWN, 2.6, f - 0.2, 2.6, f + 0.4, 2.2, f + 0.7, 1.1, f + 0.9),
    spun(darker(HEWN, 0.88), false, 14, 0.95, f + 0.6, 0.75, f + 1.5, 0.95, f + 2.3),
    six(HEWN, 1, f + 2.1, 1.95, f + 2.4, 1.95, f + 2.8, 1.3, f + 2.9),
    each(4, (i) => {
      const a = ((i + 0.5) / 4) * TAU;
      return shifted(dyed(blocked(0.55, 0.55, 0, 1.6, 0.12), HEWN), 1.32 * Math.cos(a), 1.32 * Math.sin(a), f + 2.8);
    }),
    six(HEWN, 2.9, f + 4.1, 3, f + 4.4, 2.1, f + 4.9, 0.9, f + 5.5, 0.5, f + 5.7),
    spun(HEWN, false, 14, 0.5, f + 5.6, 0.62, f + 6, 0.4, f + 6.4, 0, f + 6.7),
  ]);
}
/** What is lit in it. */
const flame = (): Mesh => dyed(blocked(1.75, 1.75, FACE + 2.85, 1.35, 0.15), [1, 1, 1], { glow: 1 });
/** The furrows round it as its light falls on them. */
const LAMPLIT: Dye = [1.5, 0.98, 0.45];
const DIM: Colour = [0.3, 0.17, 0.07],
  WARM: Colour = [1, 0.55, 0.16];
const SHADE: Dye = [0.022, 0.06, 0.03],
  NEEDLES: Dye = [0.1, 0.19, 0.075];
/** A small pine that has been kept small: a bent trunk, and its needles in flat clouds. */
function pine(): readonly Mesh[] {
  const f = FACE;
  const trunk = dyed(
    limb(
      [
        [0.2, -0.7, f - 0.2],
        [0.3, -0.4, f + 0.6],
        [-0.4, 0, f + 1.2],
        [0, 0.3, f + 1.9],
        [0.4, 0.4, f + 2.3],
      ],
      [0.75, 0.55, 0.45, 0.36, 0.2],
      9,
    ),
    [0.2, 0.11, 0.06],
  );
  const cloud = (x: number, y: number, z: number, r: number, seed: number) =>
    each(12, (i) => {
      const a = i * 2.4 + seed,
        d = r * 0.78 * Math.sqrt(i / 12),
        s = r * (0.4 - 0.1 * (i / 12));
      return shifted(
        // what is on the top of it has the light
        dyed(ball(s, s, s * 0.6, 9), mixed(SHADE, NEEDLES, (z - 1.2) / 1.6 + 0.4 * ((i * 0.37) % 1))),
        x + d * Math.cos(a),
        y + d * Math.sin(a),
        f + z,
      );
    });
  return [
    trunk,
    mergeMeshes([
      cloud(-1.75, -0.45, 1.2, 1, 1),
      cloud(1.75, 0.1, 1.45, 1.05, 2),
      cloud(-1, 1.55, 1.6, 0.95, 4),
      cloud(1, 1.75, 1.8, 0.85, 5),
      cloud(0, 0.45, 2.6, 1.1, 3),
    ]),
  ];
}

/** Places round something that is raked in a ring, so many units round it, and how many marks that takes. */
interface Ring extends Stone {
  readonly wide: number;
  /** How much of the light it has of what it is round, from 0 to 1. */
  readonly lit: number;
}
const DABS = 32;
/** The sand is raked in a ring round every stone, and round what is in the middle: by hand, before anyone came. */
const ringsOf = ({ stones, middle, reach }: Garden): Ring[] => [
  ...stones.map(({ x, y, r }) => ({ x, y, r: r + 0.6, wide: 2.3, lit: 0 })),
  // the light of a lantern has gone from the edge of them
  ...(middle === 'lantern' ? [{ x: 0, y: 0, r: reach + 0.75, wide: 1.6, lit: 0.3 }] : []),
  ...(middle === 'none' ? [] : [{ x: 0, y: 0, r: reach + 0.1, wide: 1.6, lit: middle === 'lantern' ? 0.8 : 0 }]),
];

// ---- the rake ----

const OAK: Dye = [0.5, 0.29, 0.12],
  WALNUT: Dye = [0.27, 0.115, 0.045];
/** The arm that swings a crank's rakes round, with a pin at the end of it for each, and a weight across from one that is alone. */
function sweep({ pens }: Crank, lacquer: Dye): Mesh {
  const ends = pens.map(({ swing, across }) => (across ? -swing : swing)),
    alone = pens.length === 1 ? -0.62 * ends[0] : 0,
    [a, b] = [Math.min(alone, ...ends), Math.max(alone, ...ends)];
  return mergeMeshes([
    dyed(shifted(blocked(b - a, 1.5, 0, 0.9, 0.3), (a + b) / 2, 0, SWEEP - 0.45), lacquer),
    spun(DYE.brass, true, 24, 1.8, SWEEP - 0.8, 1.8, SWEEP + 0.6, 1.4, SWEEP + 1, 0, SWEEP + 1),
    ...(alone ? [shifted(dyed(ball(1.6, 1.6, 1.25, 16), lacquer), alone, 0, SWEEP)] : []),
    ...ends.map((x) =>
      shifted(spun(DYE.brass, true, 16, 1.2, SWEEP - 0.8, 1.2, SWEEP + 0.7, 0.8, SWEEP + 1, 0, SWEEP + 1), x, 0),
    ),
  ]);
}
/** A rake, hung by the pin it swings round on, that goes along x: its bar is behind that, and drawn after it. */
function rake({ wide }: Pen): Mesh {
  const back = -0.7;
  return mergeMeshes([
    dyed(shifted(blocked(1.35, wide + 0.6, 0, 0.8, 0.25), back, 0, BAR), WALNUT),
    each(TINES, (i) =>
      shifted(
        spun(darker(WALNUT, 0.7), false, 8, 0.12, FACE - 0.1, 0.36, FACE + 0.6, 0.36, BAR + 0.2),
        back,
        ((i + 0.5) / TINES - 0.5) * wide,
      ),
    ),
    ...[-1, 1].map((side) =>
      dyed(
        limb(
          [
            [back, side * wide * 0.32, BAR + 0.6],
            [0, 0, SWEEP - 1.2],
          ],
          0.3,
          8,
        ),
        WALNUT,
      ),
    ),
    // the pin is long enough to go up through the arm as far as a rake is lifted, and no longer
    spun(DYE.brass, true, 12, 0.55, SWEEP - 1.7, 0.55, SWEEP - 0.5, 0, SWEEP - 0.5),
  ]);
}

/** All that is raked: the rakes themselves, where each is and how high, and every mark that they have left. */
function raker(plan: CrankedPlan, at: Point, drawn: readonly Swung[], put: Put, pool: Make) {
  const k = plan.scale,
    [x0, y0] = at,
    most = drawn.reduce((n, crank) => n + crank.marks.most, 0),
    left = FILLS.map((deep, i) => pool(mark(), raked(deep), i ? Math.ceil(most / 2) : most, true)),
    sweeps = cranked(plan, at, put, pool, sweep, RAISED),
    rakes = drawn.map((crank) => crank.plan.pens.map((pen) => pool(rake(pen), VARNISH, 1)));
  return (now: Drawing, turned: readonly number[], angle: number, along: number, light: number) => {
    const c = Math.cos(angle) * k,
      s = Math.sin(angle) * k,
      bright = 1 + 0.3 * (lit(light, now.finished) - 1);
    for (let n = 0; n < now.cranks.length; n++) {
      const crank = now.cranks[n],
        { marks } = crank,
        { pens } = crank.plan;
      for (let j = 0; j < marks.most; j++) {
        // from the oldest of them, so that each lies over what was there
        const i = (marks.oldest + j) % marks.most,
          b = now.bright(crank, i);
        if (b <= 0) continue;
        const u = marks.x[i] + along,
          deep = b === 1 ? 0 : b > DULL / 2 ? 1 : 2;
        left[deep].dab(
          x0 + u * c - marks.y[i] * s,
          y0 + u * s + marks.y[i] * c,
          (FACE + RAKED_ON + n * 0.02 + (NEWEST * j) / marks.most) * k,
          angle + marks.along[i],
          (marks.long[i] + 0.45) * k,
          pens[marks.pen[i]].wide * k,
          TURNED[deep],
          bright,
        );
      }
      show(sweeps[n], crank.angle, turned[n + 1], k);
      for (let i = 0; i < pens.length; i++) {
        const a = crank.angle + (pens[i].across ? Math.PI : 0),
          [ax, ay] = crank.axle;
        rakes[n][i].add(
          x0 + (ax + pens[i].swing * Math.cos(a)) * k,
          y0 + (ay + pens[i].swing * Math.sin(a)) * k,
          LIFT * eased(crank.up(pens[i], now.at)) * k,
          crank.ways[i],
          k,
        );
      }
    }
  };
}
/** So many times as large, where it stands on the sand. */
const about = (mesh: Mesh, by: number) => shifted(sized(shifted(mesh, 0, 0, -FACE), by), 0, 0, FACE);
const eased = (v: number) => v * v * (3 - 2 * v);

export function drawSand(at: Point, level: Level, plan: CrankedPlan, put: Put, pool: Make): Write {
  const { cranks } = new Drawing(plan, level);
  return plan.kind === 'slate' ? drawBed(at, plan, cranks, put, pool) : drawLong(at, plan, cranks, put, pool);
}

// ---- the round bed ----

/** The sand in it, levelled, a little darker here and there where it is damp. */
function bed(): Mesh {
  const face = spun(
    SAND,
    false,
    72,
    SLATE.r,
    FACE - 2,
    ...[SLATE.r, 22, 18, 14, 10, 6, 3, 0].flatMap((r) => [r, FACE]),
  );
  for (const [x, y, r] of [
    [9, 7, 12],
    [-11, 3, 11],
    [2, -13, 12],
    [-6, 16, 8],
    [17, -7, 9],
  ] as const)
    dabbed(face, [x, y, FACE], r, darker(SAND, 0.88), 0.5);
  return face;
}

/** The levelling board: from near the middle to the hoop along x, in so many boards; and the pin past the hoop that it swings on. */
const BOARD = { from: 4.6, to: 24.6, pin: 30.5, boards: 6 } as const;
const PLANK = (BOARD.to - BOARD.from) / BOARD.boards;
/** One of them, its foot on the sand, with the two slots it goes up and down on the pins by. */
const plank = (): Mesh => dyed(shifted(blocked(PLANK - 0.18, 0.75, 0, 2.7, 0.22), 0, 0, FACE + 0.05), OAK);
/** The bar they hang from, which a plank goes up behind. */
const bar = (): Mesh => {
  const long = BOARD.pin - BOARD.from + 1;
  return mergeMeshes([
    dyed(shifted(blocked(long, 0.7, 0, 0.9, 0.25), BOARD.from + long / 2 - 0.5, -0.75, FACE + 2.3), DYE.iron),
    each(BOARD.boards * 2, (i) =>
      shifted(
        spun(DYE.brass, true, 10, 0.34, 0, 0.34, 0.3, 0, 0.42),
        BOARD.from + ((i + 0.5) / 2) * PLANK,
        -0.75,
        FACE + 3.15,
      ),
    ),
  ]);
};
/** How far round it swings to be off the sand and out of sight under the plate, and how far up on its way. */
const AWAY = 1.9,
  UP = 2.6;
/** How high a stone lifts a board that is so far from the middle of it: over the whole of it by the time it is there. */
const over = (far: number, r: number) => (far >= r ? 0 : 1.15 * r * Math.sqrt(1 - (far / r) ** 2) * 0.95);

function drawBed(at: Point, plan: SlatePlan, drawn: readonly Swung[], put: Put, pool: Make): Write {
  const k = plan.scale,
    [x0, y0] = at,
    garden = plan.garden!,
    toward = (plan.sponge * Math.PI) / 180,
    way = Math.sign(bedTurns(plan)),
    [rocks, green] = stones(garden.stones),
    /** What is in the middle is made to the measure of `MIDDLE_R`, and may be larger where there is the room. */
    scaled = (mesh: Mesh) => about(mesh, garden.reach / MIDDLE_R),
    tree = garden.middle === 'tree' ? pine().map(scaled) : [],
    turn = [
      pool(bed(), LEVELLED, 1),
      pool(hoop(false), VARNISH, 1),
      pool(mergeMeshes([rocks, ...(garden.middle === 'lantern' ? [scaled(lantern())] : [])]), POURED, 1),
      pool(mergeMeshes([green, ...tree]), MATT, 1),
    ],
    flames = garden.middle === 'lantern' ? pool(flame(), PAINT.lamp, 1, true) : null,
    /** What the furrows round that are, for as much of its light as they have. */
    round: [number, number, number] = [0, 0, 0],
    holders = pool(holder(plan.rim.teeth), VARNISH, 1),
    [[hx, hy]] = holdOf(plan),
    pressed = garden.guide === 'pressed' ? pool(mergeMeshes(drawn.map(pressedFor)), MATT, 1) : null,
    rings = ringsOf(garden),
    ringed = pool(mark(), raked(0.95), rings.length * DABS, true),
    planks = pool(plank(), GRAIN, BOARD.boards),
    bars = pool(bar(), VARNISH, 1),
    rake = raker(plan, at, drawn, put, pool);
  return ({ drawing, lamps }, turned) => {
    const now = drawing!,
      angle = -(now.at % TAU),
      c = Math.cos(angle) * k,
      s = Math.sin(angle) * k;
    for (const part of turn) part.add(x0, y0, 0, angle, k);
    flames?.tint(x0, y0, 0, angle, k, lamps > 0.02 ? WARM : DIM, 0.5 + 2.6 * lamps);
    holders.add(x0 + hx * k, y0 + hy * k, 0, between(plan, angle), k);
    pressed?.add(x0, y0, (FACE + PRESSED_ON) * k, angle, k);
    ringing(rings, (u, v, a, long, wide, lit) => {
      const x = x0 + u * c - v * s,
        y = y0 + u * s + v * c;
      for (let i = 0; i < 3; i++) round[i] = SAND[i] + (LAMPLIT[i] - SAND[i]) * lit * lamps;
      // the nearer it is to the light the higher, for two never to be at one height
      ringed.dab(x, y, (FACE + RINGED + 0.015 * lit) * k, angle + a, long * k, wide * k, round, 1);
    });
    rake(now, turned, angle, 0, lamps);
    if (now.lifted > 0.98) return;
    // it swings away from the rake, which is on the side of it that the bed goes to
    const a = toward - way * now.lifted * AWAY,
      out = BOARD.pin * k,
      bx = x0 + out * (Math.cos(toward) - Math.cos(a)),
      by = y0 + out * (Math.sin(toward) - Math.sin(a)),
      up = now.lifted * UP * k;
    bars.add(bx, by, up, a, k);
    for (let i = 0; i < BOARD.boards; i++) {
      const mid = BOARD.from + (i + 0.5) * PLANK;
      let high = 0;
      for (const { x, y, r } of garden.stones) {
        // where the stone is from the board, along it and across
        const p = (x * c - y * s) / k,
          q = (x * s + y * c) / k,
          along = p * Math.cos(toward) + q * Math.sin(toward) - mid,
          across = q * Math.cos(toward) - p * Math.sin(toward);
        high = Math.max(high, over(Math.hypot(Math.max(0, Math.abs(along) - PLANK / 2), across), r));
      }
      planks.add(bx + mid * Math.cos(a) * k, by + mid * Math.sin(a) * k, up + high * (1 - now.lifted) * k, a, k);
    }
  };
}
/** Every mark of all the rings: where it is, which way it lies, and how long and wide. */
function ringing(
  rings: readonly Ring[],
  dab: (x: number, y: number, a: number, long: number, wide: number, lit: number) => void,
) {
  for (const { x, y, r, wide, lit } of rings)
    for (let i = 0; i < DABS; i++) {
      const a = (i / DABS) * TAU;
      dab(x + r * Math.cos(a), y + r * Math.sin(a), a + Math.PI / 2, (TAU * (r + wide / 2)) / DABS, wide, lit);
    }
}
/** What one crank is to rake on a round bed, a line to each of its rakes. */
const pressedFor = (crank: Swung): Mesh => {
  const n = Math.ceil((TAU / crank.again) * 56);
  return mergeMeshes(
    crank.plan.pens.map((pen) =>
      painted(
        Array.from({ length: n + 1 }, (_, i): Vec2 => [...crank.painted(pen, (i / n) * TAU)]),
        LINE,
        PRESSED,
      ),
    ),
  );
};

// ---- the long bed ----

/** How long a piece of the sand is that goes by: it is out of sight in the case before the next is wanted. */
const PIECE = 4;

function drawLong(at: Point, plan: RollPlan, drawn: readonly Swung[], put: Put, pool: Make): Write {
  const k = plan.scale,
    [x0, y0] = at,
    garden = plan.garden!,
    foot = -plan.tall / 2,
    open = openOf(plan),
    // two loops of it at a time, for its stones are the same again after that
    [{ stones: again }] = drawn,
    far = open / 2 + PIECE / 2,
    frame = cased(at, plan, put, pool),
    lots = Math.ceil((2 * far) / again) + 1,
    sands = pool(
      dyed(shifted(blocked(PIECE + 0.02, -2 * foot - 1.3, 0, 0.6, 0.004), 0, 0.65, FACE - 0.6), SAND),
      LEVELLED,
      Math.ceil((2 * far) / PIECE) + 1,
    ),
    // each stone by itself, as one may be in its case and the next not
    standing = garden.stones.map((stone) =>
      stones([{ ...stone, x: 0, y: 0 }]).map((mesh, i) => pool(mesh, i ? MATT : POURED, lots)),
    ),
    rings = ringsOf(garden),
    ringed = pool(mark(), raked(0.8), rings.length * DABS * lots, true),
    lines = garden.guide === 'pressed' ? pressedAlong(drawn[0]) : [],
    pressed = lines.length ? pool(mark(), PRESSED_IN, lines.length * lots, true) : null,
    rake = raker(plan, at, drawn, put, pool);
  return ({ drawing, lamps }, turned) => {
    const now = drawing!,
      { gone } = now;
    frame(gone);
    const first = -far + mod(gone + far, PIECE);
    for (let i = 0; first + i * PIECE <= far; i++) sands.add(x0 + (first + i * PIECE) * k, y0, 0, 0, k);
    // the first as far to the left as is seen
    const begin = -far + mod(gone + far, again) - again;
    for (let i = 0; i <= lots; i++) {
      const from = begin + i * again;
      garden.stones.forEach(({ x, y }, j) => {
        const u = from + mod(x, again);
        if (Math.abs(u) > far) return;
        for (const part of standing[j]) part.add(x0 + u * k, y0 + y * k, 0, 0, k);
      });
      ringing(rings, (x, y, a, long, wide) => {
        const u = from + mod(x, again);
        if (Math.abs(u) < open / 2)
          ringed.dab(x0 + u * k, y0 + y * k, (FACE + RINGED) * k, a, long * k, wide * k, SAND, 1);
      });
      for (const { x, y, way, long } of lines) {
        const u = from + mod(x, again);
        if (Math.abs(u) < open / 2)
          pressed!.dab(x0 + u * k, y0 + y * k, (FACE + PRESSED_ON) * k, way, long * k, LINE * k, PRESSED, 1);
      }
    }
    rake(now, turned, 0, gone, lamps);
  };
}
/** What is pressed there is sand as all of it is, for the light to fall on the two alike. */
const PRESSED_IN: Finish = { ...LEVELLED, albedo: [1, 1, 1], solid: false };
/** What is pressed in a long bed, two loops of it, as so many short marks. */
const pressedAlong = (crank: Swung) =>
  crank.plan.pens.flatMap((pen) => {
    const n = 112;
    return Array.from({ length: n }, (_, i) => {
      const [ax, ay] = crank.painted(pen, (i / n) * crank.stones),
        [bx, by] = crank.painted(pen, ((i + 1) / n) * crank.stones);
      return {
        x: (ax + bx) / 2,
        y: (ay + by) / 2,
        way: Math.atan2(by - ay, bx - ax),
        long: Math.hypot(bx - ax, by - ay),
      };
    });
  });
