/** What a slower machine gives up, and when it does. */
import { describe, expect, it } from 'vitest';
import { Ladder, READINGS, RUNGS, SLOW_MS } from '../src/rungs';

const times = (ladder: Ladder, ms: number, n: number) => {
  let steps = 0;
  for (let i = 0; i < n; i++) if (ladder.took(ms)) steps++;
  return steps;
};

describe('the ladder', () => {
  it('starts with everything, and each rung down draws less than the one above', () => {
    expect(new Ladder().rung).toBe(RUNGS[0]);
    expect(RUNGS[0]).toEqual({ scale: 2, occlusion: true, air: true });
    // the steam and the dust go with the soft dark in the corners, which is a sharper picture before a richer one
    expect(RUNGS.map(({ occlusion, air }) => [occlusion, air])).toEqual([
      [true, true],
      [true, true],
      [false, false],
      [false, false],
    ]);
    for (let i = 1; i < RUNGS.length; i++) {
      const [above, below] = [RUNGS[i - 1], RUNGS[i]];
      expect(below.scale <= above.scale && Number(below.occlusion) <= Number(above.occlusion)).toBe(true);
      expect(Number(below.air) <= Number(above.air)).toBe(true);
      expect(below).not.toEqual(above);
    }
    // never coarser than the screen's own points, which is where lines begin to break up
    expect(Math.min(...RUNGS.map((r) => r.scale))).toBe(1);
  });

  it('stays where it is while frames are quick enough, however many there are', () => {
    const ladder = new Ladder();
    expect(times(ladder, SLOW_MS, READINGS * 20)).toBe(0);
    expect(ladder.rung).toBe(RUNGS[0]);
  });

  it('goes down one rung once a run of readings is slow, and looks again before the next', () => {
    const ladder = new Ladder();
    expect(times(ladder, SLOW_MS + 1, READINGS - 1)).toBe(0);
    expect(ladder.took(SLOW_MS + 1)).toBe(true);
    expect(ladder.rung).toBe(RUNGS[1]);
    expect(times(ladder, SLOW_MS + 1, READINGS - 1)).toBe(0);
    expect(ladder.took(SLOW_MS + 1)).toBe(true);
    expect(ladder.rung).toBe(RUNGS[2]);
  });

  it('is not moved by a few slow frames among quick ones', () => {
    const ladder = new Ladder();
    // less than half of every run: a call coming in, a tab opened, another program at work for a moment
    for (let i = 0; i < READINGS * 10; i++) ladder.took(i % 5 < 2 ? 90 : 4);
    expect(ladder.rung).toBe(RUNGS[0]);
  });

  it('stops at the last rung, and never climbs back', () => {
    const ladder = new Ladder();
    expect(times(ladder, 200, READINGS * 30)).toBe(RUNGS.length - 1);
    expect(ladder.rung).toBe(RUNGS.at(-1));
    // what is quick there may be slow above, and a picture that comes and goes is worse than a plain one
    expect(times(ladder, 1, READINGS * 30)).toBe(0);
    expect(ladder.rung).toBe(RUNGS.at(-1));
  });
});
