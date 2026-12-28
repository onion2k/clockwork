/** What the draughtsman does: a right wheel draws the picture, a wrong one something else, and its cams are ones that could be made. */
import { describe, expect, it } from 'vitest';
import { camOf, Draughtsman, resembles, turnedBy, WIPED } from '../src/draughtsman';
import {
  BOARD,
  halves,
  isCranked,
  isDrawn,
  leverOf,
  PICTURES,
  PUSHED,
  readLevel,
  type DraughtsmanPlan,
  type Level,
  type PictureKind,
  type Point,
} from '../src/level';
import { SPRING_SPEED } from '../src/motion';
import { lineOf } from '../src/pictures';
import { Rig } from '../src/rig';
import { LONG } from './helpers';

const DT = 1 / 60,
  TURN = Math.PI * 2;
const ACROSS = { from: 1, long: 50, short: 7, bent: 120, off: -18, chain: [12, 10] };
const UP = { from: 1, long: 52, short: 6, bent: 270, off: 14, chain: [12, 10] };
const PLAN = { kind: 'draughtsman', scale: 1, at: [1, 1], picture: 'boat', dye: 'white', across: ACROSS, up: UP };
/** A plate of the test's own, with this for its rig. */
function made(rig: object, [n, d]: [number, number] = [1, 1], dials = 1): Level {
  return readLevel({
    id: 'a-picture',
    name: 'A picture',
    holes: [
      [0, 0],
      [3, 0],
      [6, 0],
    ],
    dials: Array.from({ length: dials }, (_, i) => ({ hole: i + 1, want: { n, d }, tier: 0, size: 1 })),
    middle: [3, 4],
    tray: { kind: 'parts', sizes: [1] },
    rig,
  });
}
const planOf = (level: Level) => level.rig as DraughtsmanPlan;

/** A rig that is stepped as the page does it. */
function run(level: Level) {
  const rig = new Rig();
  rig.opened(level);
  let spring = 0,
    solvedFor = -1;
  const go = (seconds: number, speed: number, { right = false, still = false, found = false } = {}) => {
    let rang = 0;
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      if (!still) spring += SPRING_SPEED * DT;
      solvedFor = right ? (found ? Infinity : solvedFor < 0 ? 0 : solvedFor + DT) : -1;
      rig.step(DT, spring, speed, solvedFor);
      if (rig.rang) rang++;
    }
    return rang;
  };
  return { rig, now: rig.draughtsman!, go };
}
/** How long the red cam takes to go round once, in seconds. */
const ROUND = TURN / Math.abs(SPRING_SPEED) / 1.2;
const seen = (now: Draughtsman) => Array.from({ length: now.marks.most }, (_, i) => i).filter((i) => now.bright(i) > 0);
/** How far each mark that is seen is from the nearest of what is painted. */
function offs(now: Draughtsman): number[] {
  const [x, y] = now.line,
    painted = Array.from({ length: 2000 }, (_, i) => [x(i / 2000), y(i / 2000)]);
  return seen(now).map((i) => Math.min(...painted.map(([u, v]) => Math.hypot(u - now.marks.x[i], v - now.marks.y[i]))));
}

