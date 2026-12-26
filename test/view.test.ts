/** The eye, and what a point of the screen is on the plate. */
import { Camera } from 'artshape-render/gpu/camera';
import { describe, expect, it } from 'vitest';
import {
  across,
  between,
  EASEL,
  eyeFor,
  eyesFor,
  holeAt,
  inFront,
  leaned,
  PLATE,
  pointAt,
  seenAt,
  slid,
  TRAY,
  DIAL_Z,
  HELD_Z,
  THICK,
  TIER_Z,
  TOP_Z,
} from '../src/view';
import type { Eye } from '../src/view';
import { level } from './plates';

const PHONE = eyeFor(390, 844),
  DESKTOP = eyeFor(1280, 800);

describe('the eye', () => {
  it('sees all of the plate and the tray, whichever way round the screen is', () => {
    for (const eye of [PHONE, DESKTOP, eyeFor(320, 568), eyeFor(844, 390), eyeFor(768, 1024)])
      for (const { x, y, w, h } of [PLATE, TRAY])
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const [u, v] = seenAt(eye, x + (i * w) / 2, y + (j * h) / 2);
          expect(Math.min(u, v, 1 - u, 1 - v)).toBeGreaterThan(0);
        }
  });

  it('finds the point of the plate that is seen where a finger is, at any height', () => {
    for (const eye of [PHONE, DESKTOP])
      for (const [x, y, z] of [
        [0, 0, 0],
        [-41, 70, 13],
        [38, -60, 0],
      ]) {
        const [u, v] = seenAt(eye, x, y, z),
          [px, py] = pointAt(eye, u, v, z);
        expect(px).toBeCloseTo(x, 6);
        expect(py).toBeCloseTo(y, 6);
      }
  });

  it('looks from straight below the middle, at what it says it looks at', () => {
    for (const eye of [PHONE, DESKTOP]) {
      const [x, y] = pointAt(eye, 0.5, 0.5);
      expect(x).toBeCloseTo(eye.target[0], 9);
      expect(y).toBeCloseTo(eye.target[1], 6);
      // tilted, so that the wheels are seen to stand up, and by no more than leaves them round
      const tilt = Math.atan2(eye.target[1] - eye.position[1], eye.position[2]);
      expect((tilt * 180) / Math.PI).toBeCloseTo(17, 6);
    }
  });

  it('has right to the right and up the plate up the screen', () => {
    const [u, v] = seenAt(PHONE, 0, 0);
    expect(seenAt(PHONE, 10, 0)[0]).toBeGreaterThan(u);
    expect(seenAt(PHONE, 0, 10)[1]).toBeLessThan(v);
    // and what stands out of the plate is seen further up the screen, since it is looked at from below
    expect(seenAt(PHONE, 0, 0, 10)[1]).toBeLessThan(v);
  });

  it('draws a thing nearer the eye exactly over what it is there to mark, and as large', () => {
    const p = inFront(PHONE, 30, 50, 5, 20);
    const [u, v] = seenAt(PHONE, 30, 50, 5),
      [pu, pv] = seenAt(PHONE, p.x, p.y, 20);
    expect(pu).toBeCloseTo(u, 9);
    expect(pv).toBeCloseTo(v, 9);
    // a unit across there, made smaller by k, is a unit across here
    const here = seenAt(PHONE, 31, 50, 5)[0] - u,
      there = seenAt(PHONE, p.x + p.k, p.y, 20)[0] - pu;
    expect(there).toBeCloseTo(here, 9);
  });

  it("stands a level's holes ten to a size about the middle of its plate", () => {
    const first = level('first-turn');
    expect(holeAt(first, 0)).toEqual([PLATE.x - 15, PLATE.y]);
    expect(holeAt(first, 1)).toEqual([PLATE.x + 15, PLATE.y]);
    // the middle of this one is at 2,2, and its dial at 3,4
    expect(holeAt(level('four-holes'), 1)).toEqual([PLATE.x + 10, PLATE.y + 20]);
  });
});

