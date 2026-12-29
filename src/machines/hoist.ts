/**
 * The lift. The spring's cam draws back the gate on each floor, once to every
 * car. The last wheel takes the cars up by the teeth at the side of the shaft.
 * Where one stands for the gate somebody gets in below, and whoever got in
 * before gets out above; where they never wait the gate is drawn back on an
 * empty shaft, and whoever is first looks down it.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, carved, darker, DYE, dyed, faded, GRAIN, limb, MATT, metalled, rise, shifted, tipped, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { figure, FOLK, half } from './folk';
import { cam, CAM, footing, hub, lampsOf, lifted, LIFT, rack, rider, seenOf, toothed, TOOTH } from './shafts';

const WAY = WAYS.hoist,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  REACH = BOX.w / 2;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** The teeth to a floor, and so how far it is from one to the next; and a wheel that two of them go by in a turn of. */
const TEETH = 6,
  STOREY = TEETH * TOOTH,
  SMALL = (2 * STOREY) / TAU;
/** The two floors that are seen, by what is walked on, and the ceiling over the upper. */
const LOW = -7.4,
  FLOORS = [LOW, LOW + STOREY],
  CEILING = LOW + 2 * STOREY;
/** How far out the shaft is to either side, the middle of the teeth beside it, and the two shafts under it all: by the level's own axles. */
const OUT = 5.6,
  RACK = 8.4,
  [RED, BLUE, SHAFTS] = [-13.4, RACK + SMALL, -17];
/** The crank at each floor that draws the gate: where it turns, over the floor, how far that is from the rod, and how long its other arm is. */
const [TURNS, OVER] = [-9.8, 5.2],
  SHORT = TURNS - RED,
  ARM = 6.2,
  RAIL = OVER + ARM;
/** How long the bar is from there to the first of the gate's, so that the gate is shut with its first at the side of the shaft. */
const SPAN = 8.4;
/** How large they are, where the first of them waits, how far apart they stand, and how far off the back of the well they are outside and in. */
const GROWN = 0.86,
  FIRST = -9.6,
  APART = 7.6,
  [STAND, SIT] = [8, 3];
const BARS = 5;

const PAPER: Dye = [0.075, 0.13, 0.15],
  WARM: Dye = [0.95, 0.7, 0.36];

/** A car, on its own floor: a lit room with no front to it, that is held to the row of teeth. */
const car = (): Mesh => {
  const w = 2 * OUT - 0.8,
    tall = 11.6;
  return mergeMeshes([
    faded(dyed(plank(0, tall / 2, w, tall, 1, 0.3), WARM, { glow: 0.32 }), 1, 0, tall, darker(WARM, 0.55), WARM),
    ...[-1, 1].map((k) => dyed(plank((k * w) / 5, tall / 2, 0.3, tall, 1.2, 0.2), darker(WARM, 0.45))),
    ...[0, tall].map((y) => dyed(shifted(blocked(w + 0.6, 1.1, 1, 4.2, 0.25), 0, y - 0.3), DYE.blue)),
    ...[-1, 1].map((s) => dyed(shifted(blocked(0.9, tall, 1, 4.2, 0.25), (s * w) / 2, tall / 2), DYE.blue)),
    dyed(shifted(blocked(RACK - OUT, 1.6, 1.6, 1.6, 0.3), (RACK + OUT) / 2 - 0.6, tall - 2.4), DYE.blue),
    metalled(shifted(blocked(w + 0.7, 0.5, 5.1, 0.3, 0.15), 0, tall - 0.3), DYE.brass),
  ]);
};
/** The crank: one arm out to the rod, and one up to the bar that draws the gate. */
const crank = (): Mesh =>
  mergeMeshes([
    dyed(carved([[0.9, -0.9], [0.6, ARM + 0.6], [-0.6, ARM + 0.6], [-0.7, 0.8], [-SHORT - 0.6, 0.6], [-SHORT - 0.6, -0.6]], 0, 1, { edge: 0.3, swell: 0.1, steps: 2 }), DYE.red), // prettier-ignore
    ...([[0, 0], [-SHORT, 0], [0, ARM]] as Vec2[]).map(([x, y]) => shifted(hub(x || y ? 0.7 : 1, 1), x, y)), // prettier-ignore
  ]);

