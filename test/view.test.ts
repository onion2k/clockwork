/** The eye, and what a point of the screen is on the plate. */
import { describe, expect, it } from 'vitest';
import {
  across,
  between,
  eyeFor,
  holeAt,
  inFront,
  PLATE,
  pointAt,
  seenAt,
  TRAY,
  DIAL_Z,
  HELD_Z,
  THICK,
  TIER_Z,
  TOP_Z,
} from '../src/view';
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
    expect(gap.height).toBeGreaterThan(0.02);
    expect(gap.middle - gap.height / 2).toBeCloseTo(plate.bottom, 3);
    expect(gap.middle + gap.height / 2).toBeCloseTo(tray.top, 3);
  });
});