describe('the level with a picture', () => {
  it('is read, and is a drawing with no crank to it', () => {
    const { rig } = made(PLAN);
    expect(rig).toEqual({ ...PLAN, easel: false });
    expect([isDrawn(rig!), isCranked(rig!)]).toEqual([true, false]);
    expect(readLevel(made(PLAN)).rig).toEqual(rig);
  });
  it('has a chain from the spring to the cam that goes across, and one from the last wheel to the other', () => {
    const plan = planOf(made({ ...PLAN, scale: 0.5 })),
      steps = halves(plan);
    expect(steps.map((s) => s.length)).toEqual([1, 1]);
    steps.forEach(([step], i) => {
      const { axle } = leverOf(plan, i as 0 | 1);
      expect(step).toMatchObject({ by: 'chain', from: 12, to: 10 });
      expect(step.at[0]).toBeCloseTo(1 + (axle[0] * 0.5) / 10, 9);
      expect(step.at[1]).toBeCloseTo(1 + (axle[1] * 0.5) / 10, 9);
    });
  });
  it('is refused, saying why, where it will not do', () => {
    const refused = (rig: object, why: RegExp, want?: [number, number], dials?: number) =>
      expect(() => made(rig, want, dials)).toThrow(why);
    refused({ ...PLAN, picture: 'horse' }, /picture that nobody has drawn/);
    refused({ ...PLAN, dye: 'puce' }, /chalk of no colour there is/);
    for (const at of [undefined, [3], [3, 1, 1], ['x', 1], [3, NaN], ['x', 'y']]) refused({ ...PLAN, at }, /nowhere/);
    refused({ ...PLAN, across: undefined }, /lever that comes from neither side/);
    refused({ ...PLAN, up: { ...UP, from: 0 } }, /lever that comes from neither side/);
    for (const from of [2, '1', null]) refused({ ...PLAN, across: { ...ACROSS, from } }, /comes from neither side/);
    for (const chain of [[12, 5], [5, 12], [5, 5], [12], [12, 10, 1], [12.5, 10], [12, 10.5], undefined])
      refused({ ...PLAN, up: { ...UP, chain } }, /fewer than 6 teeth, or not a whole number/);
    expect(
      planOf(made({ ...PLAN, up: { ...UP, chain: [6, 6] }, across: { ...ACROSS, chain: [6, 6] } })).up.chain,
    ).toEqual([6, 6]);
    refused({ ...PLAN, up: { ...UP, long: '52' } }, /lever too short/);
    refused({ ...PLAN, up: { ...UP, short: '6' } }, /lever that no cam can swing/);
    refused({ ...PLAN, up: { ...UP, long: 49 } }, /lever too short/);
    refused({ ...PLAN, up: { ...UP, long: -49 } }, /lever too short/);
    refused({ ...PLAN, up: { ...UP, long: undefined } }, /lever too short/);
    refused({ ...PLAN, up: { ...UP, short: 0 } }, /lever that no cam can swing/);
    refused({ ...PLAN, up: { ...UP, bent: 'up' } }, /lever that no cam can swing/);
    refused({ ...PLAN, up: { ...UP, off: 0 } }, /lever that no cam can swing/);
    refused(PLAN, /one cam for a last wheel, and the level 2/, [1, 1], 2);
    // the two cams have to go round together, whichever way each goes
    refused(PLAN, /cam that goes 1\/2 times round to once of the other/, [1, 2]);
    refused({ ...PLAN, up: { ...UP, chain: [24, 10] } }, /cam that goes 2\/1 times round/);
    expect(planOf(made({ ...PLAN, up: { ...UP, chain: [24, 10] } }, [-1, 2])).up.chain).toEqual([24, 10]);
  });
});