describe('how high things stand', () => {
  it('puts each thing over the last: the tiers, a dial’s face, what is seen over all, and the wheel in the hand', () => {
    const order = [TIER_Z[0] + THICK / 2, TIER_Z[1] + THICK / 2, DIAL_Z, TOP_Z, HELD_Z];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // the upper tier clears a wheel below it
    expect(TIER_Z[1] - THICK / 2).toBeGreaterThan(TIER_Z[0] + THICK / 2);
  });
});

describe('room kept clear at the top and foot for the page’s buttons', () => {
  const box = (eye: ReturnType<typeof eyeFor>) => ({ plate: across(eye, PLATE), tray: across(eye, TRAY) });

  it('stands the eye back until the plate and the tray are clear of both', () => {
    for (const [w, h] of [
      [320, 568],
      [768, 1024],
      [390, 664],
    ]) {
      const top = 72 / h,
        bottom = 80 / h;
      const { plate, tray } = box(eyeFor(w, h, top, bottom));
      expect(plate.top, `${w}x${h}`).toBeGreaterThanOrEqual(top - 1e-6);
      expect(tray.bottom, `${w}x${h}`).toBeLessThanOrEqual(1 - bottom + 1e-6);
      // and no further than it has to be
      expect(Math.min(plate.top - top, 1 - bottom - tray.bottom), `${w}x${h}`).toBeLessThan(1e-6);
    }
  });

  it('clears the top alone or the foot alone by just as much', () => {
    expect(box(eyeFor(390, 664, 0.2, 0)).plate.top).toBeCloseTo(0.2, 6);
    expect(box(eyeFor(390, 664, 0, 0.2)).tray.bottom).toBeCloseTo(0.8, 6);
  });

  it('does not move the eye where there is room already', () => {
    expect(eyeFor(390, 844, 74 / 844, 74 / 844)).toEqual(eyeFor(390, 844));
    expect(eyeFor(1280, 800, 0, 0)).toEqual(eyeFor(1280, 800));
  });
});

describe('where a piece lies on the screen', () => {
  it('is the box round its four corners', () => {
    for (const eye of [PHONE, DESKTOP])
      for (const piece of [PLATE, TRAY]) {
        const { x, y, w, h } = piece;
        const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => seenAt(eye, x + (i * w) / 2, y + (j * h) / 2)));
        const us = corners.map(([u]) => u),
          vs = corners.map(([, v]) => v);
        const box = across(eye, piece);
        expect(box.left).toBeCloseTo(Math.min(...us), 9);
        expect(box.right).toBeCloseTo(Math.max(...us), 9);
        expect(box.top).toBeCloseTo(Math.min(...vs), 9);
        expect(box.bottom).toBeCloseTo(Math.max(...vs), 9);
      }
  });
});

describe('the gap between the plate and the tray', () => {
  it('has its middle and height on the screen', () => {
    const eye = eyeFor(390, 844);
    const gap = between(eye);
    const plate = across(eye, PLATE),
      tray = across(eye, TRAY);
    // the words stand there, over the middle of the plate and not of the screen
    expect(gap.across).toBeCloseTo((plate.left + plate.right) / 2, 9);
    expect(gap.across).toBeGreaterThan(plate.left);
    expect(gap.across).toBeLessThan(plate.right);
    expect(gap.height).toBeGreaterThan(0.02);
    expect(gap.middle - gap.height / 2).toBeCloseTo(plate.bottom, 3);
    expect(gap.middle + gap.height / 2).toBeCloseTo(tray.top, 3);
  });
});

/** Whether all of a piece is on the screen, and off it altogether. */
const onScreen = (eye: Eye, piece: { x: number; y: number; w: number; h: number }) => {
  const { left, top, right, bottom } = across(eye, piece);
  // a tablet held upright has the edge of the other at the side of it
  return { all: Math.min(left, top, 1 - right, 1 - bottom) > 0, none: left > 0.97 || right < 0.03 };
};

