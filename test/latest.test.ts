/** What the page's button shows of three who keep time: the last thing that each of the other two did, by its own colour or by none. */
import { describe, expect, it } from 'vitest';
import { drawKept } from '../src/latest';
import { TRIOS } from '../src/level';
import type { Struck } from '../src/trio';

/** A canvas that keeps what was painted on it: in which colour, how faintly, and how far from the middle. */
function canvas() {
  const painted: { colour: string; faint: number; side: number }[] = [];
  let side = 0,
    faint = 1;
  const done = (colour: unknown) => painted.push({ colour: String(colour), faint, side });
  const to = {
    fillStyle: '',
    strokeStyle: '',
    get globalAlpha() {
      return faint;
    },
    set globalAlpha(to: number) {
      faint = to;
    },
    save: () => undefined,
    restore: () => {
      side = 0;
      faint = 1;
    },
    translate: (x: number) => (side = Math.sign(x)),
    fill: () => done(to.fillStyle),
    stroke: () => done(to.strokeStyle),
  };
  return {
    painted,
    // whatever else is asked of it is done and not kept
    to: new Proxy(to, {
      get: (of, key) => (key in of ? of[key as keyof typeof of] : () => undefined),
    }) as unknown as CanvasRenderingContext2D,
  };
}
const drawn = (kind: (typeof TRIOS)[number], made: [Struck, Struck]) => {
  const { to, painted } = canvas();
  drawKept(to, kind, made);
  return [-1, 1].map((side) => painted.filter((p) => p.side === side));
};
/** The blue wheel's and the yellow's, from the left. */
const OWN = ['#3f78d8', '#f0b429'];

describe.each(TRIOS)('the button of the %s', (kind) => {
  it('has the blue wheel’s at the left and the yellow one’s at the right, each in its own colour', () => {
    drawn(kind, [1, 1]).forEach((side, i) => {
      expect(side.map(({ colour }) => colour)).toContain(OWN[i]);
      expect(side.map(({ colour }) => colour)).not.toContain(OWN[1 - i]);
      expect(side.every(({ faint }) => faint === 1)).toBe(true);
    });
  });

  it('has what is wrong in another picture and mostly in grey, whichever of the two it is, and the other as it was', () => {
    const right = drawn(kind, [1, 1]);
    for (const i of [0, 1]) {
      const both = drawn(kind, i ? [1, -1] : [-1, 1]);
      expect(both[i]).not.toEqual(right[i]);
      expect(both[i].some(({ colour }) => colour === '#97939b')).toBe(true);
      expect(both[1 - i]).toEqual(right[1 - i]);
    }
  });

  it('has them faint until something has been done', () => {
    const [blue, yellow] = drawn(kind, [0, 1]);
    expect(blue.length).toBeGreaterThan(0);
    expect(blue.every(({ faint }) => faint < 0.5)).toBe(true);
    expect(yellow.every(({ faint }) => faint === 1)).toBe(true);
  });
});
