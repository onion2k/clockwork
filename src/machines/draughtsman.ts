/**
 * A draughtsman: a slate with two rods across it and a stick of chalk where they cross. Each rod is pushed by a lever, and
 * each lever by a cam under the plate, with a roller at the end of its short arm that rides on the cam's edge. The red one
 * goes from side to side, and is the spring's; the blue goes up and down, and is the last wheel's. What the two cams were
 * cut to draw is painted on the slate.
 *
 * From the floor up there are the red lever and then the blue, the two cams side by side, the slate, the felt, and the red
 * rod and then the blue over that, so that nothing of it goes through anything else. It is all in the rig's own measure,
 * from the middle of the slate.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, dabbed, darker, DYE, dyed, GRAIN, MATT, metalled, mixed, sheet, shifted, VARNISH } from '../carve';
import { CAM_TOP, camOf, Draughtsman, ROLLER, turnedBy, type Cam } from '../draughtsman';
import { BOARD, leverOf, type DraughtsmanPlan, type Lever, type Level, type Point } from '../level';
import { cut } from '../sheet';
import type { Make, Put, Write } from './boards';
import { CHALK, collar, DUST, LACQUER, lit, mark, painted, SLATY, spun, TINT, UNDER, WIDE } from './chalk';

/** How high each thing stands: the foot of each lever, the foot of the cams, the slate's face and what is on it, and the middle of each rod. */
const LEVERS = [0.3, 1.5] as const,
  CAMS = 2.7,
  FACE = 6.4,
  PAINTED = FACE + 0.07,
  CHALKED = FACE + 0.16,
  RODS = [8.15, 9.35] as const;
/** How thick a lever and a rod are. */
const THICK = 1,
  ROD = 0.55;
/** How far in from the slate's edge the rails are that the rods run on. */
const RAIL = 0.9;
/** How far up the chalk goes to be off the slate. */
const OFF = 1.5;

/** How wide the slate's frame is: next to nothing where a lever comes up past the edge, and elsewhere so wide that it goes on under the plate, over whatever is there. */
const LIP = 0.6,
  FRAME = 6;

/** The slate in its frame; and the rail along each of its sides. */
function slate({ across, up }: DraughtsmanPlan) {
  const { w, h } = BOARD,
    [x, y] = [w / 2, h / 2],
    face = sheet(
      18,
      17,
      (u, v) => [(u - 0.5) * w, (v - 0.5) * h, FACE],
      () => SLATY,
    );
  for (const [u, v, r] of [
    [11, 8, 13],
    [-13, 5, 12],
    [3, -13, 13],
    [-15, -12, 9],
    [16, -8, 9],
  ] as const)
    dabbed(face, [u, v, FACE], r, DUST, 0.5);
  const wide = (lever: number, from: number) => (lever === from ? LIP : FRAME),
    [left, right, foot, head] = [wide(up.from, -1), wide(up.from, 1), wide(across.from, -1), wide(across.from, 1)],
    /** A length of wood from one corner to the other. */
    wood = (a: number, b: number, c: number, d: number) =>
      dyed(
        shifted(blocked(c - a, d - b, FACE - 1.2, 1.45, 0.2), (a + c) / 2, (b + d) / 2),
        mixed(DYE.walnut, DYE.oak, 0.35),
      ),
    rail = (long: number, wide: number, at: Point) =>
      metalled(shifted(blocked(long, wide, FACE - 0.1, 0.5, 0.16), ...at), DYE.brass, 0.8);
  return {
    face: mergeMeshes([face, dyed(blocked(w, h, FACE - 1, 0.95, 0.05), darker(SLATY, 0.7))]),
    frame: mergeMeshes([
      wood(-x - left, y, x + right, y + head),
      wood(-x - left, -y - foot, x + right, -y),
      wood(-x - left, -y, -x, y),
      wood(x, -y, x + right, y),
    ]),
    rails: mergeMeshes(
      [1, -1].flatMap((side) => [
        rail(w - 2 * RAIL, 0.7, [0, side * (y - RAIL)]),
        rail(0.7, h - 2 * RAIL, [side * (x - RAIL), 0]),
      ]),
    ),
  };
}

/**
 * A lever from its pin, with its long arm along x: a bar that is waisted, a boss at the pin, a finger that goes up at one end
 * to push the rod, and at the other a roller on a post. Its own foot is at nought.
 */