describe('the easel beside the plate', () => {
  it('is what is seen from one of two places on a phone, and the plate from the other', () => {
    for (const [w, h] of [
      [390, 844],
      [320, 568],
      [768, 1024],
    ]) {
      const { plate, easel, both } = eyesFor(w, h, true);
      expect(both).toBe(false);
      expect(onScreen(plate, PLATE).all).toBe(true);
      expect(onScreen(plate, TRAY).all).toBe(true);
      expect(onScreen(plate, EASEL).none).toBe(true);
      expect(onScreen(easel, EASEL).all).toBe(true);
      expect(onScreen(easel, PLATE).none).toBe(true);
    }
  });

  it('is seen from where the plate is, as large, on a screen with room for the two and for what stands beside them', () => {
    for (const [w, h, side] of [
      [1280, 800, 150],
      [844, 390, 150],
      [1920, 1080, 180],
    ]) {
      const { plate, easel, both } = eyesFor(w, h, true, 0, 0, side / w),
        alone = eyeFor(w, h);
      expect(both).toBe(true);
      expect(easel).toBe(plate);
      expect(plate.position[2]).toBe(alone.position[2]);
      const from = across(plate, PLATE),
        to = across(plate, EASEL);
      expect(from.left).toBeGreaterThan(side / w);
      expect(to.right).toBeLessThan(1 - side / w);
      // as far in from the one side as from the other
      expect(from.left).toBeCloseTo(1 - to.right, 2);
    }
  });

  it('is seen with the plate from a little further back where that is all it wants, and no more than a little', () => {
    const alone = eyeFor(1024, 768).position[2],
      { plate, both } = eyesFor(1024, 768, true, 0, 0, 0.13);
    expect(both).toBe(true);
    expect(plate.position[2]).toBeGreaterThan(alone * 1.1);
    expect(plate.position[2]).toBeLessThan(alone * 1.2);
    expect(across(plate, PLATE).left).toBeGreaterThan(0.13);
    expect(eyesFor(1024, 768, true, 0, 0, 0.16).both).toBe(false);
    expect(eyesFor(960, 800, true, 0, 0, 0.13).both).toBe(false);
  });

  it('changes nothing of a level that has none', () => {
    for (const [w, h] of [
      [390, 844],
      [1280, 800],
    ]) {
      const { plate, easel, both } = eyesFor(w, h, false, 0.1, 0.1);
      expect(both).toBe(false);
      expect(easel).toBe(plate);
      expect(plate).toEqual(eyeFor(w, h, 0.1, 0.1));
    }
  });

  it('is slid to with nothing turned or drawn nearer on the way, so that a finger is read by the same sums all along it', () => {
    const { plate, easel } = eyesFor(390, 844, true),
      eye = eyeFor(1, 1);
    expect(slid(eye, plate, easel, 0)).toEqual(plate);
    expect(slid(eye, plate, easel, 1)).toEqual(easel);
    slid(eye, plate, easel, 0.25);
    expect(eye.position[0]).toBeCloseTo(PLATE.x + (EASEL.x - PLATE.x) * 0.25);
    expect(eye.position[2]).toBe(plate.position[2]);
    for (const k of [0, 1, 2]) expect(eye.target[k] - eye.position[k]).toBeCloseTo(plate.target[k] - plate.position[k]);
    const at = pointAt(eye, 0.3, 0.6, 4),
      [u, v] = seenAt(eye, ...at, 4);
    expect(u).toBeCloseTo(0.3);
    expect(v).toBeCloseTo(0.6);
  });
});

