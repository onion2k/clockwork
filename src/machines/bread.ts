/**
 * The bread knife. The spring's cam lifts a rod, and the lever over that brings
 * a knife down through a long loaf. The last wheel takes the loaf along on a
 * belt, a piece at a time. Where that stands for the knife each piece comes
 * away with a clean end to it, and is turned a little to us so that it is seen;
 * where it never waits the loaf is pushed on into the knife, and is torn.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, carved, darker, DYE, dyed, GRAIN, MATT, metalled, mixed, rise, sheet, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { isWell, WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { body, head, HEAD } from './folk';
import { along, cam, CAM, drives, footing, hub, lampsOf, lifted, LIFT, PITCH, rack, rider, seenOf, toothed, TEETH, TOOTH, WHEEL } from './shafts'; // prettier-ignore

const WAY = WAYS.bread,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  /** How far out the belt is seen to go. */
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where the knife comes down, and where the two shafts are: by the level's own axles. */
const KNIFE = -2,
  [RED, BLUE, SHAFTS] = [-15, 11, -17];
/** The middle of the belt's teeth, the top of it, and the loaf on that: how far up and to the front it goes from the middle of it. */
const ROW = SHAFTS + WHEEL,
  BELT = ROW + 2.3,
  [UP, OUT] = [3.4, 3.5],
  LIES = BELT + UP,
  MID = 4.8;
/** The lever: it is short on the one side of what it turns on, and long on the other, so that the knife goes further than the rod. */
const PIVOT = [-10, 15.6] as const,
  ARM = KNIFE - PIVOT[0],
  SHORT = PIVOT[0] - RED;
/** How far a piece is turned to us once it is on its way, and how much shorter it is than its place. */
const TURNED = 0.46,
  LONG = PITCH - 1.4;

const CRUST: Dye = [0.5, 0.215, 0.06],
  PALE: Dye = [0.84, 0.55, 0.22],
  CRUMB: Dye = [0.95, 0.8, 0.52],
  WALL: Dye = [0.2, 0.125, 0.06],
  HAT: Dye = [0.94, 0.92, 0.87];

/** Some of the loaf from one place to another, crust all round it, and scored across the top as it was before it was baked. */
function crust(from: number, to: number, ragged: (x: number, a: number) => number = () => 0): Mesh {
  return sheet(
    Math.max(2, Math.round((to - from) * 1.6)),
    22,
    (u, v): Vec3 => {
      // from under it at the front, over the top, to the back
      const a = -1.2 + v * 4.2,
        x = from + (to - from) * u;
      return [x + ragged(x, a), UP * Math.sin(a), OUT * Math.cos(a)];
    },
    (u, v) => {
      const a = -1.2 + v * 4.2,
        x = from + (to - from) * u,
        // three cuts to a piece, that go over at a slant
        cut = Math.abs((((((x + a * 1.5) / 4) % 1) + 1.5) % 1) - 0.5) * 2;
      return mixed(mixed(darker(CRUST, 0.55), CRUST, rise(-1.2, 0.6, a)), PALE, a > 0.5 && a < 2.4 ? rise(0.5, 0.16, cut) : 0); // prettier-ignore
    },
  );
}
/** The end that a clean cut leaves, looking along the loaf to the right: crust round it, and holes. */
const face = (): Mesh => {
  const round = (k: number): Vec2[] => Array.from({ length: 22 }, (_, i): Vec2 => [OUT * k * Math.cos((i / 22) * TAU), UP * k * Math.sin((i / 22) * TAU)]); // prettier-ignore
  return tipped(
    mergeMeshes([
      dyed(carved(round(1), -0.3, 0.3, { edge: 0.1, swell: 0, steps: 1 }), CRUST),
      dyed(carved(round(0.86), 0, 0.12, { edge: 0.05, swell: 0, steps: 1 }), CRUMB, { glow: 0.3 }),
      ...[[-1.4, 1, 0.42], [0.8, 1.4, 0.34], [1.3, -0.6, 0.44], [-0.4, -1.2, 0.36], [-1.7, -0.7, 0.28]].map(([x, y, r]) => dyed(shifted(ball(r, r * 0.8, 0.1, 8), x, y, 0.12), darker(CRUMB, 0.6))), // prettier-ignore
    ]),
    1,
    Math.PI / 2,
  );
};
/** Half of a piece that was cut clean, about the middle of all of it: the right half has the end that is seen. */
const clean = (side: 1 | -1): Mesh =>
  side === 1 ? mergeMeshes([crust(0, LONG / 2), shifted(face(), LONG / 2, 0)]) : crust(-LONG / 2, 0);
