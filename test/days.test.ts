/** The puzzle for each day: which day a date is, which plate a day has, and which days are shown. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dayOf,
  dayOfMonth,
  daysAt,
  idOfDay,
  numberOfDay,
  readDays,
  SHOWN,
  shownAt,
  weekdayOf,
  type Stored,
} from '../src/days';
import { PLATES } from './plates';

/** A store of so many, each of the test's plates in turn, each with a name of its own for its answers to be told by. */
const store = (length: number): Stored[] =>
  Array.from({ length }, (_, i) => ({
    level: { ...PLATES[i % PLATES.length], name: `Day ${i}` },
    answers: [[{ hole: i, tier: 0, size: 1 }]],
  }));

afterEach(() => vi.unstubAllEnvs());

describe('a day’s number', () => {
  it('is nought on Monday 28 December 2026, from one midnight to the next', () => {
    expect(dayOf(new Date(2026, 11, 28, 0, 0))).toBe(0);
    expect(dayOf(new Date(2026, 11, 28, 23, 59, 59))).toBe(0);
    expect(dayOf(new Date(2026, 11, 29, 0, 0))).toBe(1);
    expect(weekdayOf(0)).toBe('Monday');
  });

  it('is nought for any date before the first', () => {
    for (const date of [new Date(2026, 11, 27, 23, 59), new Date(2026, 0, 1), new Date(1999, 5, 5)])
      expect(dayOf(date)).toBe(0);
  });

  it('goes up by one a day over the clocks going forward and back, wherever the player is', () => {
    for (const zone of ['Europe/London', 'America/New_York', 'Australia/Lord_Howe', 'Pacific/Apia']) {
      vi.stubEnv('TZ', zone);
      let was = dayOf(new Date(2027, 0, 1, 0, 30));
      for (let i = 2; i <= 400; i++) {
        // just after midnight and just before the next, which an hour put in or taken out would move
        const early = dayOf(new Date(2027, 0, i, 0, 30)),
          late = dayOf(new Date(2027, 0, i, 23, 30));
        expect([early, late], `${zone}: ${i}`).toEqual([was + 1, was + 1]);
        was = early;
      }
    }
  });

  it('goes on over a new year and a 29 February', () => {
    expect([dayOf(new Date(2026, 11, 31)), dayOf(new Date(2027, 0, 1))]).toEqual([3, 4]);
    const leap = dayOf(new Date(2028, 1, 28));
    expect([dayOf(new Date(2028, 1, 29)), dayOf(new Date(2028, 2, 1))]).toEqual([leap + 1, leap + 2]);
    expect(dayOfMonth(leap + 1)).toBe(29);
  });

  it('gives the day of the month and the weekday', () => {
    expect([dayOfMonth(0), dayOfMonth(3), dayOfMonth(4), dayOfMonth(16)]).toEqual([28, 31, 1, 13]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(weekdayOf)).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
      'Monday',
    ]);
  });

  it('is in a level’s id, one up, and is read back from no other id', () => {
    expect([idOfDay(0), idOfDay(28)]).toEqual(['day-1', 'day-29']);
    expect([numberOfDay('day-1'), numberOfDay('day-29')]).toEqual([0, 28]);
    for (const id of ['day-0', 'day-01', 'day-', 'day-1x', 'xday-1', 'day--1', 'the-day-shift', 'the-gap'])
      expect(numberOfDay(id), id).toBe(null);
  });
});

describe('the days that are shown', () => {
  it('are today and those before it, newest first, and none before the first', () => {
    expect(SHOWN).toBe(28);
    expect(shownAt(0)).toEqual([0]);
    expect(shownAt(2)).toEqual([2, 1, 0]);
    expect(shownAt(27)).toHaveLength(28);
    const after = shownAt(40);
    expect([after.length, after[0], after.at(-1)]).toEqual([28, 40, 13]);
  });

  it('each have the store’s plate by the remainder, under an id by the day’s number', () => {
    const days = daysAt(store(28), 29);
    expect(days.levels.map(({ id }) => id).slice(0, 3)).toEqual(['day-30', 'day-29', 'day-28']);
    expect(days.levels.slice(0, 3).map(({ name }) => name)).toEqual(['Day 1', 'Day 0', 'Day 27']);
    expect(days.answers['day-29']).toEqual([[{ hole: 0, tier: 0, size: 1 }]]);
    expect(days.answers['day-1']).toBe(undefined);
    expect(days.levels).toHaveLength(28);
  });

  it('keep their weekday, the store being whole weeks, and a round later are other levels of the same plate', () => {
    const all = store(35);
    for (const n of [0, 6, 34, 35, 41, 700]) {
      const [today] = daysAt(all, n).levels;
      expect(Number(today.name.split(' ')[1]) % 7, String(n)).toBe(n % 7);
    }
    const [first] = daysAt(all, 3).levels,
      [again] = daysAt(all, 38).levels;
    expect([first.id, again.id]).toEqual(['day-4', 'day-39']);
    expect({ ...again, id: first.id }).toEqual(first);
  });

  it('are none where there is no store', () => {
    expect(daysAt([], 5)).toEqual({ levels: [], answers: {} });
  });
});

describe('reading the store', () => {
  const [plate] = PLATES,
    written = {
      ...plate,
      name: 'One',
      id: undefined,
      tells: undefined,
      answers: [[{ hole: 1, tier: 0, size: 2 } as const]],
    };

  it('gives levels through the reader, with nothing to tell where nothing is written, and their answers', () => {
    const [one, two] = readDays({ days: [written, { ...written, name: 'Two', tells: 'Look' }] });
    expect([one.level.name, one.level.tells, one.level.waits, one.level.steps]).toEqual(['One', '', false, 0]);
    expect(two.level.tells).toBe('Look');
    expect(one.answers).toEqual(written.answers);
  });

  it('refuses a bad one by the day’s name', () => {
    expect(() => readDays({ days: [written, { ...written, middle: [99] as unknown as [number, number] }] })).toThrow(
      /day-2/,
    );
  });
});