describe('a lever', () => {
  it('holds its rod in the middle where it lies straight, from whichever side it comes, and from past the slate or under it', () => {
    for (const from of [1, -1])
      for (const out of [1, -1]) {
        const plan = planOf(
            made({ ...PLAN, across: { ...ACROSS, from, long: 50 * out }, up: { ...UP, from, long: 54 * out } }),
          ),
          [across, up] = [leverOf(plan, 0), leverOf(plan, 1)],
          // its end goes nearer to its pin as it swings: one under the slate has to have room for that
          strays = (long: number) => (out < 0 ? long - Math.sqrt(long * long - PUSHED * PUSHED) : 0);
        // the rods cross to the right of the chalk and under it
        expect(across.end(0)[0]).toBeCloseTo(BOARD.out, 9);
        expect(across.end(0)[1]).toBeCloseTo(from * (BOARD.h / 2 + BOARD.near + strays(50)), 9);
        expect(up.end(0)[0]).toBeCloseTo(from * (BOARD.w / 2 + BOARD.near + strays(54)), 9);
        expect(up.end(0)[1]).toBeCloseTo(-BOARD.out, 9);
        expect(across.pin[1]).toBeCloseTo(from * (BOARD.h / 2 + BOARD.near + strays(50) + 50 * out), 9);
        expect(up.pin[0]).toBeCloseTo(from * (BOARD.w / 2 + BOARD.near + strays(54) + 54 * out), 9);
        for (const by of [-19, -4, 11, 18]) {
          // its end is seen past the slate, wherever it has swung to
          for (const past of [across.end(by)[1] * from - BOARD.h / 2, up.end(by)[0] * from - BOARD.w / 2]) {
            expect(past).toBeGreaterThan(BOARD.near - 1e-9);
            expect(past).toBeLessThan(BOARD.end - 0.6);
          }
          // and pushes it just as far as it is asked to
          expect(across.end(by)[0]).toBeCloseTo(BOARD.out + by, 9);
          expect(up.end(by)[1]).toBeCloseTo(by - BOARD.out, 9);
          for (const l of [across, up]) {
            const far = ([x, y]: Point) => Math.hypot(x - l.pin[0], y - l.pin[1]);
            expect(far(l.end(by))).toBeCloseTo(l === up ? 54 : 50, 9);
            expect(far(l.roller(by))).toBeCloseTo(l === up ? 6 : 7, 9);
            // the short arm is as far round from the long one as it is bent, wherever they are
            const [a, b] = [l.end(by), l.roller(by)].map(([x, y]) => Math.atan2(y - l.pin[1], x - l.pin[0]));
            expect(Math.cos(b - a)).toBeCloseTo(Math.cos(((l === up ? 270 : 120) * Math.PI) / 180), 9);
            expect(Math.sin(b - a)).toBeCloseTo(Math.sin(((l === up ? 270 : 120) * Math.PI) / 180), 9);
          }
        }
      }
  });
  it('has its cam square to its short arm, to the side it is told', () => {
    for (const [i, off] of [
      [0, 18],
      [1, 14],
    ] as const)
      for (const side of [1, -1]) {
        const plan = planOf(made({ ...PLAN, across: { ...ACROSS, off: 18 * side }, up: { ...UP, off: 14 * side } })),
          { pin, roller, axle } = leverOf(plan, i),
          [x, y] = roller(0),
          [ax, ay] = [x - pin[0], y - pin[1]],
          [bx, by] = [axle[0] - x, axle[1] - y];
        expect(ax * bx + ay * by).toBeCloseTo(0, 9);
        expect(Math.hypot(bx, by)).toBeCloseTo(off, 9);
        expect(Math.sign(ax * by - ay * bx)).toBe(side);
      }
  });
});

