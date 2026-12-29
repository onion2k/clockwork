/**
 * The station. The spring's cam holds a gate up along the edge of a platform,
 * and lets it down once to each truck. The last wheel takes the trucks along by
 * the teeth under them. Where they stand for the gate somebody gets on, and the
 * next in the line comes up; where they never wait they go by with nobody in
 * them.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, carved, darker, DYE, dyed, faded, GRAIN, MATT, metalled, rise, shifted, VARNISH, type Dye } from '../carve'; // prettier-ignore
import { each } from '../craft';
import { WAYS } from '../halts';
import type { HaltPlan, Level } from '../level';
import { cut } from '../sheet';
import { plank, spun, trimmed } from './bakery';
import { boardsOf, type Make, type Put, type Write } from './boards';
import { figure, half, type Folk } from './folk';
import { along, cam, CAM, drives, footing, lampsOf, LIFT, PITCH, rack, rider, seenOf, toothed, TEETH, TOOTH, WHEEL } from './shafts'; // prettier-ignore

const WAY = WAYS.station,
  { box: BOX } = WAY,
  WIDE = BOX.w + 1,
  TAU = Math.PI * 2,
  REACH = BOX.w / 2,
  /** How far it is from one truck to the next: they are twice as long as what is in any other row. */
  LONG = 2 * PITCH;

// ---- where things are, by the rig's own measure and from the middle of the box ----

/** Where they get on, and where the two shafts are: by the level's own axles. */
const STEP = 0,
  [RED, BLUE, SHAFTS] = [-4, 13, -17];
/** The middle of the teeth under the trucks, the floor of those, the platform, and how high the gate stands over that. */
const ROW = SHAFTS + WHEEL,
  FLOOR = ROW + 2.4,
  PLATFORM = 1.2,
  GATE = 4;
/** How large they all are, how far off the back of the well they stand and sit, and how far it is from one in the line to the next. */
const GROWN = 1.06,
  [STAND, SIT] = [2, 7.4],
  APART = 12;
/** How far out half a truck goes, in how many pieces, and how high its side is. */
const HALF = 10.6,
  PIECES = 4,
  SIDE = 5.4;

/** Four of them, for they are large: all that are in sight at once are not like each other. */
const WHO: readonly Folk[] = ['pig', 'rabbit', 'badger', 'bear'];

const BRICK: readonly Dye[] = [[0.3, 0.125, 0.07], [0.25, 0.1, 0.055], [0.34, 0.16, 0.09]]; // prettier-ignore
const LIGHT: Dye = [1, 0.74, 0.36],
  FRAME: Dye = [0.05, 0.13, 0.09];

/** A piece of a truck, about the middle of that piece: its side, the rail along the top of it, and the dark of what is in it. */
function piece(i: number): Mesh {
  const wide = (2 * HALF) / PIECES,
    x0 = -HALF + (i + 0.5) * wide,
    // its ends lean in to the foot
    lean = (x: number, y: number) => (Math.abs(x0 + x) > HALF - 0.01 ? (x - Math.sign(x) * 0.9 * (1 - y / SIDE)) : x); // prettier-ignore
  const side = ([[-wide / 2, 0], [wide / 2, 0], [wide / 2, SIDE], [-wide / 2, SIDE]] as Vec2[]).map(([x, y]): Vec2 => [lean(x, y), y]); // prettier-ignore
  return mergeMeshes([
    dyed(cut(side, 9.4, 1, 0.1), DYE.blue),
    dyed(cut(side, 6, 0.5, 0.05), darker(DYE.blue, 0.4)),
    metalled(shifted(blocked(wide + 0.02, 0.8, 9.2, 1.6, 0.2), 0, SIDE), DYE.brass, 0.85),
    dyed(shifted(blocked(wide * 0.62, SIDE * 0.5, 10.3, 0.25, 0.2), 0, SIDE * 0.5), darker(DYE.blue, 0.6)),
  ]);
}
/** A wheel of a truck, with spokes, so that it is seen to go round. */
const rolls = (): Mesh =>
  mergeMeshes([
    metalled(spun(2, 20, [1.7, 0.3, 1.7, 0.7, 2.2, 0.7, 2.3, 0.4, 2.3, 0]), DYE.steel, 0.7),
    dyed(spun(2, 16, [1.75, 0.2, 0, 0.2]), DYE.ink),
    ...[0, 1].map((i) => metalled(carved([[-1.8, -0.25], [1.8, -0.25], [1.8, 0.25], [-1.8, 0.25]].map(([x, y]): Vec2 => (i ? [y, x] : [x, y])), 0.2, 0.3, { edge: 0.1, swell: 0, steps: 1 }), DYE.steel, 0.7)), // prettier-ignore
    metalled(spun(2, 12, [0.6, 0.4, 0.5, 0.9, 0, 0.95]), DYE.brass),
  ]);

