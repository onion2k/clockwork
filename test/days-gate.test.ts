/** What the levels gate holds the store of days to, over what it asks of each as a level: each rule is made to fail. */
import { describe, expect, it } from 'vitest';
import {
  almanac,
  copies,
  drawingOf,
  faults,
  hollow,
  idle,
  narrow,
  needless,
  repeats,
  titles,
  weekdays,
  work,
} from '../scripts/levels';
import { isDrawn, isHalt, readLevel, type Level } from '../src/level';
import { LEVELS } from '../src/levels';
import { answers } from '../src/solve';
import { LONG } from './helpers';
import { LACKING, level as plate, PLATES, PLENTY, waitingOn } from './plates';

/** One of the game's own that is so, with a tray that any day but a Saturday may have. */
const some = (what: string, is: (l: Level) => boolean): Level => {
  const found = LEVELS.find((l) => l.tray.kind === 'parts' && !l.tray.lost && is(l));
  if (!found) throw new Error(`no level is ${what}`);
  return found;
};
/** One of each sort, the Monday's first. */
const SORTS: Level[] = [
  plate('first-turn'),
  some('chained', (l) => l.chains === 1 && !l.crossed && !l.steps),
  some('crossed', (l) => l.crossed && !l.steps),
  some('drawn', (l) => !!l.rig && isDrawn(l.rig)),
  some('stopping', (l) => !!l.rig && isHalt(l.rig)),
  LACKING,
  waitingOn('turn-back'),
];
/** The levels as days: under the ids that the store gives, with names of their own. */
const days = (levels: readonly Level[]): Level[] =>
  levels.map((l, i) => ({ ...l, id: `day-${i + 1}`, name: `Day ${i + 1}` }));
const week = () => days(SORTS);

describe('the sort for a day of the week', () => {
  it('is met by a week of one of each, and by a budget on a Saturday', () => {
    expect(weekdays(week())).toEqual([]);
    const budget = week();
    budget[5] = { ...PLENTY, id: 'day-6' };
    expect(weekdays(budget)).toEqual([]);
  });

  it('is refused by the day where it is another sort, saying which', () => {
    const turned = days([...SORTS.slice(1), SORTS[0]]);
    const said = weekdays(turned);
    expect(said.map((line) => line.split(':')[0])).toEqual(expect.arrayContaining(turned.map(({ id }) => id)));
    expect(said).toContain('day-1: a Monday is wheels alone, with no loop and no wheel that ticks');
    expect(said).toContain('day-2: a Tuesday has a chain');
    expect(said).toContain('day-3: a Wednesday has a crossed belt');
    expect(said).toContain('day-4: a Thursday draws');
    expect(said).toContain('day-5: a Friday has a machine that has to stop, and a wheel that ticks');
    expect(said).toContain('day-6: a Saturday has a tray with a wheel lost, or a budget');
    expect(said).toContain('day-7: a Sunday waits to be let go');
  });

  it('has a lost wheel and a budget on Saturdays alone, and waiting on Sundays alone', () => {
    for (const [from, to, why] of [
      [LACKING, 0, 'only a Saturday has a wheel lost or a budget'],
      [PLENTY, 0, 'only a Saturday has a wheel lost or a budget'],
      [waitingOn('turn-back'), 0, 'only a Sunday waits'],
    ] as const) {
      const wrong = week();
      wrong[to] = { ...from, id: 'day-1' };
      expect(weekdays(wrong), why).toContain(`day-1: ${why}`);
    }
  });
});

describe('the names', () => {
  it('are all there and all different, and none a level’s', () => {
    expect(titles(week(), LEVELS)).toEqual([]);
    const wrong = week();
    wrong[0] = { ...wrong[0], name: '  ' };
    wrong[2] = { ...wrong[2], name: wrong[1].name };
    wrong[3] = { ...wrong[3], name: LEVELS[0].name.toUpperCase() };
    expect(titles(wrong, LEVELS)).toEqual([
      'day-1: it has no name',
      'day-3: its name, Day 2, is day-2’s too',
      `day-4: its name, ${LEVELS[0].name.toUpperCase()}, is a level’s`,
    ]);
  });
});