/** Half of one that was torn: its end is dragged out at the foot, all in points, with the crumb pulled out of it. */
function torn(side: 1 | -1): Mesh {
  const end = (LONG / 2 - 1.6) * side,
    jag = (a: number) => 1.5 * Math.sin(a * 6.3) + 0.8 * Math.sin(a * 11 + 1);
  const drawn = (x: number, a: number) =>
    rise(0, 1, Math.abs(x) / Math.abs(end)) * (jag(a) - 2.2 * Math.sin(a)) * (side === 1 ? 1 : 0.7);
  return mergeMeshes([
    crust(side === 1 ? 0 : end, side === 1 ? end : 0, drawn),
    // what hangs out of it
    ...[[0.2, 0.9, 1.5], [0.95, -0.4, 1.7], [0.5, -1.7, 1.3], [-0.6, 1.9, 1.1]].map(([x, y, r]) => dyed(shifted(ball(r * 1.2, r * 0.8, r, 9), end + side * x, y, 1.1), CRUMB)), // prettier-ignore
    ...[0, 1, 2, 3].map((i) => dyed(shifted(ball(0.45 + 0.12 * (i % 2), 0.4, 0.45, 6), end + side * (0.9 - i * 1.1), -UP + 0.4, 3.6 + (i % 3) * 0.8), i % 2 ? CRUST : CRUMB)), // prettier-ignore
  ]);
}

/** The knife, with its edge on nought: it is turned, so that the flat of it is seen. */
const knife = (): Mesh => {
  const [from, to, teeth] = [-4.6, 5.4, 10],
    edge = Array.from({ length: teeth * 2 + 1 }, (_, i): Vec2 => [from + ((to - from) * i) / (teeth * 2), i % 2 ? 0 : 0.45]); // prettier-ignore
  const tall = PIVOT[1] - ARM * 0.49 - BELT;
  return mergeMeshes([
    tipped(mergeMeshes([metalled(carved([...edge, [to - 0.4, 3.4], [to - 2, 5], [from, 5]], -0.2, 0.4, { edge: 0.12, swell: 0, steps: 1 }), DYE.steel, 0.42), dyed(shifted(blocked(4.6, 1.3, -0.7, 1.4, 0.4), 0, 5.3), DYE.red)]), 1, -0.6), // prettier-ignore
    dyed(shifted(spun(1, 14, [0.75, 0, 0.75, tall - 5, 0, tall - 5]), 0, 5.4), DYE.red),
    shifted(hub(0.8, 2.8), 0, tall),
  ]);
};
const lever = (): Mesh => {
  const far = ARM * 1.24;
  return mergeMeshes([
    dyed(carved([[-SHORT - 1, 0.7], [-SHORT - 1, -0.7], [0, -1.4], [far, -0.8], [far, 0.8], [0, 1.4]], 6.2, 1.2, { edge: 0.4, swell: 0.2, steps: 2 }), DYE.red), // prettier-ignore
    ...[-SHORT, 0].map((x) => shifted(hub(x ? 0.75 : 1.1, 7.4), x, 0)),
  ]);
};
/** What a baker has on his head. */
const hat = (): Mesh =>
  mergeMeshes([
    dyed(shifted(spun(1, 16, [1.9, 0, 1.8, 1.5, 0, 1.5]), 0, 0), HAT),
    ...[[-1.2, 2.1], [1.2, 2.1], [0, 2.7]].map(([x, y]) => dyed(shifted(ball(1.5, 1.25, 1.4, 12), x, y), HAT)), // prettier-ignore
  ]);

