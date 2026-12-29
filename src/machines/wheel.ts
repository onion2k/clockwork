/**
 * The big wheel, at a fair by night. The spring's cam holds a gate up in front
 * of the step, and lets it down once to each seat. The last wheel is in the
 * teeth round the rim, and brings the seats by. Where one stands for the gate
 * somebody gets on, goes all the way round and gets off on the other side;
 * where it never waits the seats sweep past the step, and go round empty.
 */
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { ball, blocked, carved, darker, DYE, dyed, faded, GRAIN, limb, MATT, metalled, rise, shifted, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { cut } from '../sheet';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { figure, FOLK } from './folk';
import { cam, CAM, footing, hub, lampsOf, LIFT, rider, TEETH, toothed } from './shafts';

const WAY = WAYS.wheel,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** The seats, and the teeth round the rim, of which as many go by to a seat as do to anything else in a row. */
const SEATS = 6,
  RIM = (TEETH / 4) * SEATS;
/** The middle of it, how far out its teeth are, and what each seat hangs from. */
const [CX, CY] = [4, 6.8],
  BIG = 10.4,
  HUNG = 13.6;
/** What is in its teeth, which is the last wheel's; and where the two shafts are, by the level's own axles. */
const SMALL = (BIG * TEETH) / RIM,
  [BLUE_X, BLUE_Y] = [-6.6, -6.9],
  [RED, SHAFTS] = [10.2, -19.4];
/** Which way the middle of the one is from the other. */
const TOWARD = Math.atan2(CY - BLUE_Y, CX - BLUE_X);
/** How far under what it hangs from the floor of a seat is as it is made, how much larger it is there, and how far under it that is then; where they get on, and where they get off. */
const DROP = 5.2,
  LARGE = 1.1,
  HANGS = DROP * LARGE,
  STEP = CY - HUNG - HANGS + 0.3,
  DOWN = CY - HUNG / 2 - HANGS + 0.2;
/** How large they are, how far off the back of the well they stand and sit, and how far it is from one in the line to the next. */
const GROWN = 0.63,
  [STAND, SIT] = [6.4, 6],
  APART = 6.2,
  FIRST = 14;
/** The cam is a smaller one than the others have, for there is a floor over it. */
const CUT = 0.66;

const NIGHT: Dye = [0.014, 0.018, 0.075],
  DUSK: Dye = [0.2, 0.075, 0.2],
  CREAM: Dye = [0.88, 0.8, 0.62];

/** The rim with its teeth, the spokes, and an arm out to each seat, about its own middle. */
function rim(): Mesh {
  const deep = (TAU * BIG) / RIM / 2.9,
    band = (inner: number, outer: number, z: number, thick: number) => spun(2, 60, [inner, z, inner, z + thick, outer, z + thick, outer, z]); // prettier-ignore
  return mergeMeshes([
    dyed(band(BIG - 1.7, BIG - deep + 0.02, 3, 1.6), DYE.blue),
    each(RIM, (i) => {
      const a = (i / RIM) * TAU,
        w = (TAU * BIG) / RIM,
        tooth = ([[-0.31 * w, BIG - deep - 0.1], [-0.13 * w, BIG + deep], [0.13 * w, BIG + deep], [0.31 * w, BIG - deep - 0.1]] as Vec2[]).map(([x, y]): Vec2 => [y * Math.cos(a) - x * Math.sin(a), y * Math.sin(a) + x * Math.cos(a)]); // prettier-ignore
      return trimmed(dyed(cut(tooth, 3, 1.5, 0.14), DYE.blue));
    }),
    ...Array.from({ length: SEATS }, (_, i) => {
      const a = (i / SEATS) * TAU,
        at = (r: number, z: number): Vec3 => [r * Math.cos(a), r * Math.sin(a), z];
      return mergeMeshes([
        dyed(limb([at(1, 3.8), at(BIG - 1, 3.8), at(HUNG, 4)], [0.75, 0.55, 0.6], 8), DYE.blue),
        // a small light of brass where each spoke is on the rim
        metalled(shifted(spun(2, 12, [0.75, 0, 0.6, 0.4, 0, 0.5]), at(BIG - 1.1, 0)[0], at(BIG - 1.1, 0)[1], 4.5), DYE.brass), // prettier-ignore
      ]);
    }),
    metalled(band(4.4, 5, 3.6, 0.5), DYE.brass),
  ]);
}
/** A seat, about what it hangs from: that has a small roof over it, and whoever is in it sits between a back and a front. */
const seat = (): Mesh => {
  const front: Vec2[] = [[-3.3, 2.3], [3.3, 2.3], [3, 0.4], [2.2, -0.5], [-2.2, -0.5], [-3, 0.4]]; // prettier-ignore
  return mergeMeshes([
    dyed(shifted(carved(front, 7.6, 0.8, { edge: 0.25, swell: 0.1, steps: 2 }), 0, -DROP), DYE.blue),
    metalled(shifted(blocked(6.9, 0.55, 7.5, 1.2, 0.2), 0, -DROP + 2.3), DYE.brass),
    dyed(shifted(blocked(6, 4, 3.9, 0.6, 0.4), 0, -DROP + 2), darker(DYE.blue, 0.45)),
    dyed(plank(0, -DROP - 0.1, 5, 0.5, 4, 3.8), darker(DYE.blue, 0.6)),
    ...[-1, 1].map((s) => metalled(limb([[0, 0.2, 5], [s * 2.6, -0.8, 5.4], [s * 3.1, -DROP + 2.2, 6.4]], 0.24, 6), DYE.brass)), // prettier-ignore
    // the roof, in stripes
    ...[-2, -1, 0, 1, 2].map((k) => dyed(cut([[(k - 0.5) * 1.5, -0.7], [(k + 0.5) * 1.5, -0.7], [(k + 0.5) * 0.34, 1.7], [(k - 0.5) * 0.34, 1.7]], 5.4 + (2 - Math.abs(k)) * 0.3, 0.4, 0.1), k % 2 ? CREAM : DYE.plum)), // prettier-ignore
    metalled(shifted(ball(0.45, 0.45, 0.45, 8), 0, 1.9, 6), DYE.brass),
  ]);
};
/** A striped tent, far off. */
const tent = (x: number, wide: number, high: number, foot: number, dye: Dye): Mesh =>
  mergeMeshes([
    ...Array.from({ length: 6 }, (_, i) => {
      const [a, b] = [-0.5 + i / 6, -0.5 + (i + 1) / 6].map((v) => v * wide);
      return dyed(cut([[x + a, foot], [x + b, foot], [x + b, foot + high * 0.5], [x + b * 0.08, foot + high], [x + a * 0.08, foot + high], [x + a, foot + high * 0.5]], 0.5, 0.3, 0.05), i % 2 ? darker(CREAM, 0.4) : dye); // prettier-ignore
    }),
    dyed(shifted(ball(0.5, 0.5, 0.3, 8), x, foot + high + 0.3, 0.7), DYE.gold),
  ]);
/** The gate: a bar on the rod, with a ball on it, that whoever is next waits behind. */
const gate = (): Mesh =>
  mergeMeshes([
    dyed(shifted(blocked(1.3, 3.4, 0, 1.6, 0.4), 0, 1.5), DYE.red),
    ...[0.7, 2.1].map((y) => dyed(shifted(blocked(1.34, 0.7, 0, 1.64, 0.1), 0, y), CREAM)),
    metalled(shifted(ball(0.95, 0.95, 0.95, 12), 0, 3.7, 0.8), DYE.brass),
  ]);

export function drawWheel(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards;

  // ---- what stands still ----

  const seed = (i: number) => {
    const v = Math.sin(i * 91.3 + 4.1) * 43758.5453;
    return v - Math.floor(v);
  };
  set(
    MATT,
    faded(plank(0, 5, WIDE, 37, 0, 0.1), 1, -10, 18, DUSK, NIGHT),
    each(30, (i) => dyed(plank(-22 + 44 * seed(i), -2 + 24 * seed(i + 40), 0.34, 0.34, 0.15, 0.1), CREAM, { glow: 0.5 })), // prettier-ignore
    tent(-16.5, 13, 9, STEP - 1, [0.24, 0.05, 0.05]),
    tent(17.5, 12, 8, STEP - 1, [0.05, 0.17, 0.13]),
    ...footing(STEP - 3, WIDE, BOX.foot),
  );
  const post = (x: number, top: number, foot: number, z: number) => dyed(plank(x, (top + foot) / 2, 1, top - foot, z, 0.8), DYE.walnut); // prettier-ignore
  set(
    GRAIN,
    // where they get on, and the ledge that they get off on, each on its posts
    dyed(shifted(blocked(REACH - 8.6, 1.1, 4.2, 4.4, 0.25), (REACH + 9.6) / 2 + 0.2, STEP - 0.55), DYE.oak),
    dyed(shifted(blocked(REACH - 11.6, 1.1, 4.2, 4.4, 0.25), -(REACH + 11.6) / 2, DOWN - 0.55), DYE.oak),
    ...[14.4, 21].map((x) => post(x, STEP - 1, STEP - 2.8, 6.6)),
    ...[-21, -15].map((x) => post(x, DOWN - 1, STEP - 2.8, 5.4)),
  );
  set(
    VARNISH,
    // what holds all of it up
    ...[-1, 1].map((s) =>
      metalled(
        limb(
          [
            [CX, CY, 1.6],
            [CX + s * 7, STEP - 2.4, 1.6],
          ],
          [0.7, 1],
          10,
        ),
        DYE.steel,
        0.8,
      ),
    ),
    ...[-1, 1].map((s) => dyed(shifted(blocked(3.6, 1.6, 0.9, 1.9, 0.4), CX + s * 7, STEP - 2.2), DYE.walnut)),
    metalled(
      limb(
        [
          [CX, CY, 1.2],
          [CX, CY, 5.2],
        ],
        1.2,
        12,
      ),
      DYE.steel,
      0.7,
    ),
    shifted(hub(2, 5), CX, CY),
  );
  const light = lampsOf(boards, 5, (i) => [-20.6 + i * 2.9, 20.8 - 1.2 * Math.sin((i / 4) * Math.PI), 1.6], 0.75);

  // ---- what moves ----

  const rims = actor(rim(), VARNISH),
    seats = actor(seat(), VARNISH, SEATS + 1),
    wheel = actor(toothed(SMALL, TEETH, DYE.blue, 1.6), VARNISH),
    cams = actor(cam(WAY, true), VARNISH),
    riders = actor(rider(STEP - SHAFTS - (CAM + LIFT) * CUT - 1.15), VARNISH),
    gates = actor(gate(), VARNISH),
    folk = (['glad', 'sorry'] as const).map((mood) =>
      FOLK.map((who) => actor(trimmed(figure(who, mood)), MATT, mood === 'glad' ? 4 : 2)),
    );

  const stand = (who: number, glad: boolean, x: number, y: number, z: number, lean = 0) => {
    if (Math.abs(x) < REACH + 3) show(folk[glad ? 0 : 1][((who % FOLK.length) + FOLK.length) % FOLK.length], x, y, z, lean, GROWN); // prettier-ignore
  };
  /** Which way out from the middle a seat is, so many past the step. */
  const out = (past: number) => -Math.PI / 2 + (past * TAU) / SEATS;

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep, good, served, coming } = halt!,
      stroke = a - Math.round(a),
      press = 1 - up,
      sway = (i: number) => 0.05 * Math.sin(a * TAU + i * 1.9);
    // the rim is seen the same again after every seat
    const on = b - Math.floor(b);
    show(rims, CX, CY, 0, out(on));
    // a tooth of the one is always in a gap of the other
    show(wheel, BLUE_X, BLUE_Y, 3, TOWARD - Math.PI / TEETH + (TOWARD + Math.PI - out(b)) * (RIM / TEETH));
    for (let i = 0; i < SEATS; i++) show(seats, CX + HUNG * Math.cos(out(on + i)), CY + HUNG * Math.sin(out(on + i)), 0, sway(Math.floor(b) - i), LARGE); // prettier-ignore

    // ---- the spring's half ----

    show(cams, RED, SHAFTS, 4.6, -stroke * TAU, CUT);
    show(riders, RED, SHAFTS + CUT * (CAM + LIFT * up) + 1.15, 4.8);
    show(gates, RED, STEP - CUT * LIFT * press, 5.8);

    // ---- who is on it, and who has got off ----

    let boarding = 0;
    for (const one of things) {
      if (!one.live || one.who < 0) continue;
      const { past, who } = one,
        angle = out(past),
        [x, y] = [CX + HUNG * Math.cos(angle), CY + HUNG * Math.sin(angle) - HANGS + 0.5];
      const boards = who === served ? rise(-WAY.down, WAY.down * 0.7, stroke) : 1;
      if (who === served) boarding = 1;
      if (boards < 1) {
        stand(who, true, FIRST + (x - FIRST) * boards, STEP + (y - STEP) * boards + 2.6 * Math.sin(Math.PI * boards), STAND + (SIT - STAND) * boards); // prettier-ignore
        continue;
      }
      // it has been round, and is let off where the seat stands on the other side
      const off = inStep && past > SEATS - 1.02 ? rise(-0.2, 0.04, stroke) : rise(SEATS - 1, SEATS - 0.75, past),
        far = inStep && past > SEATS - 1.02 ? rise(0.04, 0.5, stroke < -0.3 ? 0.5 : stroke) : rise(SEATS - 0.75, SEATS - 0.5, past), // prettier-ignore
        ledge = -14.2;
      if (off <= 0) stand(who, true, x, y, SIT, sway(Math.round(b - past)));
      else stand(who, true, x + (ledge - x) * off - far * 14, y + (DOWN - y) * off + 2.2 * Math.sin(Math.PI * off) + 0.5 * Math.abs(Math.sin(far * TAU * 2)), SIT + (STAND - SIT) * off); // prettier-ignore
    }

    // ---- the line of those who wait ----

    const glad = inStep || good || !last.marks;
    for (let k = boarding; k < 4; k++) {
      const x = FIRST + (k + 1 - coming) * APART,
        want = !glad && k === 0 ? press : 0;
      stand(served + k, glad, x - want * 0.8, STEP + (coming < 1 ? 0.4 * Math.abs(Math.sin(coming * TAU)) : 0), STAND, 0.2 * want); // prettier-ignore
    }
    light(lamps);
  };
}