/** Where each picture is, four times on the way round it: looked at as it was written, and held since. */
const PLACES: Readonly<Record<PictureKind, readonly (readonly number[])[]>> = {
  boat: [
    [-17.6, -7.8],
    [8.1, -15.1],
    [1.1, 15],
    [-1, 10.4],
  ],
  cat: [
    [-12.2, -13.8],
    [-7.9, 4],
    [1.4, 7.4],
    [10.3, 0.9],
  ],
  fish: [
    [-11.3, 7.3],
    [-3.2, 11.8],
    [10.1, -13.9],
    [4.5, -5.5],
  ],
  key: [
    [-14.3, -12.5],
    [-9.3, -2.1],
    [14.6, 7.5],
    [4.5, 2.2],
  ],
  snail: [
    [-6, -14.3],
    [14.9, -0.6],
    [3, 8.8],
    [-3.8, 2.6],
  ],
  bird: [
    [-17.1, 5.8],
    [3.9, 2.8],
    [12.3, -2.1],
    [-6.4, -15.2],
  ],
  duck: [
    [-15.8, 8.5],
    [-6, 14.6],
    [13.3, 6.3],
    [1.3, -9.9],
  ],
  whale: [
    [-17, 2.7],
    [-11.4, 15.4],
    [0.9, 6.5],
    [18.4, 7.9],
  ],
  rabbit: [
    [-11.3, 7.5],
    [-5, 16.2],
    [5.4, 3],
    [5, -16.6],
  ],
  elephant: [
    [-17.8, -8.4],
    [-9, 10.9],
    [15.3, -2.5],
    [-2.1, -10],
  ],
  house: [
    [-12.3, -14.1],
    [-11.1, 6.6],
    [5.9, 15.2],
    [5.3, -14.3],
  ],
  umbrella: [
    [-17.4, -2.5],
    [-6.9, 15.3],
    [6.9, 3.5],
    [-0.9, -12.6],
  ],
  teapot: [
    [-15.5, 6],
    [-9.6, 5.2],
    [14.9, 5.9],
    [11.1, 0.2],
  ],
  apple: [
    [-0.8, 9.3],
    [-13.9, 6.4],
    [6.5, -12.8],
    [1.5, 9.8],
  ],
  moon: [
    [4.5, 17.9],
    [-10.6, 11.8],
    [-3.3, -16.9],
    [0.6, -5.9],
  ],
  anchor: [
    [-8.3, 12.8],
    [2.9, 8.6],
    [16.4, 5.5],
    [-15, -4.4],
  ],
  tulip: [
    [-4.1, 16.6],
    [-0.8, -2.8],
    [5, -11.8],
    [6.5, 3.4],
  ],
  giraffe: [
    [-13, 15.7],
    [-3.3, 5.8],
    [14.6, -9.1],
    [1.1, -11.7],
  ],
  dog: [
    [-17.9, 3.2],
    [-6.2, 1.4],
    [18, 10.8],
    [1.9, -4.1],
  ],
  knight: [
    [-8.9, -16.4],
    [9.8, -16.9],
    [4.1, 13.9],
    [-14.4, -2.9],
  ],
  candle: [
    [-1.7, 16],
    [-3.1, 3],
    [-2.6, -14.4],
    [12.3, -7],
  ],
  cactus: [
    [-2.8, 14.8],
    [-7.4, 5.9],
    [-7.9, -10.2],
    [5.5, -3.9],
  ],
  penguin: [
    [-10.8, 11.4],
    [2.5, 15.4],
    [7.7, -7.1],
    [-4.6, -15.1],
  ],
  turtle: [
    [-17.3, 2.4],
    [-8.8, 2.9],
    [16.7, -0.6],
    [2.2, -3.9],
  ],
};
describe('a picture', () => {
  it.each(PICTURES)('of a %s is one closed line, all of it on the slate and as large as it can be', (picture) => {
    const [x, y] = lineOf(picture),
      at = Array.from({ length: 1000 }, (_, i) => [x(i / 1000), y(i / 1000)]);
    for (const [t, u] of [
      [0, 1],
      [0.3, 1.3],
      [0.75, -0.25],
    ])
      expect([x(t) - x(u), y(t) - y(u)].map(Math.abs).every((d) => d < 1e-9)).toBe(true);
    const most = Math.max(...at.flat().map(Math.abs));
    expect(most).toBeLessThan(BOARD.h / 2 - 1.5);
    expect(most).toBeGreaterThan(15);
    // it never jumps
    at.forEach(([u, v], i) => {
      const [a, b] = at[(i + 1) % at.length];
      expect(Math.hypot(a - u, b - v)).toBeLessThan(0.6);
    });
  });
  it('goes through its own places, at its own pace', () => {
    const at = (picture: PictureKind) => {
      const [x, y] = lineOf(picture);
      return [0, 0.17, 0.41, 0.73].map((t) => [x(t), y(t)].map((v) => Math.round(v * 10) / 10 || 0));
    };
    expect(Object.fromEntries(PICTURES.map((p) => [p, at(p)]))).toEqual(PLACES);
  });
  it('has nowhere that it stops, or the chalk would be seen to stick', () => {
    for (const picture of PICTURES) {
      const [x, y] = lineOf(picture);
      for (let i = 0; i < 200; i++)
        expect(Math.hypot(x((i + 1) / 200) - x(i / 200), y((i + 1) / 200) - y(i / 200)), picture).toBeGreaterThan(
          0.025,
        );
    }
  });
});