function lever(of: Lever, i: 0 | 1): { bar: Mesh; metal: Mesh; roller: Mesh } {
  const bar = (long: number, a: number): Mesh => {
      const wide = [1.5, 0.95, 1.2] as const,
        side = [0, 0.5, 1].map((t, k): Vec2 => [long * t, wide[k]]),
        c = Math.cos(a),
        s = Math.sin(a);
      return cut(
        [...side.map(([x, y]): Vec2 => [x, -y]), ...side.reverse()].map(([x, y]): Vec2 => [
          x * c - y * s,
          x * s + y * c,
        ]),
        0,
        THICK,
        0.2,
      );
    },
    long = Math.abs(of.long),
    bent = (of.bent * Math.PI) / 180,
    at: Vec2 = [of.short * Math.cos(bent), of.short * Math.sin(bent)],
    foot = LEVERS[i],
    // the finger goes through the slot in its rod's shoe, and has a head on it over that
    top = RODS[i] + 0.7 - foot;
  return {
    bar: dyed(
      mergeMeshes([bar(long, 0), bar(of.short, bent), collar(DYE.iron, 0.8, 2, 0, THICK + 0.15, 28)]),
      mixed(LACQUER[i], DYE.iron, 0.25),
    ),
    metal: mergeMeshes([
      spun(DYE.brass, true, 20, 1.1, THICK, 1.1, THICK + 0.35, 0.8, THICK + 0.6, 0, THICK + 0.6),
      shifted(
        spun(DYE.steel, true, 16, 0.55, 0.4, 0.55, top, 0.95, top, 0.95, top + 0.3, 0.7, top + 0.5, 0, top + 0.5),
        long,
        0,
      ),
      shifted(
        spun(
          DYE.brass,
          true,
          16,
          0.7,
          0.4,
          0.7,
          CAM_TOP + 0.35 - foot,
          0.45,
          CAM_TOP + 0.55 - foot,
          0,
          CAM_TOP + 0.55 - foot,
        ),
        ...at,
      ),
    ]),
    roller: shifted(collar(DYE.steel, 0.65, ROLLER, CAMS - 0.15 - foot, CAM_TOP - CAMS + 0.35, 32, true), ...at),
  };
}

/** A cam: its edge of steel, for the roller to run on, and its face lacquered within that, with a boss where its axle is. */
function camshaft(cam: Cam, dye: (typeof LACQUER)[number]): { body: Mesh; metal: Mesh } {
  const outline = cam.outline.filter((_, i) => i % 2 === 0).map(([x, y]): Vec2 => [x, y]),
    within = (by: number) =>
      outline.map(([x, y]): Vec2 => {
        const k = 1 - by / Math.hypot(x, y);
        return [x * k, y * k];
      }),
    tall = CAM_TOP - CAMS;
  return {
    body: mergeMeshes([
      dyed(cut(within(1.1), CAM_TOP - 0.3, 0.42, 0.15), dye, { glow: 0.25 }),
      dyed(cut(within(cam.least * 0.42), CAM_TOP, 0.16, 0.05), darker(dye, 0.4)),
    ]),
    metal: mergeMeshes([
      metalled(cut(outline, CAMS, tall, 0.22), DYE.steel, 0.7),
      spun(DYE.brass, true, 24, 2.2, CAM_TOP, 2.2, CAM_TOP + 0.5, 1.7, CAM_TOP + 0.8, 0, CAM_TOP + 0.8),
    ]),
  };
}

/**
 * A rod along x, from the shoe at one end of it that runs on a rail to the slot at the other that its lever has hold of. Its
 * middle is at nought, and it goes `half` of the slate to each side.
 */
function rod(half: number, i: 0 | 1): { bar: Mesh; metal: Mesh } {
  const z = RODS[i],
    foot = FACE + 0.35,
    shoe = (x: number, wide: number) =>
      metalled(shifted(blocked(1.5, wide, foot, z + 0.35 - foot, 0.25), x, 0), DYE.brass, 0.75),
    [near, far] = [half + BOARD.near - 0.9, half + BOARD.end - 0.2],
    slot = (y: number) =>
      metalled(shifted(blocked(far - near, 0.45, z - 0.3, 0.6, 0.12), (near + far) / 2, y), DYE.brass, 0.75);
  return {
    bar: dyed(
      shifted(blocked(near + half - RAIL, 2 * ROD, z - ROD, 2 * ROD, ROD * 0.8, 0.2), (near - half + RAIL) / 2, 0),
      LACQUER[i],
    ),
    metal: mergeMeshes([
      shoe(-half + RAIL, 5),
      shoe(half - RAIL, 3.4),
      // the slot, of two cheeks and what joins them at its ends
      slot(0.85),
      slot(-0.85),
      ...[near, far - 0.3].map((x) => metalled(shifted(blocked(0.6, 2.1, z - 0.3, 0.6, 0.12), x, 0), DYE.brass, 0.75)),
    ]),
  };
}

/** What slides on both the rods, with an arm to it that holds the chalk clear of where they cross; and the chalk. */
const holder = (): Mesh => {
  const [red, blue] = RODS,
    out = BOARD.out;
  return mergeMeshes([
    metalled(blocked(3, 3, red - 0.95, blue - red + 1.9, 0.35), DYE.brass, 0.75),
    shifted(spun(DYE.steel, true, 18, 0.95, 0, 0.95, 0.25, 0.7, 0.45, 0, 0.45), 0, 0, blue + 0.9),
    metalled(
      cut(
        [
          [-1.2, 0.4],
          [-0.4, 1.2],
          [-out + 0.6, out + 0.6],
          [-out - 0.6, out - 0.6],
        ],
        red - 0.4,
        0.95,
        0.15,
      ),
      DYE.brass,
      0.75,
    ),
    shifted(collar(DYE.brass, 0.72, 1.15, red - 0.75, 1.75, 24, true), -out, out),
  ]);
};
const stick = (dye: DraughtsmanPlan['dye']): Mesh =>
  spun(TINT[dye].stick, false, 14, 0.18, 0, 0.62, 0.55, 0.62, 3.4, 0.45, 3.6, 0, 3.62);