export function drawBread(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show, pose } = boards;

  // ---- what stands still ----

  const SHELF = 12,
    jar = (x: number, r: number, tall: number, dye: Dye) =>
      mergeMeshes([
        dyed(shifted(spun(1, 18, [r * 0.8, 0, r, 0.3, r, tall * 0.7, r * 0.72, tall, 0, tall]), x, SHELF, 2.6), dye),
        dyed(shifted(spun(1, 18, [r * 0.85, 0, r * 0.85, 0.8, 0, 0.9]), x, SHELF + tall, 2.6), DYE.pine),
      ]);
  set(
    MATT,
    each(7, (i) => trimmed(dyed(plank(0, -5 + i * 4.3, WIDE, 4.2, 0.05, 0.4), i % 2 ? WALL : darker(WALL, 0.8)), 0.5)),
    ...footing(ROW - 1.4, WIDE, BOX.foot),
  );
  set(
    GRAIN,
    // a shelf, and what the lever is hung from
    dyed(shifted(blocked(17, 1.1, 0.4, 4.6, 0.3), 13.4, SHELF - 0.5), DYE.oak),
    dyed(shifted(blocked(2.2, 9, 2.4, 3.4, 0.4), PIVOT[0], PIVOT[1] + 3.6), DYE.walnut),
  );
  set(VARNISH, jar(8, 1.9, 4.4, [0.5, 0.16, 0.06]), jar(13, 1.6, 3.4, [0.08, 0.28, 0.22]), jar(18.4, 1.9, 4.8, [0.72, 0.46, 0.1])); // prettier-ignore
  const light = lampsOf(boards, 5, (i) => [7 + i * 3, 21, 1.4], 0.75);

  // ---- what moves ----

  const slats = actor(dyed(shifted(blocked(PITCH / 2 - 0.12, 1.5, 1.4, 8, 0.3), 0, 1.5), DYE.blue), VARNISH, 11),
    racks = actor(rack(3.6, 3.4), VARNISH, 24),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2.2), VARNISH),
    cams = actor(cam(WAY), VARNISH),
    riders = actor(rider(PIVOT[1] - SHAFTS - CAM - LIFT + 0.6), VARNISH),
    levers = actor(lever(), VARNISH),
    knives = actor(knife(), VARNISH),
    // the loaf, a third of a piece at a time
    lengths = actor(crust(-PITCH / 6 - 0.02, PITCH / 6 + 0.02), MATT, 24),
    faces = actor(face(), MATT, 4),
    whole = [actor(clean(-1), MATT, 5), actor(clean(1), MATT, 5)],
    ruined = [actor(torn(-1), MATT, 5), actor(torn(1), MATT, 5)],
    bodies = (['glad', 'sorry'] as const).map((mood) => actor(body('bear', mood), MATT)),
    heads = (['glad', 'sorry'] as const).map((mood) =>
      actor(mergeMeshes([head('bear', mood), shifted(hat(), 0, 2.2)]), MATT),
    );

  const slat = (x: number) => show(slats, x, ROW),
    tooth = (x: number) => show(racks, x, ROW);

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep } = halt!,
      stroke = a - Math.round(a),
      press = 1 - up;
    along(REACH, KNIFE + PITCH / 4, b, slat, PITCH / 2);
    along(REACH, KNIFE, b, tooth, TOOTH);
    show(wheel, BLUE, SHAFTS, 4.2, drives(BLUE - KNIFE, b));

    // ---- the spring's half ----

    show(cams, RED, SHAFTS, 4.4, -stroke * TAU);
    show(riders, RED, SHAFTS + CAM + LIFT * Math.min(press, lifted(WAY, a)) + 1.15, 5.2);
    const lean = Math.asin(((0.5 - press) * LIFT) / SHORT);
    show(levers, PIVOT[0], PIVOT[1], 0, lean);
    show(knives, KNIFE, BELT + 0.2 + ARM * (0.49 + Math.tan(lean)), MID);

    // ---- the loaf, as far as it has not been cut, and the pieces of it ----

    for (const one of things) {
      if (!one.live) continue;
      const x = KNIFE + (one.past + 0.5) * PITCH;
      if (one.marks) {
        const pools = isWell(one) ? whole : ruined,
          // it is on its way before it turns, or it would be into the next
          turn = TURNED * rise(0.05, 0.5, one.past);
        if (seenOf(-1, x, REACH)) pose(pools[0], x, LIES, MID, 0, -turn);
        if (seenOf(1, x, REACH)) pose(pools[1], x, LIES, MID, 0, -turn);
        continue;
      }
      for (const k of [-1, 0, 1]) if (Math.abs(x + (k * PITCH) / 3) < REACH + PITCH / 3) show(lengths, x + (k * PITCH) / 3, LIES, MID); // prettier-ignore
      const next = things.some((other) => other.live && !other.marks && Math.abs(other.past - one.past - 1) < 0.5);
      if (!next && x + PITCH / 2 < REACH) show(faces, x + PITCH / 2, LIES, MID);
    }

    // ---- the baker, behind it ----

    const mood = inStep || isWell(last) || !last.marks ? 0 : 1,
      nod = 0.1 * Math.sin(a * TAU);
    show(bodies[mood], 9.4, -2.6 + nod, 2.6, 0, 0.98);
    show(heads[mood], 9.4 - mood * 0.4, -2.6 + HEAD * 0.98 + nod * 1.2, 3, mood * 0.14, 0.98);
    light(lamps);
  };
}