describe('a cam', () => {
  // made inside a test and not as this is loaded: what stops a file loading fails no test of it
  const plans = () => PICTURES.map((picture) => planOf(made({ ...PLAN, picture })));
  it('swings its lever so that the rod is where the picture has it, all the way round, whichever way it turns', () => {
    for (const plan of plans())
      for (const which of [0, 1] as const)
        for (const way of [1, -1] as const) {
          const cam = camOf(plan, which, way),
            { roller, axle } = leverOf(plan, which),
            move = lineOf(plan.picture)[which];
          for (let k = 0; k < 24; k++) {
            const t = k / 24,
              [x, y] = roller(move(t)),
              a = way * TURN * t;
            // the edge nearest the middle of the roller is just as far from it as the roller is thick
            const gap = Math.min(
              ...cam.outline.map(([u, v]) =>
                Math.hypot(
                  axle[0] + u * Math.cos(a) - v * Math.sin(a) - x,
                  axle[1] + u * Math.sin(a) + v * Math.cos(a) - y,
                ),
              ),
            );
            expect(gap, `${plan.picture} ${which} ${way} at ${t}`).toBeGreaterThan(cam.wheel - 0.02);
            expect(gap, `${plan.picture} ${which} ${way} at ${t}`).toBeLessThan(cam.wheel + 0.06);
          }
        }
  });
  it('is one that could be cut and turned: never too steep for the roller to climb, nor too sharp for it to follow', () => {
    for (const plan of plans())
      for (const which of [0, 1] as const) {
        const cam = camOf(plan, which, 1);
        expect(cam.steep, `${plan.picture} ${which}`).toBeLessThan(48);
        expect(cam.steep).toBeGreaterThan(10);
        expect(cam.tight).toBeGreaterThan(cam.wheel);
        expect(cam.least).toBeGreaterThan(5);
        expect(cam.most).toBeLessThan(26);
        expect(cam.most - cam.least).toBeGreaterThan(1.5);
        const far = cam.outline.map((p) => Math.hypot(...p));
        expect([Math.min(...far), Math.max(...far)]).toEqual([cam.least, cam.most]);
      }
  });
  it('says so where it is not: one with next to no room is steep, and one with a long arm on it sharp', () => {
    const small = planOf(made({ ...PLAN, up: { ...UP, short: 14, off: 8 } }));
    expect(camOf(small, 1, 1).steep).toBeGreaterThan(55);
    expect(camOf(small, 1, 1).tight).toBeLessThan(camOf(plans()[0], 1, 1).tight);
  });
});

describe.each(PICTURES.flatMap((p) => [[p, 1] as const, [p, -1] as const]))(
  'the %s, by a wheel wanted at %i',
  LONG,
  (picture, want) => {
    const level = () => made({ ...PLAN, picture }, [want, 1]);
    it('is drawn by a right wheel, all of it and nothing else, whenever that is put on', () => {
      for (const before of [0, 0.4, 1.7, 7.3]) {
        const { now, go } = run(level());
        go(before, want * 0.5);
        go(ROUND + WIPED + 0.6, want, { right: true });
        expect(now.done).toBe(1);
        const off = offs(now);
        expect(Math.max(...off)).toBeLessThan(0.21);
        expect(now.off).toBeLessThan(1e-9);
        // every part of what is painted has chalk on it
        const [x, y] = now.line,
          { marks } = now,
          on = seen(now);
        for (let i = 0; i < 150; i++)
          expect(
            Math.min(...on.map((k) => Math.hypot(marks.x[k] - x(i / 150), marks.y[k] - y(i / 150)))),
            `${i} after ${before}`,
          ).toBeLessThan(0.7);
      }
    });
    it('is not drawn by a wrong one, whenever that is put on', () => {
      for (const k of [0, 0.5, 2, -1, -0.5, 1.5])
        for (const before of [0, 1.3, 3.1]) {
          const { now, go } = run(level());
          go(before, want);
          // the felt goes over what there is, and then it is as much of a turn as leaves it all there
          go((before && WIPED) + ROUND * 0.96, want * k);
          const off = offs(now);
          expect(off.length).toBeGreaterThan(60);
          expect(off.filter((d) => d < 1.15).length / off.length, `${k} after ${before}`).toBeLessThan(k ? 0.8 : 1.01);
          expect([now.done, now.finished]).toEqual([0, -1]);
        }
    });
  },
);

