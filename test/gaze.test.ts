/** What is looked at, where a level's drawing is beside its plate: the one, the other, and the way between. */
import { describe, expect, it } from 'vitest';
import { Gaze, SHOWN_AFTER, STAYS, TAKES } from '../src/gaze';

const DT = 1 / 60;
/** One that is stepped as the page does it, with the plate wrong, or right for as long as is said. */
function run(easel = true) {
  const gaze = new Gaze();
  gaze.opened(easel);
  const go = (seconds: number, solvedFrom = -1) => {
    for (let i = 1; i <= Math.round(seconds / DT); i++) gaze.step(DT, solvedFrom < 0 ? -1 : solvedFrom + i * DT);
  };
  return { gaze, go };
}

describe('what is looked at', () => {
  it('is the plate before any level is open, and there is nowhere else', () => {
    const gaze = new Gaze();
    expect([gaze.apart, gaze.away, gaze.over, gaze.there]).toEqual([false, false, 0, true]);
    // and one that was never seen wrong is not gone over to
    gaze.opened(true);
    gaze.step(DT, SHOWN_AFTER * 2);
    expect(gaze.away).toBe(false);
  });

  it('is the plate, until the button is pressed, and then the easel, and then the plate again', () => {
    const { gaze, go } = run();
    go(3);
    expect([gaze.over, gaze.away]).toEqual([0, false]);
    gaze.turn();
    // from the moment it is pressed, for the button to say what it will do next
    expect(gaze.away).toBe(true);
    go(TAKES / 2);
    expect(gaze.over).toBeCloseTo(0.5, 1);
    go(TAKES);
    expect(gaze.over).toBe(1);
    go(5);
    expect(gaze.over).toBe(1);
    gaze.turn();
    expect(gaze.away).toBe(false);
    go(TAKES + DT);
    expect(gaze.over).toBe(0);
  });

  it('is slid to, gently at both ends, and turned back from wherever it has got to', () => {
    const { gaze, go } = run();
    gaze.turn();
    const steps = Array.from({ length: Math.round(TAKES / DT) }, () => {
      const was = gaze.over;
      go(DT);
      return gaze.over - was;
    });
    expect(Math.min(...steps)).toBeGreaterThan(0);
    const middle = steps[Math.floor(steps.length / 2)];
    expect(steps[0]).toBeLessThan(middle / 4);
    expect(steps.at(-1)).toBeLessThan(middle / 4);
    gaze.turn();
    go(TAKES * 0.4);
    const at = gaze.over;
    gaze.turn();
    go(DT);
    expect(Math.abs(gaze.over - at)).toBeLessThan(0.1);
  });

  it('is the easel by itself once the plate has come right and its light has run, once', () => {
    const { gaze, go } = run();
    go(1);
    go(SHOWN_AFTER - 2 * DT, 0);
    expect(gaze.away).toBe(false);
    go(TAKES + 3 * DT, SHOWN_AFTER - 2 * DT);
    expect(gaze.over).toBe(1);
    // and one who goes back to the plate is left there
    gaze.turn();
    go(10, SHOWN_AFTER + TAKES);
    expect(gaze.over).toBe(0);
    // until it has been wrong and come right again
    go(DT);
    go(SHOWN_AFTER + TAKES + 3 * DT, 0);
    expect(gaze.over).toBe(1);
  });

  it('stays at the plate of one that was solved before it was opened', () => {
    const { gaze, go } = run();
    go(5, 100);
    expect(gaze.over).toBe(0);
    const calm = run();
    calm.gaze.calm = true;
    calm.gaze.step(DT, Infinity);
    expect(calm.gaze.over).toBe(0);
  });

  it('is there at once where less motion is asked for, by the button and by itself', () => {
    const { gaze } = run();
    gaze.calm = true;
    gaze.turn();
    gaze.step(DT, -1);
    expect(gaze.over).toBe(1);
    gaze.turn();
    gaze.step(DT, -1);
    expect(gaze.over).toBe(0);
    gaze.step(DT, Infinity);
    expect(gaze.over).toBe(1);
  });

  it('is the plate again when something is done to that', () => {
    const { gaze, go } = run();
    gaze.back();
    expect(gaze.away).toBe(false);
    gaze.turn();
    go(TAKES + DT);
    gaze.back();
    expect(gaze.away).toBe(false);
    go(TAKES + DT);
    expect(gaze.over).toBe(0);
  });

  it('is the next level’s easel for a moment, where the last one’s was looked at, and then its plate', () => {
    const { gaze, go } = run();
    gaze.turn();
    go(TAKES + DT);
    gaze.opened(true);
    // it is not away: it is on its way back, and the button would stop it there
    expect([gaze.over, gaze.away]).toEqual([1, false]);
    go(STAYS - 2 * DT);
    expect(gaze.over).toBe(1);
    go(TAKES + 4 * DT);
    expect(gaze.over).toBe(0);
    // one that has none is its plate at once, and so is one with less motion
    gaze.turn();
    go(TAKES + DT);
    gaze.opened(false);
    expect(gaze.over).toBe(0);
    gaze.opened(true);
    gaze.turn();
    go(TAKES + DT);
    gaze.calm = true;
    gaze.opened(true);
    expect(gaze.over).toBe(0);
  });

  it('goes on from wherever it is when another level is opened, and never jumps', () => {
    for (const share of [0.2, 0.8]) {
      const { gaze, go } = run();
      gaze.turn();
      go(TAKES * share);
      const at = gaze.over;
      gaze.opened(true);
      expect(gaze.over).toBe(at);
      let most = at;
      for (let i = 0; i < (STAYS + 2 * TAKES) / DT; i++) {
        const was = gaze.over;
        go(DT);
        expect(Math.abs(gaze.over - was)).toBeLessThan(0.05);
        most = Math.max(most, gaze.over);
      }
      // it is shown if it was the most of what was seen, and if not it is left
      expect(most).toBe(share > 0.5 ? 1 : at);
      expect(gaze.over).toBe(0);
    }
  });

  it('is stopped at the easel by the button, pressed while it is still there', () => {
    const { gaze, go } = run();
    gaze.turn();
    go(TAKES + DT);
    gaze.opened(true);
    go(STAYS / 2);
    gaze.turn();
    go(STAYS * 3);
    expect([gaze.over, gaze.away]).toEqual([1, true]);
    gaze.back();
    go(TAKES + DT);
    expect(gaze.over).toBe(0);
  });

  it('is nowhere else where there is nothing beside the plate, or the two are seen together', () => {
    const none = run(false);
    none.gaze.turn();
    none.go(1);
    expect([none.gaze.apart, none.gaze.over, none.gaze.away]).toEqual([false, 0, false]);
    none.go(5, 0);
    expect(none.gaze.over).toBe(0);
    const { gaze, go } = run();
    expect(gaze.apart).toBe(true);
    gaze.together(true);
    expect(gaze.apart).toBe(false);
    gaze.turn();
    go(1);
    go(5, 0);
    expect([gaze.over, gaze.away]).toEqual([0, false]);
  });

  it('is the plate when a screen that showed both is turned to one that does not, and the easel is not looked at any more on one that does', () => {
    const { gaze, go } = run();
    gaze.turn();
    go(TAKES + DT);
    gaze.together(false);
    expect([gaze.over, gaze.away]).toEqual([1, true]);
    gaze.together(true);
    expect([gaze.over, gaze.away]).toEqual([0, false]);
    gaze.together(false);
    expect([gaze.over, gaze.away]).toEqual([0, false]);
  });

  it('has the plate to be taken hold of only when it is there, or as good as there', () => {
    const { gaze, go } = run();
    expect(gaze.there).toBe(true);
    gaze.turn();
    expect(gaze.there).toBe(false);
    go(TAKES + DT);
    expect(gaze.there).toBe(false);
    gaze.turn();
    expect(gaze.there).toBe(false);
    go(TAKES / 2);
    expect(gaze.there).toBe(false);
    go(TAKES * 0.4);
    expect(gaze.over).toBeGreaterThan(0);
    expect(gaze.there).toBe(true);
  });
});