/** The gate along the edge, about the middle of its foot. */
const gate = (): Mesh => {
  const from = STEP - 6.4 - RED,
    to = STEP + 6.4 - RED,
    mid = (from + to) / 2;
  return mergeMeshes([
    ...[0.6, GATE - 0.5].map((y) => dyed(shifted(blocked(to - from, 1, 0, 0.9, 0.25), mid, y), DYE.red)),
    ...Array.from({ length: 6 }, (_, i) => dyed(shifted(blocked(0.9, GATE + 0.4, 0.1, 0.6, 0.2), from + 0.45 + (i * (to - from - 0.9)) / 5, GATE / 2), DYE.red)), // prettier-ignore
  ]);
};

/** The wall of the station, and a window in it with a light on. */
function wall(): Mesh[] {
  const [across, up, w, h] = [13, 11, WIDE / 13, 2];
  const window = (x: number, y: number) => {
    const arch = (r: number, foot: number): Vec2[] => [[r, foot], ...Array.from({ length: 11 }, (_, i): Vec2 => [r * Math.cos((i / 10) * Math.PI), 3 + r * Math.sin((i / 10) * Math.PI)]), [-r, foot]]; // prettier-ignore
    return shifted(
      mergeMeshes([
        dyed(cut(arch(3.5, -4), 0.5, 0.5, 0.15), FRAME),
        faded(dyed(cut(arch(2.8, -3.3), 0.95, 0.1, 0.05), LIGHT), 1, -3, 6, darker(LIGHT, 0.55), LIGHT),
        ...[[0, 1, 0.5, 9.4], [0, 2, 5.8, 0.5], [0, -0.8, 5.8, 0.4]].map(([a, b, c, d]) => dyed(plank(a, b, c, d, 1, 0.4), FRAME)), // prettier-ignore
      ]),
      x,
      y,
    );
  };
  return [
    each(across * up, (n) => {
      const [i, j] = [n % across, Math.floor(n / across)],
        x = -WIDE / 2 + (i + (j % 2 ? 0.25 : 0.75)) * w;
      return trimmed(dyed(plank(x, PLATFORM + (j + 0.5) * h, w - 0.2, h - 0.2, 0.05, 0.4), BRICK[(i * 5 + j * 3) % 3]), 0.5); // prettier-ignore
    }),
    dyed(plank(0, PLATFORM + 11, WIDE, 22, 0, 0.1), [0.05, 0.03, 0.02]),
    window(-15.6, 8.6),
    window(15.6, 8.6),
  ];
}
/** What hangs over them all, in two colours. */
const canopy = (): Mesh[] =>
  Array.from({ length: 13 }, (_, i) => {
    const w = WIDE / 13,
      line: Vec2[] = [[w / 2, 6], [-w / 2, 6], [-w / 2, 0], ...Array.from({ length: 7 }, (_, k): Vec2 => [(-w / 2) * Math.cos(((k + 0.5) / 7) * Math.PI), -1.5 * Math.sin(((k + 0.5) / 7) * Math.PI)]), [w / 2, 0]]; // prettier-ignore
    return shifted(dyed(cut(line, 5, 0.8, 0.2), i % 2 ? [0.86, 0.8, 0.66] : [0.07, 0.24, 0.13]), -WIDE / 2 + (i + 0.5) * w, 19.4); // prettier-ignore
  });
/** What somebody has with them. */
const cases = (): Mesh[] =>
  (
    [
      [-17.4, 0, 8, 4.4, [0.4, 0.17, 0.06]],
      [-17, 4.4, 6, 3.2, [0.5, 0.36, 0.14]],
    ] as [number, number, number, number, Dye][]
  ).flatMap(([x, y, w, h, dye]) => [
    dyed(shifted(blocked(w, h, 0.6, 2.6, 0.5), x, PLATFORM + y + h / 2), dye),
    ...[-0.28, 0.28].map((k) =>
      dyed(shifted(blocked(0.7, h + 0.1, 0.6, 2.8, 0.2), x + k * w, PLATFORM + y + h / 2), darker(dye, 0.45)),
    ),
  ]);