describe('the chalk', () => {
  it('goes along the picture where the last wheel goes just as fast as is wanted of it, be that slow or backwards', () => {
    for (const [n, d] of [
      [1, 2],
      [-1, 2],
      [2, 1],
    ] as const) {
      // the chain makes up for it, so that the two cams go round together
      const level = made({ ...PLAN, up: { ...UP, chain: [12 * d, 10 * Math.abs(n)] } }, [n, d]),
        { now, go } = run(level);
      go(ROUND * 0.9, n / d);
      expect(now.blue, `${n}/${d}`).toBeCloseTo(now.gone, 9);
      expect(seen(now).length, `${n}/${d}`).toBeGreaterThan(20);
      expect(Math.max(...offs(now)), `${n}/${d}`).toBeLessThan(0.1);
    }
  });

  const level = () => made(PLAN);
  it('goes straight across and back where the last wheel stands', () => {
    const { now, go } = run(level());
    go(ROUND * 0.9, 0);
    const ys = seen(now).map((i) => now.marks.y[i]);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(1e-9);
    const xs = seen(now).map((i) => now.marks.x[i]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(30);
  });
  it('is of marks end to end, each no longer than it is to be', () => {
    const { now, go } = run(level());
    go(ROUND * 0.9, 1.5);
    const { marks } = now,
      on = seen(now),
      end = (i: number, way: number) => [
        marks.x[i] + (way * marks.long[i] * Math.cos(marks.along[i])) / 2,
        marks.y[i] + (way * marks.long[i] * Math.sin(marks.along[i])) / 2,
      ];
    on.slice(1).forEach((i, k) => {
      const [a, b] = [end(on[k], 1), end(i, -1)];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-9);
    });
    for (const i of on) expect(marks.long[i]).toBeLessThan(0.8);
  });
  it('is wiped after each turn that is wrong, by a felt that goes over and comes back, with the chalk held off it', () => {
    const { now, go } = run(level());
    go(ROUND - 0.1, 2);
    expect([now.felt, now.lifted < 0.01]).toEqual([1, true]);
    const all = seen(now).length;
    go(0.15 + WIPED * 0.25, 2);
    // a quarter of the way through, it is half of the way over
    expect(now.wiped).toBeGreaterThan(-6);
    expect(now.wiped).toBeLessThan(6);
    expect(now.lifted).toBeGreaterThan(0.9);
    const left = seen(now);
    expect(left.length).toBeGreaterThan(all * 0.1);
    expect(left.length).toBeLessThan(all * 0.9);
    for (const i of left) expect(now.marks.x[i]).toBeGreaterThan(now.wiped);
    go(WIPED * 0.4, 2);
    expect(seen(now)).toEqual([]);
    // on its way back
    const back = now.wiped;
    go(DT, 2);
    expect(now.wiped).toBeLessThan(back);
    go(0.6, 2);
    expect(now.felt).toBe(1);
    expect(seen(now).length).toBeGreaterThan(5);
    expect(seen(now).length).toBeLessThan(all / 3);
  });
  it('is wiped from the side that no lever comes from, and the felt lies past the edge of that', () => {
    for (const from of [1, -1]) {
      const { now, go } = run(made({ ...PLAN, up: { ...UP, from } }));
      expect(now.wiped * from).toBeLessThan(-BOARD.w / 2 - 3);
      go(3, 1.5);
      go(DT, 0.5);
      const all = seen(now).map((i) => now.marks.x[i]);
      go(WIPED * 0.25, 0.5);
      const left = seen(now).map((i) => now.marks.x[i]);
      expect(left.length).toBeLessThan(all.length);
      expect(Math.min(...left.map((x) => x * from))).toBeGreaterThan(Math.min(...all.map((x) => x * from)) + 5);
      // as far as it goes is past all of a picture, and short of the lever's end
      let far = -Infinity;
      for (let i = 0; i < 30; i++) {
        go(DT, 0.5);
        far = Math.max(far, now.wiped * from);
      }
      expect(far).toBeGreaterThan(19);
      expect(far).toBeLessThan(BOARD.w / 2);
    }
  });
  it('is wiped as soon as the train is changed, once, however often that is while the felt is out', () => {
    const { now, go } = run(level());
    go(2, 1.5);
    const all = seen(now).length;
    go(DT, 0.5);
    expect(now.felt).toBeLessThan(0.1);
    go(WIPED * 0.2, 0.5);
    const part = seen(now).length;
    expect(part).toBeLessThan(all);
    const { felt } = now;
    go(DT, 3);
    // the same wipe goes on, and what it has not come to is there yet
    expect(now.felt).toBeGreaterThan(felt);
    expect(Math.abs(seen(now).length - part)).toBeLessThan(all / 5);
  });
  it('is wiped in just so long, over what was drawn last and nothing from before it', () => {
    const { now, go } = run(level());
    go(2, 1.5);
    let frames = 0;
    do {
      go(DT, 0.5);
      frames++;
    } while (now.felt < 1);
    expect(frames * DT).toBeCloseTo(WIPED, 1);
    go(1, 0.5);
    const drawn = seen(now),
      line = now.marks.line[drawn[0]];
    expect(new Set(drawn.map((i) => now.marks.line[i]))).toEqual(new Set([line]));
    go(DT, 3);
    // the chalk comes up in its own time, and what was wiped before this does not come back
    expect(now.lifted).toBeGreaterThan(0.01);
    expect(now.lifted).toBeLessThan(0.9);
    expect(new Set(seen(now).map((i) => now.marks.line[i]))).toEqual(new Set([line]));
  });
  it('is wiped again, and not hurried, where the wheel comes right while the felt is out', () => {
    const { now, go } = run(level());
    go(3, 0.5);
    go(0.6, 2);
    expect([now.felt > 0.4, now.felt < 1]).toEqual([true, true]);
    let was = now.blue - now.gone;
    expect(Math.abs(was - Math.round(was))).toBeGreaterThan(0.05);
    for (let i = 0; i < Math.ceil(WIPED / DT) + 2; i++) {
      go(DT, 1, { right: true });
      expect(Math.abs(now.blue - now.gone - was)).toBeLessThan(0.05);
      was = now.blue - now.gone;
    }
    expect(Math.abs(was - Math.round(was))).toBeLessThan(1e-9);
  });
  it('goes no further than half round to its place, however many times round the blue cam has been', () => {
    const { now, go } = run(level());
    go(ROUND * 1.2, 2);
    const was = now.blue - now.gone;
    expect(was).toBeGreaterThan(1.1);
    expect(was).toBeLessThan(1.4);
    // it is told how far round it is from its place, and not how many times it has been past that
    go(DT, 1, { right: true });
    expect(now.blue - now.gone).toBeCloseTo(was - 1, 1);
    go(WIPED + 0.1, 1, { right: true });
    expect(now.blue - now.gone).toBeCloseTo(0, 9);
  });
  it('has its cams go the way that what drives them does: the red one with the spring, and the blue as its wheel is wanted', () => {
    expect(run(level()).now.ways).toEqual([-1, -1]);
    expect(run(made(PLAN, [-1, 1])).now.ways).toEqual([-1, 1]);
    expect(turnedBy(0.25, 1)).toBeCloseTo(TURN / 4, 9);
    expect(turnedBy(3.25, -1)).toBeCloseTo(-TURN / 4, 9);
    expect(turnedBy(-0.25, 1)).toBeCloseTo((TURN * 3) / 4, 9);
  });
  it('has nothing to be wiped as a level is opened, and begins at once', () => {
    const { now, go } = run(level());
    go(0.5, 0);
    expect(now.felt).toBe(1);
    expect(seen(now).length).toBeGreaterThan(3);
  });
  it('stands with a locked train, and goes on from there', () => {
    const { now, go } = run(level());
    go(2, 1.5);
    const was = [now.gone, seen(now).length];
    go(2, 0, { still: true });
    expect([now.gone, seen(now).length]).toEqual(was);
    go(0.5, 1.5);
    expect(seen(now).length).toBeGreaterThan(was[1]);
  });
  it('is finished once and heard once, and goes on over the picture with nothing added to it', () => {
    const { now, go } = run(level());
    go(1, 0.5);
    expect(now.finished).toBe(-1);
    expect(go(WIPED + ROUND * 0.8, 1, { right: true })).toBe(0);
    expect(now.done).toBeGreaterThan(0.6);
    expect(now.done).toBeLessThan(1);
    expect(go(ROUND, 1, { right: true })).toBe(1);
    const count = seen(now).length;
    expect(go(ROUND * 3, 1, { right: true })).toBe(0);
    expect(seen(now).length).toBe(count);
    expect(count).toBeLessThan(now.marks.most);
    expect(now.off).toBeLessThan(1e-9);
    expect(now.finished).toBeGreaterThan(ROUND * 3);
    // a wheel is taken off, and it is all to do again
    go(WIPED + 0.1, 0);
    expect([now.done, now.finished]).toEqual([0, -1]);
  });
  it('is all there at once on a plate that is found right, with no felt over it, and is not heard for it', () => {
    const { now, go } = run(level());
    expect(go(DT, 1, { right: true, found: true })).toBe(0);
    expect([now.done, now.finished, now.felt]).toEqual([1, Infinity, 1]);
    expect(Math.max(...offs(now))).toBeLessThan(0.2);
    expect(seen(now).length).toBeGreaterThan(200);
    expect(go(ROUND, 1, { right: true, found: true })).toBe(0);
  });
  it('has the blue cam come round to its place while the felt is out, by the nearest way and not in a jump', () => {
    const { now, go } = run(level());
    go(3.3, 0.5);
    let was = now.blue - now.gone;
    expect(Math.abs(was - Math.round(was))).toBeGreaterThan(0.05);
    const first = was;
    for (let i = 0; i < Math.ceil(WIPED / DT) + 2; i++) {
      go(DT, 1, { right: true });
      const is = now.blue - now.gone;
      expect(Math.abs(is - was)).toBeLessThan(0.05);
      was = is;
    }
    expect(Math.abs(was - Math.round(was))).toBeLessThan(1e-9);
    expect(Math.abs(was - first)).toBeLessThanOrEqual(0.5);
  });
});