/** What each floor has: a wall with paper on it, and a way through that to the shaft, with brass round it. */
function floorOf(foot: number): Mesh[] {
  const tall = STOREY - 1.2;
  return [
    ...[[-REACH - 0.5, -OUT], [RACK + 1.6, REACH + 0.5]].map(([a, b]) => faded(plank((a + b) / 2, foot + tall / 2, b - a, tall, 0.4, 1), 1, foot, foot + tall, darker(PAPER, 0.5), PAPER)), // prettier-ignore
    // the paper's stripes, and a rail along the wall
    ...[-20.5, -17.5, -14.5, 13, 16, 19, 22].map((x) => dyed(plank(x, foot + tall / 2 + 1.6, 0.35, tall - 4, 1.4, 0.1), darker(PAPER, 1.9))), // prettier-ignore
    ...[[-REACH - 0.5, -OUT], [RACK + 1.6, REACH + 0.5]].map(([a, b]) => dyed(plank((a + b) / 2, foot + 3.2, b - a, 0.7, 1.4, 0.4), DYE.walnut)), // prettier-ignore
  ];
}

export function drawHoist(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards;

  // ---- what stands still ----

  set(
    MATT,
    dyed(plank(1.4, 3, 2 * OUT + 5.4, 42, 0, 0.1), [0.012, 0.01, 0.012]),
    each(17, (i) => dyed(plank(0, -20 + i * 2.6, 2 * OUT, 0.24, 0.1, 0.08), [0.05, 0.04, 0.035])),
    ...FLOORS.flatMap(floorOf),
    ...footing(LOW - 1.6, WIDE, BOX.foot),
  );
  set(
    GRAIN,
    ...[...FLOORS, CEILING].map((y) => trimmed(dyed(shifted(blocked(WIDE, 1.2, 5.8, 4.6, 0.25), 0, y - 0.6), DYE.oak))),
    // something that grows in a pot, on the floor above, and somewhere to sit on the one below
    dyed(shifted(spun(1, 16, [1.3, 0, 1.8, 2.6, 2.1, 2.6, 2.1, 3.2, 0, 3.2]), 20, FLOORS[1], 3.6), DYE.copper),
    each(7, (i) => dyed(shifted(tipped(limb([[0, 0, 0], [0.4, 2.6, 0], [1.6, 4.4, 0]], [0.5, 0.75, 0.1], 6), 1, (i / 7) * TAU), 20, FLOORS[1] + 3, 3.6), DYE.leaf)), // prettier-ignore
  );
  set(
    VARNISH,
    ...FLOORS.flatMap((y) => [
      metalled(shifted(blocked(2 * OUT + 9, 0.7, 4.6, 0.6, 0.2), -3.4, y + RAIL + 0.9), DYE.brass),
      metalled(shifted(blocked(0.8, STOREY - 1.6, 4.6, 0.7, 0.2), OUT + 0.6, y + (STOREY - 1.6) / 2), DYE.brass),
      metalled(shifted(blocked(0.8, STOREY - 1.6, 4.6, 0.7, 0.2), -OUT - 0.6, y + (STOREY - 1.6) / 2), DYE.brass),
    ]),
  );
  const light = lampsOf(boards, 5, (i) => [i < 3 ? -20.6 + i * 3 : 14.6 + (i - 3) * 3, FLOORS[1] + 11.6, 1.6], 0.75);

  // ---- what moves ----

  const cars = actor(car(), VARNISH, 5),
    teeth = actor(tipped(rack(1.6, 2.2), 2, Math.PI / 2), VARNISH, 24),
    wheel = actor(toothed(SMALL, 2 * TEETH, DYE.blue, 2.2, 4), VARNISH),
    cams = actor(cam(WAY), VARNISH),
    riders = actor(rider(FLOORS[1] + OVER - SHAFTS - CAM - LIFT / 2 - 0.6), VARNISH),
    cranks = actor(crank(), VARNISH, 2),
    rails = actor(dyed(shifted(blocked(SPAN + 0.8, 0.8, 5.4, 0.5, 0.2), SPAN / 2, 0), DYE.red), VARNISH, 2),
    bars = actor(dyed(shifted(blocked(0.7, RAIL + 0.6, 5.2, 0.7, 0.2), 0, RAIL / 2), DYE.red), VARNISH, 2 * BARS + 1),
    folk = (['glad', 'sorry'] as const).map((mood) =>
      FOLK.map((who) => ([-1, 1] as const).map((side) => actor(half(figure(who, mood), side), MATT, 3))),
    );

  const stand = (who: number, glad: boolean, x: number, y: number, z: number, lean = 0) => {
    const [left, right] = folk[glad ? 0 : 1][((who % FOLK.length) + FOLK.length) % FOLK.length];
    if (seenOf(-1, x, REACH)) show(left, x, y, z, lean, GROWN);
    if (seenOf(1, x, REACH)) show(right, x, y, z, lean, GROWN);
  };

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep, good, served, coming } = halt!,
      stroke = a - Math.round(a),
      press = 1 - up;
    const off = (b - Math.floor(b)) * STOREY;
    for (let y = LOW + 1.2 + off - 9 * TOOTH; y < BOX.top + TOOTH; y += TOOTH) if (y > BOX.foot - TOOTH) show(teeth, RACK, y); // prettier-ignore
    // a gap of it is at every tooth of the row, which is at the left of it
    show(wheel, BLUE, SHAFTS, 1.6, Math.PI - (LOW + 1.2 + off - SHAFTS) / SMALL + TAU / (4 * TEETH));
    for (const { live, past } of things) if (live) show(cars, 0, LOW + past * STOREY);

    // ---- the spring's half ----

    const out = Math.min(press, lifted(WAY, a)),
      lean = Math.asin(((out - 0.5) * LIFT) / SHORT);
    show(cams, RED, SHAFTS, 4.4, -stroke * TAU);
    show(riders, RED, SHAFTS + CAM + LIFT * out + 1.15, 1.8);
    const drawn = ARM * Math.sin(lean),
      left = TURNS + drawn + SPAN;
    for (const y of FLOORS) {
      show(cranks, TURNS, y + OVER, 3.6, -lean);
      show(rails, TURNS + drawn, y + RAIL);
      for (let i = 0; i < BARS; i++) show(bars, left + (OUT - 0.6 - left) * (i / (BARS - 1)), y);
    }

    // ---- who is in it, and who has got out ----

    let boarding = 0;
    for (const one of things) {
      if (!one.live || one.who < 0) continue;
      const { past, who } = one,
        y = LOW + past * STOREY + 0.3;
      if (who === served) {
        boarding = 1;
        const t = rise(-WAY.down, WAY.down * 0.7, stroke);
        stand(
          who,
          true,
          FIRST * (1 - t),
          LOW + 0.3 * t + 2.2 * Math.sin(Math.PI * t),
          STAND + (SIT - STAND) * rise(0.4, 0.85, t),
        );
        continue;
      }
      // one floor up it is let out, and is on its way before the car is
      const since = !inStep ? past - 1 : past > 1.5 ? stroke + 1 : past > 0.98 ? stroke : -1,
        out = rise(-0.16, 0.1, since),
        far = rise(0.12, 0.85, since);
      if (since <= -0.16) stand(who, true, 0, y, SIT);
      else if (far < 1) stand(who, true, 28 * far, FLOORS[1] + 0.3 * (1 - out) + 0.5 * Math.abs(Math.sin(far * TAU * 2.5)), SIT + (STAND - SIT) * out); // prettier-ignore
    }

    // ---- the line of those who wait ----

    const glad = inStep || good || !last.marks;
    for (let k = boarding; k < 3; k++) {
      const x = FIRST - (k + 1 - coming) * APART,
        // the first of them looks in, and there is nothing there
        want = !glad && k === 0 ? press : 0;
      stand(served + k, glad, x + want * 2.4, LOW + (coming < 1 ? 0.5 * Math.abs(Math.sin(coming * TAU)) : 0), STAND, -0.2 * want); // prettier-ignore
    }
    light(lamps);
  };
}
