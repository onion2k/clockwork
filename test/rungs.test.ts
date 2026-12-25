/** What a slower machine gives up, when it does, and when it gets it back. */
import { describe, expect, it } from 'vitest';
import { FRAMES, HELD, Ladder, LATE_MS, RUNGS, SETTLE, SLOW_MS } from '../src/rungs';

const SIXTY = 1000 / 60,
  THIRTY = 1000 / 30;
/** One look at the frames: those let go by after a change, and the run that is judged. */
const RUN = SETTLE + FRAMES;

/** So many frames, each shown so long after the last and taking the GPU so long, which may go by the rung; the rungs it went to. */
function play(ladder: Ladder, gap: number | ((rung: number) => number), took: number, frames: number) {
  const went: number[] = [];
  for (let i = 0; i < frames; i++) {
    if (i % 10 === 0) ladder.took(took);
    if (ladder.shown(typeof gap === 'number' ? gap : gap(RUNGS.indexOf(ladder.rung))))
      went.push(RUNGS.indexOf(ladder.rung));
  }
  return went;
}

describe('the rungs', () => {
  it('begin with everything, and each draws less than the one above', () => {
    expect(new Ladder().rung).toBe(RUNGS[0]);
    expect(RUNGS[0]).toEqual({ scale: 2, occlusion: true, air: true });
    for (let i = 1; i < RUNGS.length; i++) {
      const [above, below] = [RUNGS[i - 1], RUNGS[i]];
      expect(below.scale <= above.scale && Number(below.occlusion) <= Number(above.occlusion)).toBe(true);
      expect(Number(below.air) <= Number(above.air)).toBe(true);
      expect(below).not.toEqual(above);
    }
  });

  it('give up what is hardly missed before any of the sharpness, and never much of that', () => {
    const [, first] = RUNGS;
    expect(first).toEqual({ scale: 2, occlusion: false, air: false });
    // at one pixel to a point a phone's screen has a smear on it where the marks of the lathe should be
    expect(Math.min(...RUNGS.map((r) => r.scale))).toBe(1.5);
  });
});

describe('the ladder', () => {
  it('stays where it is while frames are shown in good time, however long the GPU is said to take', () => {
    // a phone's word that a frame is done waits for its screen, and is late whatever was drawn
    const ladder = new Ladder();
    expect(play(ladder, SIXTY, 25, RUN * 20)).toEqual([]);
    expect(ladder.rung).toBe(RUNGS[0]);
    expect(play(new Ladder(), LATE_MS, 25, RUN * 20)).toEqual([]);
  });

  it('stays where it is while the GPU is quick, however seldom a frame is shown', () => {
    // a phone saving its battery shows thirty a second whatever they cost
    const ladder = new Ladder();
    expect(play(ladder, THIRTY, SLOW_MS, RUN * 20)).toEqual([]);
    expect(ladder.rung).toBe(RUNGS[0]);
  });

  it('goes down a rung once a run of frames is late and the GPU slow, and no further than makes them good', () => {
    const ladder = new Ladder();
    const gap = (rung: number) => [40, SIXTY, SIXTY][rung];
    expect(play(ladder, gap, 25, RUN - 1)).toEqual([]);
    expect(play(ladder, gap, 25, 1)).toEqual([1]);
    expect(play(ladder, gap, 25, RUN * 20)).toEqual([]);
    expect(ladder.rung).toBe(RUNGS[1]);
  });

  it('goes to the last where each is quicker than the one before and none is quick, and stays there', () => {
    const ladder = new Ladder();
    expect(play(ladder, (rung) => [48, 36, 28][rung], 25, RUN * 30)).toEqual([1, 2]);
    expect(ladder.rung).toBe(RUNGS.at(-1));
  });

  it('takes back all it gave up where giving it up made nothing quicker, and does not try again', () => {
    const ladder = new Ladder();
    expect(play(ladder, THIRTY, 25, RUN * 3)).toEqual([1, 2, 0]);
    expect(play(ladder, THIRTY, 25, RUN * 30)).toEqual([]);
    expect(ladder.rung).toBe(RUNGS[0]);
  });

  it('takes back only what made nothing quicker', () => {
    // the first rung was the whole of the gain
    const ladder = new Ladder();
    expect(play(ladder, (rung) => [45, 30, 29][rung], 25, RUN * 10)).toEqual([1, 2, 1]);
    // and the last is kept where it is worth having
    const other = new Ladder();
    expect(play(other, (rung) => [45, 45, 38][rung], 25, RUN * 10)).toEqual([1, 2]);
  });

  it('does not go back above a rung that was once quick enough, for one that was not', () => {
    // it finds its rung, and then the phone grows hot: how it was before says nothing of how it would be now
    const ladder = new Ladder();
    expect(play(ladder, (rung) => [24, SIXTY, SIXTY][rung], 25, RUN * 3)).toEqual([1]);
    expect(play(ladder, 45, 25, RUN * 10)).toEqual([2, 1]);
  });

  it('is not moved by a few late frames among quick ones, nor by one that was very late', () => {
    // a call coming in, a tab opened, another program at work for a moment
    const ladder = new Ladder();
    for (let i = 0; i < RUN * 20; i++) {
      if (i % 10 === 0) ladder.took(25);
      expect(ladder.shown(i % 40 === 0 ? 90 : i % 97 === 0 ? 60_000 : SIXTY)).toBe(false);
    }
    expect(ladder.rung).toBe(RUNGS[0]);
    expect(HELD).toBeLessThan(100);
  });

  it('lets the first frames go by, and those after a change: they are late for reasons of their own', () => {
    const ladder = new Ladder();
    for (let i = 0; i < SETTLE; i++) expect(ladder.shown(400)).toBe(false);
    expect(play(ladder, SIXTY, 25, RUN * 5)).toEqual([]);
    expect(ladder.rung).toBe(RUNGS[0]);
    // the picture made again at another size is not held against the size
    const other = new Ladder();
    expect(play(other, 40, 25, RUN)).toEqual([1]);
    expect(play(other, 400, 25, SETTLE)).toEqual([]);
    expect(play(other, SIXTY, 25, FRAMES)).toEqual([]);
    expect(play(other, 40, 25, FRAMES - 1)).toEqual([]);
    expect(play(other, 40, 25, 1)).toEqual([2]);
  });

  it('judges by most of what the GPU says in a run, and by nothing where it has said nothing', () => {
    const says = (readings: number[]) => {
      const ladder = new Ladder();
      for (let i = 0; i < SETTLE; i++) ladder.shown(40);
      for (const ms of readings) ladder.took(ms);
      let went = false;
      for (let i = 0; i < FRAMES; i++) went = ladder.shown(40) || went;
      return went;
    };
    expect(says([])).toBe(false);
    expect(says([SLOW_MS, SLOW_MS, 90])).toBe(false);
    expect(says([SLOW_MS + 1, SLOW_MS])).toBe(false);
    expect(says([SLOW_MS + 1, SLOW_MS + 1, 2])).toBe(true);
  });
});