describe('how like the picture what another speed draws is', LONG, () => {
  // a test to each picture: with every line of it counted, as the mutation gate does first, all four together take a minute
  it.each(PICTURES)(
    'is all of a %s for the right speed, and no more than most of it for any other, from the worst moment there is',
    (picture) => {
      const level = made({ ...PLAN, picture });
      expect(resembles(level, 1)).toBe(1);
      for (const k of [0, 0.5, 2, -1, -2, -0.5, 1.5, 3, 1 / 3])
        expect(resembles(level, k), `${picture} at ${k}`).toBeLessThan(0.7);
    },
  );
  it('is more on a smaller slate, where a line of chalk covers more of the picture', () => {
    const at = (scale: number) => resembles(made({ ...PLAN, scale }), -1);
    expect(at(0.6)).toBeGreaterThan(at(1));
    expect(at(1)).toBeGreaterThan(at(1.6));
  });
  it('goes by how the speed is to the one that is wanted, whichever way that is', () => {
    const [to, fro] = [made(PLAN, [1, 1]), made(PLAN, [-1, 1])];
    expect(resembles(fro, -1)).toBe(1);
    expect(resembles(fro, 1)).toBe(resembles(to, -1));
    expect(resembles(fro, 1)).toBeLessThan(0.7);
    const half = made({ ...PLAN, up: { ...UP, chain: [24, 10] } }, [1, 2]);
    expect(resembles(half, 0.5)).toBe(1);
    expect(resembles(half, 1)).toBe(resembles(to, 2));
  });
  it('is little for a wheel that stands, though all that is drawn may be on what is painted', () => {
    expect(resembles(made(PLAN), 0)).toBeLessThan(0.3);
    expect(resembles(made(PLAN), 0)).toBeGreaterThan(0.05);
  });
});

const KINDS: readonly PictureKind[] = PICTURES;
it('has twenty-four pictures, and none twice', () => expect(new Set(KINDS).size).toBe(24));