/** The felt: a strip of it on a bar of wood, that runs on the rails at the head and the foot of the slate. */
const LONG = BOARD.h - 4.4;
const felt = (): Mesh => dyed(blocked(2.2, LONG, FACE + 0.08, 0.6, 0.15), [0.6, 0.5, 0.36]);
const back = (): Mesh => dyed(blocked(1.5, LONG + 3.4, FACE + 0.55, 0.42, 0.14), DYE.walnut);

export function drawDraughtsman([x0, y0]: Point, level: Level, plan: DraughtsmanPlan, put: Put, pool: Make): Write {
  const k = plan.scale,
    drawn = new Draughtsman(plan, level),
    { line, ways } = drawn,
    halves = ([0, 1] as const).map((i) => {
      const at = leverOf(plan, i),
        arm = lever(i ? plan.up : plan.across, i),
        cam = camshaft(camOf(plan, i, ways[i], line), LACQUER[i]),
        bar = rod((i ? BOARD.w : BOARD.h) / 2, i),
        [px, py] = at.pin,
        [ax, ay] = at.axle;
      return {
        lies: at.lies,
        pin: [x0 + px * k, y0 + py * k] as const,
        axle: [x0 + ax * k, y0 + ay * k] as const,
        arms: [pool(arm.bar, VARNISH, 1), pool(arm.metal, VARNISH, 1), pool(arm.roller, VARNISH, 1)],
        cams: [pool(cam.body, VARNISH, 1), pool(cam.metal, VARNISH, 1)],
        rods: [pool(bar.bar, VARNISH, 1), pool(bar.metal, VARNISH, 1)],
        // a rod is made lying along x, with its slot to the right
        round: (i ? 0 : Math.PI / 2) + ((i ? plan.up : plan.across).from > 0 ? 0 : Math.PI),
      };
    }),
    { face, frame, rails } = slate(plan);
  put(face, MATT, [[x0, y0]]);
  put(frame, GRAIN, [[x0, y0]]);
  put(rails, VARNISH, [[x0, y0]]);
  const many = 640;
  put(
    painted(
      Array.from({ length: many + 1 }, (_, i): Vec2 => [line[0](i / many), line[1](i / many)]),
      UNDER,
      TINT[plan.dye].paint,
    ),
    MATT,
    [[x0, y0]],
    PAINTED,
  );
  const marks = pool(mark(), CHALK, drawn.marks.most, true),
    holders = pool(holder(), VARNISH, 1),
    sticks = pool(stick(plan.dye), MATT, 1),
    felts = [pool(felt(), MATT, 1), pool(back(), GRAIN, 1)],
    { out } = BOARD,
    edge = BOARD.w / 2 - RAIL - 1.4;

  return ({ draughtsman, lamps }) => {
    const now = draughtsman!,
      by = [line[0](now.gone), line[1](now.blue)],
      turns = [now.gone, now.blue];
    for (let i = 0; i < 2; i++) {
      const { lies, pin, axle, arms, cams, rods, round } = halves[i];
      for (let n = 0; n < arms.length; n++) arms[n].add(pin[0], pin[1], LEVERS[i] * k, lies(by[i]), k);
      for (let n = 0; n < cams.length; n++) cams[n].add(axle[0], axle[1], 0, turnedBy(turns[i], ways[i]), k);
      const x = i ? x0 : x0 + (by[0] + out) * k,
        y = i ? y0 + (by[1] - out) * k : y0;
      for (let n = 0; n < rods.length; n++) rods[n].add(x, y, 0, round, k);
    }
    const [x, y] = [x0 + by[0] * k, y0 + by[1] * k];
    holders.add(x + out * k, y - out * k, 0, 0, k);
    sticks.add(x, y, (CHALKED + now.lifted * OFF) * k, 0, k);
    // it goes up over the rail at the side to where it lies out of sight
    const w = now.wiped,
      up = Math.min(1, Math.max(0, (Math.abs(w) - edge) / 1.2)) * 0.45;
    for (let n = 0; n < felts.length; n++) felts[n].add(x0 + w * k, y0, up * k, 0, k);
    const { marks: m, plan: of } = now,
      { line: colour } = TINT[of.dye],
      bright = lit(lamps, now.finished);
    for (let i = 0; i < m.most; i++) {
      const b = now.bright(i);
      if (b <= 0) continue;
      marks.dab(
        x0 + m.x[i] * k,
        y0 + m.y[i] * k,
        CHALKED * k,
        m.along[i],
        m.long[i] * k,
        // no line of chalk is all of one width
        WIDE * k * (0.86 + 0.28 * ((i * 0.618) % 1)),
        colour,
        b * bright,
      );
    }
  };
}
