/** What whoever is watching makes of a story in four parts: glad of it, startled by the third, laughing at the last, and sorry where it cannot be made out. */
import { describe, expect, it } from 'vitest';
import type { HaltKind } from '../src/level';
import { AFTER, moodOf, MOMENT, partOf, PARTS, sinceOf } from '../src/story';
import { Bench } from './halting';

it('comes round again after four parts, whichever way it is run', () => {
  expect(PARTS).toBe(4);
  expect([-5, -4, -1, 0, 3, 4, 9].map(partOf)).toEqual([3, 0, 3, 0, 3, 0, 1]);
});

describe.each(['show', 'theatre'] as const satisfies readonly HaltKind[])('at a %s', (kind) => {
  const speed = kind === 'show' ? 0.5 : 1;

  it('they are glad before there has been anything to see', () => {
    expect(moodOf(new Bench(2, 1, kind).halt)).toBe('glad');
  });

  it('they start at every third part and at no other, laugh at every fourth, and are never sorry, where each part stands', () => {
    const bench = new Bench(2, 1, kind),
      seen = new Map<number, Set<string>>();
    bench.run(6, speed, 2, { right: true });
    let started = 0,
      was = '';
    bench.run(8, speed, 2, {
      right: true,
      each: (halt) => {
        const mood = moodOf(halt),
          part = partOf(halt.last.which);
        seen.set(part, (seen.get(part) ?? new Set()).add(mood));
        // and at once, while it is there to be started at
        if (part === MOMENT && sinceOf(halt) > 0.15) expect(mood).toBe('startled');
        if (mood === 'startled' && was !== 'startled') started++;
        was = mood;
      },
    });
    expect([...seen.get(0)!, ...seen.get(MOMENT - 1)!]).toEqual(['glad', 'glad']);
    // it has to be seen before there is anything to start at
    expect([...seen.get(MOMENT)!]).toEqual(['glad', 'startled']);
    expect([...seen.get(AFTER)!]).toEqual(['laughing']);
    expect(started).toBe(4);
  });

  it('they are sorry all the while where it never waits, and glad of it again once it does', () => {
    const bench = new Bench(2, 1, kind);
    bench.run(4, speed, 0);
    let sorry = 0,
      other = 0;
    bench.run(6, speed, 0, {
      each: (halt) => {
        // but for the moment that a part has only just come on
        if (moodOf(halt) === 'sorry') sorry++;
        else other++;
      },
    });
    expect(other / (sorry + other)).toBeLessThan(0.05);
    bench.run(6, speed, 2, { right: true });
    bench.run(4, speed, 2, { right: true, each: (halt) => expect(moodOf(halt)).not.toBe('sorry') });
  });

  it('the time since a part came on goes from nought to one, and begins again as the next does', () => {
    const bench = new Bench(2, 1, kind);
    bench.run(6, speed, 2, { right: true });
    let was = sinceOf(bench.halt),
      which = bench.halt.last.which,
      parts = 0;
    bench.run(6, speed, 2, {
      right: true,
      each: (halt) => {
        const now = sinceOf(halt);
        expect(now).toBeGreaterThanOrEqual(0);
        expect(now).toBeLessThan(1);
        if (now < was) parts++;
        if (halt.last.which !== which) expect(now).toBeLessThan(0.05);
        ({ which } = halt.last);
        was = now;
      },
    });
    expect(parts).toBe(12);
  });
});