describe('what comes round', () => {
  const toy = some('toyed', (l) => l.toy !== null),
    other = some('of another toy', (l) => l.toy !== null && l.toy !== toy.toy),
    bare = (l: Level): Level => ({ ...l, toy: null, rig: null });
  /** So many days with nothing to see twice, but where one is put. */
  const store = (length: number, put: Record<number, Level> = {}) =>
    days(Array.from({ length }, (_, i) => put[i] ?? bare(plate('first-turn'))));

  it('is a whole number of weeks, and no fewer than four of them', () => {
    expect(repeats(store(28))).toEqual([]);
    expect(repeats(store(35))).toEqual([]);
    expect(repeats(store(30))).toEqual(['the store is 30 days, which is no whole number of weeks']);
    expect(repeats(store(21))).toEqual(['the store is 21 days, and goes round before 28 have been']);
  });

  it('has no toy twice within 28 days, nor round the end', () => {
    expect(repeats(store(28, { 0: toy, 20: toy }))).toEqual([`day-21: the ${toy.toy} is on day-1 too, 8 days off`]);
    expect(repeats(store(56, { 0: toy, 27: toy }))).toHaveLength(1);
    expect(repeats(store(56, { 0: toy, 28: toy }))).toEqual([]);
    // three from the one to the other by way of the end
    expect(repeats(store(56, { 1: toy, 54: toy }))).toEqual([`day-55: the ${toy.toy} is on day-2 too, 3 days off`]);
    expect(repeats(store(28, { 0: toy, 1: other }))).toEqual([]);
  });

  it('counts a machine by its kind, and a drawing by what it draws', () => {
    const machine = SORTS[4],
      drawn = SORTS[3];
    expect(repeats(store(28, { 4: machine, 11: machine }))).toHaveLength(1);
    expect(repeats(store(28, { 3: drawn, 10: drawn }))).toEqual([expect.stringMatching(/^day-11: the drawing /)]);
    expect(drawingOf(drawn)).toEqual(expect.any(String));
    expect(drawingOf(machine)).toBe(null);
    expect(drawingOf(toy)).toBe(null);
    // another drawing is not the same one
    const next = some('drawn otherwise', (l) => !!l.rig && isDrawn(l.rig) && drawingOf(l) !== drawingOf(drawn));
    expect(repeats(store(28, { 3: drawn, 10: next }))).toEqual([]);
  });
});

describe('what a day looks like', () => {
  const solved = (levels: readonly Level[]) => levels.map((l) => answers(l));
  const main = [PLATES[2], PLATES[7]],
    known = Object.fromEntries(main.map((l) => [l.id, answers(l)]));

  it('is no more than three quarters another day’s, nor a level’s, however turned', () => {
    const apart = days([PLATES[0], PLATES[8]]);
    expect(copies(apart, solved(apart), main, known)).toEqual([]);
    const twice = days([PLATES[8], PLATES[8]]);
    expect(copies(twice, solved(twice), main, known)).toEqual(['day-2: 100% the same as day-1 when it is done']);
    const borrowed = days([PLATES[7]]);
    expect(copies(borrowed, solved(borrowed), main, known)).toEqual([
      `day-1: 100% the same as ${PLATES[7].id} when it is done`,
    ]);
  });
});

describe('the whole store', LONG, () => {
  const of = (levels: readonly Level[]) => levels.map((level) => ({ level, answers: answers(level) }));

  it('is asked of each day what a level of its sort is asked, and its answers held exactly', () => {
    const store = of(week()),
      found = store.map(({ level }) => work(level)),
      said = (days: typeof store) => almanac(days, found, [], {});
    expect(said(store).filter((line) => /: answers /.test(line))).toEqual([]);
    const moved = [...store];
    moved[0] = { ...moved[0], answers: [] };
    expect(said(moved)).toContain('day-1: answers 0 -> 1');
    // and what a level of the sort is asked: a level that waits has few ways right
    const unfair = [...store];
    unfair[6] = of(days([...SORTS.slice(0, 6), readLevel({ ...plate('first-turn'), waits: true })]))[6];
    expect(said(unfair).some((line) => /^day-7: .*ways of reaching the blue wheel/.test(line))).toBe(true);
  });

  it('asks every one of its rules', () => {
    const stopping = SORTS[4],
      store = of(
        days([
          plate('first-turn'),
          { ...stopping, tray: { kind: 'parts', sizes: [1] } },
          LACKING,
          PLENTY,
          // two the same, neither of them the one whose answers are taken away
          plate('first-turn'),
          plate('first-turn'),
        ]),
      ),
      made = store.map(({ level }) => ({ ...level, name: level.id === 'day-1' ? '' : level.name })),
      found = store.map(({ answers }) => ({ answers, random: 0 }));
    // the first has no answer, the one with a wheel lost has two, and the budget has one way within its cap
    found[0] = { answers: [], random: 0 };
    found[2] = { answers: [...found[2].answers, ...found[2].answers], random: 0 };
    found[3] = { answers: found[3].answers.slice(0, 1), random: 0 };
    const said = almanac(
      store.map((one, i) => ({ ...one, level: made[i] })),
      found,
      [],
      {},
    );
    for (const [rule, lines] of Object.entries({
      faults: faults(made, found),
      idle: idle(made),
      needless: needless(made[1]),
      hollow: hollow(made[2], found[2].answers),
      narrow: narrow(made[3], found[3].answers),
      weekdays: weekdays(made),
      titles: titles(made, []),
      repeats: repeats(made),
      copies: copies(
        made,
        found.map((f) => f.answers),
        [],
        {},
      ),
    })) {
      expect(lines, rule).not.toEqual([]);
      expect(said, rule).toEqual(expect.arrayContaining(lines));
    }
  });
});
