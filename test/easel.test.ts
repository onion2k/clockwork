/** A drawing on its own easel beside the plate: nothing of it is let into the plate, and all of it is on what it stands on. */
import { describe, expect, it } from 'vitest';
import { halves, readLevel, SLATE as SIZE, type Level, type SlatePlan } from '../src/level';
import { EASEL_ROOM } from '../src/room';
import { amiss, reach, seat } from '../src/seat';
import { EASEL, holeAt, PLATE } from '../src/view';
import { inWell } from '../src/well';
import { beyond } from '../src/window';

const flower = { chain: [36, 12], arm: [15, 10], toward: 60, out: 14.3, pens: [{ swing: 9.1, dye: 'white' }] };
const SLATE = {
  kind: 'slate',
  scale: 1.3,
  easel: true,
  spring: [36, 10],
  rim: { teeth: 18, toward: 275, by: 0 },
  sponge: 160,
  cranks: [flower],
};
const PICTURE = {
  kind: 'draughtsman',
  scale: 1.25,
  easel: true,
  picture: 'cat',
  dye: 'lemon',
  across: { from: 1, long: -62, short: 6.5, bent: 350, off: -10, chain: [10, 12] },
  up: { from: 1, long: -55, short: 7.5, bent: 235, off: 15, chain: [10, 12] },
};
/** A plate of the test's own that is full from side to side, where nothing could be let into it. */
const made = (rig: object, middle: [number, number] = [3, 3]): Level =>
  readLevel({
    id: 'an-easel',
    name: 'An easel',
    holes: [
      [0, 0],
      [3, 0],
      [6, 0],
      [0, 3],
      [6, 3],
      [3, 6],
    ],
    dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    middle,
    tray: { kind: 'parts', sizes: [1] },
    rig,
  });
const OUT = 'a wheel that turns the slate comes out from under the plate';

describe('a drawing on an easel', () => {
  it('has its middle where the easel’s is, wherever the level has its own; but a slate with rods is to the side that the up and down one’s lever ends at', () => {
    for (const middle of [
      [3, 3],
      [3, 4],
    ] as [number, number][])
      for (const [rig, over] of [
        [SLATE, 0],
        [PICTURE, 5],
        [{ ...PICTURE, up: { ...PICTURE.up, from: -1 } }, -5],
      ] as const) {
        const [[x, y]] = seat(made(rig, middle))!.middles;
        expect(x).toBeCloseTo(EASEL.x + over, 9);
        expect(y).toBeCloseTo(EASEL.y, 9);
      }
  });

  it('is all seen through one opening in the easel, within its lines, and has none in the plate', () => {
    for (const rig of [SLATE, PICTURE]) {
      const at = seat(made(rig))!,
        { x, y, w, h } = reach(at);
      expect(at.ports).toEqual([]);
      expect(Math.abs(x - EASEL.x) + w / 2).toBeLessThan(EASEL.w / 2 - 4.9);
      expect(Math.abs(y - EASEL.y) + h / 2).toBeLessThan(EASEL.h / 2 - 4.9);
      // it is as large as it is said to be: most of the way over
      expect(w / EASEL.w).toBeGreaterThan(0.71);
      for (const round of at.rounds) expect(beyond(at.window, round.x, round.y)).toBeLessThan(0);
      for (const eye of at.eyes) for (const p of [eye.from, eye.to]) expect(EASEL_ROOM.round(...p)).toBeGreaterThan(0);
    }
  });

  it('is driven by a chain from under each of the two wheels, over to where the plate has its gearing', () => {
    const level = made(SLATE),
      { under, links } = seat(level)!,
      [[bed], [crank]] = halves(level.rig!);
    expect(under.map(({ from }) => from)).toEqual([holeAt(level, 0), holeAt(level, 1)]);
    expect(under.map(({ to }) => to)).toEqual([inWell(level, bed.at), inWell(level, crank.at)]);
    for (const { from, to, teeth } of under) {
      expect(from[0]).toBeLessThan(PLATE.x + PLATE.w / 2);
      expect(to[0]).toBeGreaterThan(EASEL.x - EASEL.w / 2);
      // and neither has a wheel that comes out past the plate's edge
      expect(from[1] - (teeth[0] / 16) * 10 * links).toBeGreaterThan(PLATE.y - PLATE.h / 2);
    }
    expect(links).toBeLessThan(1);
    const onPlate = { ...level, rig: { ...(level.rig as SlatePlan), easel: false } };
    expect(seat(onPlate)!.links).toBe(1.3);
    expect(seat(onPlate)!.ports).toHaveLength(2);
  });

  it('is refused nothing for what is on the plate, and is where it would come out from under the easel or run into itself', () => {
    expect(amiss(made(SLATE))).toEqual([]);
    expect(amiss(made(PICTURE))).toEqual([]);
    // out at the side of it, and not at its head or foot, which are further off
    expect(amiss(made({ ...SLATE, rim: { teeth: 18, toward: 0, by: 90 } }))).toContain(OUT);
    expect(amiss(made({ ...SLATE, rim: { teeth: 18, toward: 270, by: 180 } }))).toEqual([]);
    expect(amiss(made({ ...SLATE, scale: (40.5 + 0.5) / SIZE.hoop })).join()).toMatch(/short of room/);
    expect(amiss(made({ ...PICTURE, across: { ...PICTURE.across, short: 26 } }))).not.toEqual([]);
    const sand = (stones: object[]) =>
      made({ ...SLATE, made: 'sand', cranks: [{ ...flower, rakes: [{ swing: 7.6, wide: 4.6 }] }], garden: { stones } });
    expect(amiss(sand([]))).toEqual([]);
    expect(amiss(sand([{ x: 19, y: 0, r: 2 }]))).toEqual([
      expect.stringMatching(/^the right rake is \d\.\d short of clearing stone 0$/),
    ]);
  });
});