describe('the eye gone round to a side', () => {
  const LEANS: [side: number, up: number][] = [
    [0, 0],
    [0.43, 0],
    [-0.43, 0.26],
    [0.3, -0.26],
    [0, -0.26],
    [-0.1, 0.26],
  ];
  /** Another eye that is where this one is, to be moved. */
  const copy = (eye: Eye): Eye => ({ ...eye, position: [...eye.position], target: [...eye.target] });
  const RESTS = [PHONE, DESKTOP, eyesFor(270, 600, true).easel];
  const all = RESTS.flatMap((rest) => LEANS.map((lean) => ({ rest, lean, eye: leaned(copy(rest), ...lean) })));

  it('looks at the same place from as far off', () => {
    for (const { rest, eye } of all) {
      expect(eye.target).toEqual(rest.target);
      const far = (e: Eye) => Math.hypot(...[0, 1, 2].map((k) => e.position[k] - e.target[k]));
      expect(far(eye)).toBeCloseTo(far(rest), 6);
      const [u, v] = seenAt(eye, ...(eye.target as [number, number, number]));
      expect(u).toBeCloseTo(0.5, 9);
      expect(v).toBeCloseTo(0.5, 9);
    }
  });

  it('is where it was with no lean, and goes to the right and toward the foot with one', () => {
    const at = leaned(copy(PHONE), 0, 0);
    // it keeps as far off, whatever height it looks at
    const high: Eye = { ...copy(PHONE), target: [PHONE.target[0], PHONE.target[1], 9] },
      off = ({ position: p, target: t }: Eye) => Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]),
      was = off(high);
    expect(off(leaned(high, 0.3, 0.1))).toBeCloseTo(was, 9);
    at.position.forEach((n, k) => expect(n).toBeCloseTo(PHONE.position[k], 9));
    expect(at.roll).toBeCloseTo(0, 9);
    expect(leaned(copy(PHONE), 0.3, 0).position[0]).toBeGreaterThan(PHONE.position[0] + 10);
    expect(leaned(copy(PHONE), 0, 0.2).position[1]).toBeLessThan(PHONE.position[1] - 10);
  });

  it('finds what is under a finger as well as from the front, at any height', () => {
    for (const { eye } of all)
      for (const [x, y, z] of [
        [0, 0, 0],
        [-41, 70, 13],
        [38, -60, 21],
      ]) {
        const [u, v] = seenAt(eye, x, y, z),
          [px, py] = pointAt(eye, u, v, z);
        expect(px).toBeCloseTo(x, 6);
        expect(py).toBeCloseTo(y, 6);
      }
  });

  it('has up the plate up the screen still, and does not turn the plate about on it', () => {
    for (const { eye } of all) {
      const [x, y] = eye.target,
        [u0, v0] = seenAt(eye, x, y - 10),
        [u1, v1] = seenAt(eye, x, y + 10);
      expect(v1).toBeLessThan(v0);
      expect(Math.abs(u1 - u0) * eye.aspect).toBeLessThan(0.35 * (v0 - v1));
    }
  });

  it('is what the renderer draws: a point is seen where its camera has it', () => {
    for (const { eye } of all) {
      const camera = new Camera();
      Object.assign(camera, { ...eye, position: [...eye.position], target: [...eye.target], near: 40, far: 1500 });
      camera.update();
      const m = camera.viewProjection;
      for (const [x, y, z] of [
        [0, 0, 0],
        [-41, 70, 13],
        [38, -60, 21],
        [20, 30, -25],
      ]) {
        const at = (r: number) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r],
          [u, v] = seenAt(eye, x, y, z);
        // the camera keeps its figures short, so this is as near as they are
        expect(u).toBeCloseTo((at(0) / at(3) + 1) / 2, 4);
        expect(v).toBeCloseTo((1 - at(1) / at(3)) / 2, 4);
      }
    }
  });

  it('keeps the whole of the plate on the screen, as far as it goes', () => {
    for (const eye of [eyeFor(270, 600), PHONE, DESKTOP])
      for (const side of [-1, 1])
        for (const up of [-1, 1]) {
          const at = leaned(copy(eye), (side * 25 * Math.PI) / 180, (up * 15 * Math.PI) / 180);
          for (const [i, j] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            const [u, v] = seenAt(at, PLATE.x + (i * PLATE.w) / 2, PLATE.y + (j * PLATE.h) / 2);
            expect(Math.min(u, v, 1 - u, 1 - v)).toBeGreaterThan(-0.005);
          }
        }
  });
});