export function drawStation(level: Level, plan: HaltPlan, put: Put, pool: Make): Write {
  const boards = boardsOf(level, plan, put, pool),
    { set, actor, show } = boards;

  // ---- what stands still ----

  set(
    MATT,
    ...wall(),
    ...canopy(),
    ...footing(ROW - 1.4, WIDE, BOX.foot),
    // the platform, and the face of it that the trucks go by
    faded(plank(0, (PLATFORM + ROW) / 2 - 0.5, WIDE, PLATFORM - ROW - 1, 0.5, 3), 1, ROW, PLATFORM, [0.035, 0.03, 0.03], [0.16, 0.14, 0.13]), // prettier-ignore
    each(8, (i) => dyed(shifted(blocked(WIDE / 8 - 0.15, 1.2, 0.5, 3.4, 0.2), -WIDE / 2 + (i + 0.5) * (WIDE / 8), PLATFORM - 0.6), DYE.stone)), // prettier-ignore
  );
  set(GRAIN, ...cases());
  const light = lampsOf(boards, 5, (i) => [-14.4 + i * 7.2, 21.4, 5.8], 0.8);

  // ---- what moves ----

  const pieces = Array.from({ length: PIECES }, (_, i) => actor(piece(i), VARNISH, 4)),
    wheels = actor(rolls(), VARNISH, 8),
    racks = actor(rack(3.6, 3.4), VARNISH, 24),
    wheel = actor(toothed(WHEEL, TEETH, DYE.blue, 2.2), VARNISH),
    cams = actor(cam(WAY, true), VARNISH),
    riders = actor(rider(PLATFORM - SHAFTS - CAM - LIFT - 1), VARNISH),
    gates = actor(gate(), VARNISH),
    // each of them in two halves, glad and not
    folk = (['glad', 'sorry'] as const).map((mood) => WHO.map((who) => ([-1, 1] as const).map((side) => actor(half(figure(who, mood), side), MATT, 4)))); // prettier-ignore

  const tooth = (x: number) => show(racks, x, ROW),
    stand = (who: number, glad: boolean, x: number, y: number, z: number, lean = 0) => {
      const [left, right] = folk[glad ? 0 : 1][((who % WHO.length) + WHO.length) % WHO.length];
      if (seenOf(-1, x, REACH)) show(left, x, y, z, lean, GROWN);
      if (seenOf(1, x, REACH)) show(right, x, y, z, lean, GROWN);
    };

  return ({ halt, lamps }) => {
    const { a, b, up, things, last, inStep, good, served, coming } = halt!,
      stroke = a - Math.round(a),
      gone = b * 2,
      press = 1 - up;
    along(REACH, STEP, gone, tooth, TOOTH);
    show(wheel, BLUE, SHAFTS, 4.2, drives(BLUE - STEP, gone));

    // ---- the spring's half ----

    show(cams, RED, SHAFTS, 4.4, -stroke * TAU);
    show(riders, RED, SHAFTS + CAM + LIFT * up + 1.15, 3.6);
    show(gates, RED, PLATFORM - LIFT * press, 4);

    // ---- the trucks, and who is in them ----

    let boarding = 0;
    for (const one of things) {
      if (!one.live) continue;
      const x = STEP + one.past * LONG;
      for (let i = 0; i < PIECES; i++) {
        const at = x - HALF + (i + 0.5) * ((2 * HALF) / PIECES);
        if (Math.abs(at) < REACH + 2.8) show(pieces[i], at, FLOOR);
      }
      for (const off of [-6, 6]) if (Math.abs(x + off) < REACH + 2.4) show(wheels, x + off, FLOOR - 0.2, 9.9, -(gone * PITCH) / 2.3); // prettier-ignore
      if (one.who < 0) continue;
      if (one.who === served) boarding = 1;
      // whoever gets on is over the edge as soon as the gate is down
      const t = one.who === served ? rise(-WAY.down, WAY.down * 0.6, stroke) : 1;
      stand(one.who, true, x, PLATFORM + (FLOOR + 2.4 - PLATFORM) * t + 3 * Math.sin(Math.PI * t), STAND + (SIT - STAND) * t); // prettier-ignore
    }

    // ---- the line of those who wait ----

    const glad = inStep || good || !last.marks;
    for (let k = boarding; k < 3; k++) {
      const x = STEP + (k + 1 - coming) * APART,
        // the first of them would be on, and the gate is down, and there is nothing to get on to
        want = !glad && k === 0 ? press : 0;
      if (x < REACH + 5) stand(served + k, glad, x + want * 0.8, PLATFORM + 0.7 * Math.abs(Math.sin(coming * TAU)) * (coming < 1 ? 1 : 0), STAND, -0.16 * want); // prettier-ignore
    }
    light(lamps);
  };
}
