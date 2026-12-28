/** What the player's tally is read into, and what is said of the three questions of the trial. */
import { describe, expect, it } from 'vitest';
import {
  GOLDEN,
  GRADED,
  LIMITS,
  chance,
  climb,
  different,
  firstGo,
  golden,
  kinds,
  knownOf,
  liked,
  mostWrong,
  rating,
  read,
  report,
  share,
  steps,
  together,
  whose,
  type Known,
  type Line,
  type Row,
} from '../scripts/felt';
import { memoryStore } from '../src/progress';
import { Tally, type Felt } from '../src/tally';
import type { TrialFile } from '../src/trial/content';

/** Levels made up for a test, so many to each step, each rated its own place unless it is said. */
const made = (sizes: number[], off: (place: number) => number = (place) => place): Known[] => {
  let place = 0;
  return sizes.flatMap((size, step) =>
    Array.from({ length: size }, () => {
      place++;
      return { id: `t-${place}`, place, step, off: off(place), has: `level ${place}`, grade: null, roomy: false };
    }),
  );
};
const line = (n: number, more: Partial<Line> = {}): Line => ({
  id: `t-${n}`,
  time: n * 10,
  on: 3,
  off: 0,
  clears: 0,
  undos: 0,
  hints: 0,
  solved: true,
  felt: null,
  again: false,
  ...more,
});
/** Rows of levels solved, one to each thing said of it, in their order. */
const rows = (known: Known[], more: (Partial<Line> | null)[]): Row[] =>
  together([more.flatMap((m, i) => (m ? [line(i + 1, m)] : []))], known).rows;
const felt = (...feels: (Felt | null)[]) => feels.map((f) => ({ felt: f }));

const HEADER = 'Clockwork trial: 2 of 3 levels opened, 1 solved';
const FIRST = '1 t-1 solved 83s on 6 off 2 clears 0 undos 1 hints 0 hard again';
const THIRD = '3 t-3 open 5s on 1 off 0 clears 2 undos 0 hints 4';
const TEXT = [HEADER, FIRST, THIRD].join('\n');
const READ: Line[] = [
  { id: 't-1', solved: true, time: 83, on: 6, off: 2, clears: 0, undos: 1, hints: 0, felt: 'hard', again: true },
  { id: 't-3', solved: false, time: 5, on: 1, off: 0, clears: 2, undos: 0, hints: 4, felt: null, again: false },
];
const KNOWN = made([3]);

describe('a tally as text', () => {
  it('is a line to each level that was opened', () => {
    expect(read(TEXT, KNOWN)).toEqual(READ);
  });

  it('is read as a phone pastes it, with blank lines, spaces and Windows line ends', () => {
    expect(read(`\r\n  ${HEADER}  \r\n\r\n ${FIRST} \r\n\t${THIRD}\r\n\r\n`, KNOWN)).toEqual(READ);
  });

  it('may be of nothing opened', () => {
    expect(read('Clockwork trial: 0 of 3 levels opened, 0 solved\n', KNOWN)).toEqual([]);
  });

  it.each<[string, string, RegExp]>([
    ['nothing at all', '', /no first line/],
    ['another first line', 'hello', /line 1: cannot be read: hello/],
    ['a line that is not one', `${HEADER}\n${FIRST}\n3 t-3 open`, /line 3: cannot be read: 3 t-3 open/],
    ['a button that is not one', `${HEADER}\n${FIRST} odd\n${THIRD}`, /line 2: cannot be read/],
    ['a level that is not there', `${HEADER}\n${FIRST}\n${THIRD.replace('t-3', 't-9')}`, /line 3: no level t-9/],
    ['a number that is not its place', `${HEADER}\n${FIRST}\n2${THIRD.slice(1)}`, /line 3: t-3 is level 3/],
    ['a level twice', `${HEADER}\n${FIRST}\n${FIRST}`, /line 3: t-1 is there twice/],
    ['a line short of what was opened', `${HEADER}\n${FIRST}`, /line 1: says 2 opened.*1 opened/],
    ['a line short of what was solved', `${HEADER.replace('1 solved', '2 solved')}\n${FIRST}\n${THIRD}`, /line 1/],
  ])('is refused for %s', (_, text, why) => {
    expect(() => read(text, KNOWN)).toThrow(why);
  });
});

describe('a line that counts the gold', () => {
  const GOLD = '1 t-1 solved 83s on 6 off 2 clears 0 undos 1 hints 0 stuck 2 gold 1 hard again';

  it('is read with how often it was stuck and how much gold was taken off, beside lines that have neither', () => {
    expect(read([HEADER, GOLD, THIRD].join('\n'), KNOWN)).toStrictEqual([{ ...READ[0], stuck: 2, gold: 1 }, READ[1]]);
  });

  it('may have neither a tap nor Seen it before', () => {
    const bare = '1 t-1 solved 83s on 6 off 2 clears 0 undos 1 hints 0 stuck 0 gold 0';
    expect(read(`Clockwork trial: 1 of 3 levels opened, 1 solved\n${bare}`, KNOWN)).toMatchObject([
      { stuck: 0, gold: 0, felt: null, again: false },
    ]);
  });

  it.each(['stuck 2', 'gold 1', 'gold 1 stuck 2'])('is refused with only %s', (part) => {
    const text = [HEADER, GOLD.replace('stuck 2 gold 1', part), THIRD].join('\n');
    expect(() => read(text, KNOWN)).toThrow(/line 2: cannot be read/);
  });
});

describe('a recording from the Mac', () => {
  const kept = () => {
    const store = memoryStore();
    const tally = new Tally(
      KNOWN.map(({ id }) => id),
      store,
    );
    tally.opened('t-1');
    tally.step(83);
    for (let hole = 0; hole < 6; hole++) tally.placed({ hole, tier: 0, size: 1 });
    tally.solved();
    tally.feel('good');
    return { kept: store.json!, text: tally.text() };
  };
  const tallyLine = (json: string) => JSON.stringify({ t: 9, what: 'tally', kept: json });

  it('is read as the text it would have sent, from its last tally line', () => {
    const { kept: json, text } = kept();
    const recording = ['{"t":1,"what":"start"}', tallyLine('{}'), tallyLine(json), '{"t":10,"what":"key"}', ''];
    expect(read(recording.join('\n'), KNOWN)).toEqual(read(text, KNOWN));
    expect(read(text, KNOWN)).toHaveLength(1);
  });

  it('passes over a last line that was cut off', () => {
    const { kept: json, text } = kept();
    expect(read(`${tallyLine(json)}\r\n{"t":10,"what":"ta`, KNOWN)).toEqual(read(text, KNOWN));
  });

  it.each<[string, string, RegExp]>([
    ['no tally line', '{"t":1,"what":"start"}\n', /no tally line/],
    ['a line in the middle that cannot be read', `{"t":1,\n${tallyLine('{}')}`, /line 1: cannot be read/],
    ['a tally that is not text', '{"what":"tally","kept":7}', /line 1: cannot be read/],
    ['a tally that is not a tally', tallyLine('nonsense'), /line 1: cannot be read/],
    ['a level that is not there', tallyLine('{"t-9":{"on":1}}'), /line 1: no level t-9/],
  ])('is refused for %s', (_, text, why) => {
    expect(() => read(text, KNOWN)).toThrow(why);
  });
});

describe('the made levels', () => {
  it('are read by their places and steps, with what is on each', () => {
    const level = { dials: [{}], chains: 0, crossed: false, rusted: [], toy: null, rig: null, off: 1 };
    const file = {
      steps: [
        { name: 'Step 1', levels: [{ ...level, id: 'a', toy: 'bell' }] },
        {
          name: 'Step 2',
          levels: [
            { ...level, id: 'b', dials: [{}, {}], chains: 1, rusted: [{}], rig: { kind: 'boat' }, off: 2.5 },
            { ...level, id: 'c', chains: 1, crossed: true },
          ],
        },
      ],
    } as unknown as TrialFile;
    expect(knownOf(file)).toEqual([
      { id: 'a', place: 1, step: 0, off: 1, has: '1 dial, bell', grade: null, roomy: false },
      { id: 'b', place: 2, step: 1, off: 2.5, has: '2 dials, chain, rusted, boat', grade: null, roomy: false },
      { id: 'c', place: 3, step: 1, off: 1, has: '1 dial, belt', grade: null, roomy: false },
    ]);
  });

  it('are of the kind they were made as, and roomy by the holes that are free', () => {
    const level = {
      dials: [{ hole: 1, tier: 0, size: 1 }],
      chains: 1,
      crossed: false,
      rusted: [],
      toy: 'bell',
      rig: null,
    };
    const holes = (n: number) => Array.from({ length: n }, (_, i) => [i * 2, 0]);
    const file = {
      steps: [
        {
          name: 'Twenty more',
          levels: [
            // the spring's hole and the dial's are not free
            { ...level, id: 'a', off: 1, grade: 'gentle', holes: holes(6) },
            { ...level, id: 'b', off: 1, grade: 'hard', holes: holes(7) },
          ],
        },
      ],
    } as unknown as TrialFile;
    expect(knownOf(file)).toMatchObject([
      { grade: 'gentle', roomy: false },
      { grade: 'hard', roomy: true },
    ]);
  });

  it('give a tally that comes back through the reader the same', async () => {
    const file = (await import('../src/trial/levels.json')).default as unknown as TrialFile;
    const known = knownOf(file);
    const tally = new Tally(
      known.map(({ id }) => id),
      memoryStore(),
    );
    const [first, last] = [known[0].id, known.at(-1)!.id];
    tally.opened(first);
    tally.step(12);
    tally.solved();
    tally.feel('easy');
    tally.seenBefore();
    tally.opened(last);
    tally.during('hints', () => true);
    // matched and not equalled, since a sender may count more on a line than is asked of here
    expect(read(tally.text(), known)).toMatchObject([
      { ...line(1), id: first, time: 12, on: 0, felt: 'easy', again: true },
      { ...line(1), id: last, time: 0, on: 0, hints: 1, solved: false },
    ]);
  });

  it('are found by the levels that a file names, of the trials there have been', () => {
    const trials = [made([2]), made([2]).map((level) => ({ ...level, id: `u-${level.place}` }))];
    expect(whose('1 t-1 solved', trials)).toBe(trials[0]);
    expect(whose('2 u-2 open', trials)).toBe(trials[1]);
    // one of neither, or of none, is read by the last, which says what is wrong with it
    expect(whose('1 v-1 solved', trials)).toBe(trials[1]);
    expect(whose('', trials)).toBe(trials[1]);
  });
});

describe('two files put together', () => {
  it('count a level once, by the first that has it solved', () => {
    const { rows: all, shared } = together(
      [
        [line(1, { solved: false, time: 900 }), line(2, { time: 5 })],
        [line(1, { time: 7 }), line(2, { time: 500 }), line(3)],
        [line(1, { time: 800 })],
      ],
      KNOWN,
    );
    expect(all.map(({ place, time, solved }) => [place, time, solved])).toEqual([
      [1, 7, true],
      [2, 5, true],
      [3, 30, true],
    ]);
    expect(shared).toBe(2);
  });

  it('count one that none solved by the one with the most time on it', () => {
    const open = (time: number, hints: number) => [line(1, { solved: false, time, hints })];
    const { rows: all } = together([open(3, 1), open(9, 2), open(4, 3)], KNOWN);
    expect(all).toMatchObject([{ hints: 2, time: 9, place: 1, off: 1, step: 0, has: 'level 1' }]);
    expect(all).toHaveLength(1);
  });

  it('give the levels in their order', () => {
    expect(together([[line(3)], [line(1)]], KNOWN).rows.map(({ place }) => place)).toEqual([1, 3]);
  });
});

/** Ratings by place, for levels of one step. */
const rated = (...offs: number[]) => made([offs.length], (place) => offs[place - 1]);

/** The rating judged on rows that are all the levels there are. */
const judged = (all: Row[]) => rating(all, all.length);

describe('the rating', () => {
  it('holds at three pairs in four the right way round', () => {
    // one pair of four is the wrong way round
    const at = rows(rated(2, 1, 3, 4), felt('easy', 'good', 'hard', 'hard'));
    expect(judged(at).all).toEqual({ right: 4, pairs: 5, ties: 0 });
    const just = rows(rated(1, 3, 2, 4, 0), felt('easy', 'easy', 'hard', 'hard'));
    expect(judged(just)).toMatchObject({ verdict: 'holds', all: { right: 3, pairs: 4 } });
  });

  it('does not hold under it', () => {
    const under = rows(rated(1, 3, 2, 0), felt('easy', 'easy', 'hard', 'hard'));
    expect(judged(under)).toMatchObject({ verdict: 'does not hold', all: { right: 1, pairs: 4 } });
  });

  it('does not count two rated the same as the right way round, and says how many', () => {
    const tied = rows(rated(1, 1, 2), felt('easy', 'hard', 'hard'));
    expect(judged(tied)).toMatchObject({ verdict: 'does not hold', all: { right: 1, pairs: 2, ties: 1 } });
  });

  it('judges only levels solved and tapped differently', () => {
    const none = rows(KNOWN, felt('good', 'good', null));
    expect(judged(none)).toMatchObject({ verdict: 'cannot say yet', all: { pairs: 0 } });
    const open = rows(KNOWN, [{ felt: 'hard', solved: false }, { felt: 'easy' }]);
    expect(judged(open).verdict).toBe('cannot say yet');
    expect(judged(rows(KNOWN, [{ felt: 'easy' }])).verdict).toBe('cannot say yet');
  });

  it('cannot be said either way while a level is not solved, and has its shares so far', () => {
    const right = rows(rated(1, 2, 3), felt('easy', 'good', 'hard'));
    expect(rating(right, 4)).toMatchObject({ verdict: 'cannot say yet', short: [], within: { right: 3, pairs: 3 } });
    const wrong = rows(rated(3, 2, 1), felt('easy', 'good', 'hard'));
    expect(rating(wrong, 4)).toMatchObject({ verdict: 'cannot say yet', short: ['all pairs', 'within one step'] });
  });

  /** Four of one step, two tapped easy and then two hard, and two of the next, both hard: eight pairs, four of a step. */
  const both = (...offs: number[]) =>
    judged(
      rows(
        made([4, 2], (p) => offs[p - 1]),
        felt('easy', 'easy', 'hard', 'hard', 'hard', 'hard'),
      ),
    );

  it('holds with both at the limit, over all pairs and within a step', () => {
    expect(both(1, 3, 2, 4, 10, 2.5)).toMatchObject({
      verdict: 'holds',
      all: { right: 6, pairs: 8 },
      within: { right: 3, pairs: 4 },
    });
  });

  it('does not hold where all pairs are at the limit and those within a step are one under it', () => {
    expect(both(1, 4, 2, 3, 10, 11)).toMatchObject({
      verdict: 'does not hold',
      all: { right: 6, pairs: 8 },
      within: { right: 2, pairs: 4 },
    });
  });

  it('does not hold where those within a step are at the limit and all pairs are one under it', () => {
    expect(both(1, 3, 2, 4, 10, 0)).toMatchObject({
      verdict: 'does not hold',
      all: { right: 5, pairs: 8 },
      within: { right: 3, pairs: 4 },
    });
  });

  it('cannot be said with no pair within a step, unless all pairs are already under', () => {
    const apart = (off: (place: number) => number) => judged(rows(made([1, 1, 1], off), felt('easy', 'good', 'hard')));
    expect(apart((p) => p)).toMatchObject({ verdict: 'cannot say yet', all: { right: 3, pairs: 3 } });
    expect(apart((p) => -p).verdict).toBe('does not hold');
  });

  it('is given within a step as well', () => {
    const at = rows(made([2, 2]), felt('easy', 'good', 'good', 'hard'));
    expect(share(at, (row) => (row.felt ? ['easy', 'good', 'hard'].indexOf(row.felt) : null), true)).toEqual({
      right: 2,
      pairs: 2,
      ties: 0,
    });
    expect(judged(at)).toMatchObject({ all: { pairs: 5 }, within: { right: 2, pairs: 2 } });
  });

  it('is set beside the times of all that were solved, over all and within a step', () => {
    const at = rows(made([2, 2]), [{ time: 20 }, { time: 10 }, { time: 30 }, { time: 30 }]);
    expect(judged(at)).toMatchObject({
      time: { right: 4, pairs: 5, ties: 0 },
      timeWithin: { right: 0, pairs: 1, ties: 0 },
    });
    const open = rows(made([2]), [{ time: 20 }, { time: 10, solved: false }]);
    expect(judged(open).time.pairs).toBe(0);
  });

  it('is set beside what chance would do, the same each time', () => {
    const at = rows(made([6]), felt('easy', 'easy', 'good', 'good', 'hard', 'hard'));
    const first = chance(at);
    expect(chance(at)).toEqual(first);
    // all the right way round is met only by eight of the 720 orders that six ratings can be dealt in
    expect(first.all).toBeGreaterThan(0);
    expect(first.all).toBeLessThan(0.03);
    // all of one step, so the pairs within a step are all the pairs
    expect(first.within).toBe(first.all);
    expect(judged(at).chance).toEqual(first);
    const wrong = rows(
      made([6], (p) => -p),
      felt('easy', 'easy', 'good', 'good', 'hard', 'hard'),
    );
    expect(chance(wrong)).toEqual({ all: 1, within: 1 });
    const apart = rows(made([1, 1]), felt('easy', 'hard'));
    expect(chance(apart).within).toBeNull();
    // two of one step the right way round, which half of all deals are, beside two of others that few are
    const some = rows(made([2, 1, 1]), felt('easy', 'good', 'hard', 'hard'));
    expect(chance(some).within).toBeGreaterThan(0.4);
    expect(chance(some).within).toBeLessThan(0.6);
    expect(chance(some).all).toBeLessThan(0.2);
  });

  it('is most wrong about those in the most wrong pairs', () => {
    const at = rows(rated(9, 2, 3, 3), felt('easy', 'good', 'good', 'hard'));
    // the first is rated over all three that were harder, and the last two, rated alike, make a pair of no order
    expect(mostWrong(at).map(({ row, wrong }) => [row.place, wrong])).toEqual([
      [1, 3],
      [3, 2],
      [4, 2],
      [2, 1],
    ]);
  });

  it('counts only the wrong pairs within a step', () => {
    // every pair across the two steps is the wrong way round, and the one pair within the second
    const at = rows(
      made([1, 2], (p) => [9, 2, 1][p - 1]),
      felt('easy', 'good', 'hard'),
    );
    expect(mostWrong(at).map(({ row, wrong }) => [row.place, wrong])).toEqual([
      [2, 1],
      [3, 1],
    ]);
    expect(
      mostWrong(
        rows(
          made([1, 1], (p) => -p),
          felt('easy', 'hard'),
        ),
      ),
    ).toEqual([]);
  });

  it('is said of six at most', () => {
    const at = rows(
      made([9], (p) => -p),
      felt('easy', 'easy', 'easy', 'good', 'good', 'good', 'hard', 'hard', 'hard'),
    );
    expect(mostWrong(at)).toHaveLength(6);
  });
});

/** So many levels solved, the first of them tapped seen before. */
const seen = (all: number, solved: number, again: number) =>
  different(
    rows(
      made([all]),
      Array.from({ length: solved }, (_, i) => ({ again: i < again })),
    ),
    all,
  );

describe('whether the levels are different', () => {
  it('holds with three seen before, once all are solved', () => {
    expect(LIMITS.again).toBe(3);
    expect(seen(60, 60, 3)).toEqual({ verdict: 'holds', again: 3, solved: 60 });
    expect(seen(60, 59, 3)).toEqual({ verdict: 'cannot say yet', again: 3, solved: 59 });
  });

  it('does not hold with four, however few were played', () => {
    expect(seen(60, 4, 4).verdict).toBe('does not hold');
    expect(seen(60, 60, 4).verdict).toBe('does not hold');
  });
});

/** Three steps of four, told of by their places. */
const stepped = (more: (place: number) => Partial<Line> | null) => {
  const known = made([4, 4, 4]);
  return steps(
    rows(
      known,
      known.map(({ place }) => more(place)),
    ),
    known,
  );
};
const hard =
  (...places: number[]) =>
  (place: number) =>
    places.includes(place) ? { felt: 'hard' as const } : {};

describe('the steps', () => {
  it('hold where each takes longer than the one before and a quarter at most was too hard', () => {
    expect(stepped(hard(1, 5, 9))).toMatchObject({ verdict: 'holds', short: [] });
  });

  it('do not hold where a step’s median is no greater than the one before', () => {
    const same = stepped((p) => ({ time: p > 8 ? 100 : p > 4 ? 100 : 10 }));
    expect(same).toMatchObject({ verdict: 'does not hold', short: ['step 3 took no longer than step 2'] });
  });

  it('go by the median and not the mean, which one phone left lying would move', () => {
    const left = stepped((p) => ({ time: p === 1 ? 100_000 : p * 10 }));
    expect(left.verdict).toBe('holds');
    expect(left.steps.map(({ median }) => median)).toEqual([35, 65, 105]);
    const odd = stepped((p) => (p === 4 ? null : {}));
    expect(odd.steps[0].median).toBe(20);
  });

  it('do not hold as soon as more than a quarter of a step’s whole number was too hard', () => {
    expect(stepped((p) => (p > 2 ? null : { felt: 'hard' }))).toMatchObject({
      verdict: 'does not hold',
      short: ['step 1 has 2 of 4 Too hard'],
    });
    // one of one solved is all of them, and yet may still come to no more than a quarter
    expect(stepped((p) => (p > 1 ? null : { felt: 'hard' })).verdict).toBe('cannot say yet');
  });

  it('cannot be said of yet while a level is not solved', () => {
    const one = stepped((p) => (p === 12 ? { solved: false } : {}));
    expect(one).toMatchObject({ verdict: 'cannot say yet', short: [] });
    // nor is a step that is quicker so far held against it
    expect(stepped((p) => (p === 12 ? null : { time: 100 - p }))).toMatchObject({
      verdict: 'cannot say yet',
      short: [],
    });
    expect(one.steps[2]).toMatchObject({ solved: 3, levels: 4, median: 100 });
    expect(stepped(() => null).steps[0]).toMatchObject({ solved: 0, median: null });
  });

  it('are given with their taps, and what was done on them, solved or not', () => {
    const { steps: all } = stepped((p) =>
      p === 1
        ? { felt: 'easy', hints: 1, clears: 2, undos: 3 }
        : p === 2
          ? { solved: false, hints: 10, felt: 'hard' }
          : p === 3
            ? { felt: 'good' }
            : {},
    );
    expect(all[0]).toMatchObject({ easy: 1, good: 1, hard: 0, hints: 11, clears: 2, undos: 3 });
  });
});

describe('the report', () => {
  const known = made([3, 1]);
  const played = [
    [line(1, { felt: 'hard', again: true, off: 2 }), line(2, { solved: false, time: 61 })],
    [line(3, { felt: 'easy' }), line(1)],
  ];

  it('says what was opened, solved and tapped, and lists what was given up', () => {
    const said = report(known, played, false).join('\n');
    expect(said).toContain('3 of 4 levels opened, 2 solved, 2 tapped');
    expect(said).toContain('1 level was in more than one file');
    expect(said).toContain('Opened and not solved: 2 (61s)');
    expect(said).toMatch(/^Rating: cannot say yet.*Short so far: all pairs and within one step\.$/m);
    expect(said).toMatch(/^Different: cannot say yet/m);
    // one of the three in the first step was too hard, which is over a quarter of them
    expect(said).toMatch(/^Steps: does not hold.*Short: step 1 has 1 of 3 Too hard\.$/m);
    expect(said).toContain('1 (level 1)');
    expect(said).toContain('took off 2');
  });

  it('has the whole table when it is asked for, and not otherwise', () => {
    const table = report(known, played, true);
    expect(table.length).toBe(report(known, played, false).length + 5);
    expect(table.slice(-4).map((l) => l.trim().split(',')[0])).toEqual(['1', '2', '3', '4']);
    expect(table.at(-1)).toContain('not opened');
  });

  it('gives the rating both its shares and the limit, and says which fell short', () => {
    const said = (off: number[]) =>
      report(
        made([4, 2], (p) => off[p - 1]),
        [(['easy', 'easy', 'hard', 'hard', 'hard', 'hard'] as const).map((f, i) => line(i + 1, { felt: f }))],
        false,
      );
    const rated = (off: number[]) => said(off).find((l) => l.startsWith('Rating:'));
    expect(rated([1, 3, 2, 4, 10, 2.5])).toBe(
      'Rating: holds. Pairs tapped differently the right way round: all 75% (6 of 8 pairs, 0 rated the same), ' +
        'within one step 75% (3 of 4 pairs, 0 rated the same); each is to be 75% with all solved.',
    );
    expect(rated([1, 4, 2, 3, 10, 11])).toMatch(/each is to be 75% with all solved\. Short: within one step\.$/);
    expect(rated([1, 3, 2, 4, 10, 0])).toMatch(/Short: all pairs\.$/);
    expect(rated([4, 3, 2, 1, 0, 0])).toMatch(/Short: all pairs and within one step\.$/);
    expect(said([1, 3, 2, 4, 10, 2.5]).join('\n')).toMatch(/dealt at random.*all pairs.*% .*within one step.*%/);
  });

  it('says where nothing within a step was wrong', () => {
    const played = [[line(1, { felt: 'easy' }), line(4, { felt: 'hard' })]];
    const said = report(
      made([3, 1], (p) => -p),
      played,
      false,
    ).join('\n');
    expect(said).toContain('most wrong about, within a step: none');
    expect(said).toContain('within one step no pairs yet; each is to be 75% with all solved.');
  });

  it('is made of nothing opened', () => {
    const said = report(known, [[]], false).join('\n');
    expect(said).toContain('0 of 4 levels opened, 0 solved, 0 tapped');
    expect(said).toContain('Rating: cannot say yet');
    expect(said).not.toContain('NaN');
  });
});

/** Ten gentle levels and ten hard ones, in turn, the last two of the hard ones roomy. */
const TWENTY: Known[] = made([20]).map((level, i) => ({
  ...level,
  grade: i % 2 ? 'hard' : 'gentle',
  roomy: i > 16 && i % 2 === 1,
}));
const twenty = (more: (place: number) => Partial<Line> | null) =>
  rows(
    TWENTY,
    TWENTY.map(({ place }) => more(place)),
  );
const isHard = (place: number) => place % 2 === 0;

describe('the kinds of the twenty', () => {
  /** Every gentle one takes 50 s, and so many of the hard ones longer: ten pairs to each. */
  const longer = (n: number, not = 50) => twenty((p) => ({ time: isHard(p) ? (p <= 2 * n ? 60 : not) : 50 }));

  it('hold where the hard one took longer in seventy pairs of a hundred', () => {
    expect(GRADED.kind).toBe(0.7);
    expect(kinds(longer(7, 40), 20)).toEqual({ verdict: 'holds', right: 70, pairs: 100, ties: 0 });
  });

  it('do not hold with one pair fewer', () => {
    const under = twenty((p) => ({ time: isHard(p) ? (p <= 14 ? 60 : 40) : p === 1 ? 60 : 50 }));
    expect(kinds(under, 20)).toMatchObject({ verdict: 'does not hold', right: 63, pairs: 100 });
    const one = twenty((p) => ({ time: p === 2 ? 55 : isHard(p) ? (p <= 14 ? 60 : 40) : p === 1 ? 57 : 50 }));
    expect(kinds(one, 20)).toMatchObject({ verdict: 'does not hold', right: 69 });
  });

  it('do not count one that took as long as the other', () => {
    expect(kinds(longer(6), 20)).toEqual({ verdict: 'does not hold', right: 60, pairs: 100, ties: 40 });
  });

  it('cannot be said before all are solved, and have their pairs so far', () => {
    const open = twenty((p) => ({ time: isHard(p) ? 60 : 50, solved: p !== 20 }));
    expect(kinds(open, 20)).toEqual({ verdict: 'cannot say yet', right: 90, pairs: 90, ties: 0 });
  });
});

describe('the climb of the twenty', () => {
  it('holds where the last ten took longer by the middle one, and five at most were too hard', () => {
    const five = twenty((p) => ({ time: p === 1 ? 9000 : p * 10, felt: p > 15 ? 'hard' : 'good' }));
    expect(climb(five, TWENTY)).toEqual({ verdict: 'holds', short: [], first: 65, last: 155, hard: 5 });
  });

  it('does not hold where they took no longer', () => {
    const same = twenty(() => ({ time: 50 }));
    expect(climb(same, TWENTY)).toMatchObject({ verdict: 'does not hold', short: ['the last ten took no longer'] });
  });

  it('does not hold as soon as six were too hard, and cannot be said otherwise until all are solved', () => {
    const six = twenty((p) => (p > 6 ? null : { felt: 'hard' }));
    expect(climb(six, TWENTY)).toMatchObject({ verdict: 'does not hold', short: ['6 of 20 were Too hard'] });
    expect(
      climb(
        twenty((p) => (p > 5 ? null : { felt: 'hard' })),
        TWENTY,
      ),
    ).toMatchObject({
      verdict: 'cannot say yet',
      short: [],
      last: null,
    });
  });
});

describe('the report of the twenty', () => {
  const said = (more: (place: number) => Partial<Line> | null, table = false) =>
    report(TWENTY, [TWENTY.flatMap(({ place }) => (more(place) ? [line(place, more(place)!)] : []))], table).join('\n');

  it('answers its own three questions, and not those of the sixty', () => {
    const all = said((p) => ({ time: p * 10 + (isHard(p) ? 100 : 0), again: p === 3, off: isHard(p) ? 4 : 1 }));
    expect(all).toContain(
      'Kind: holds. The hard one took longer in 90 of 100 pairs, 0 took as long; holds at 70 in 100',
    );
    expect(all).toMatch(
      /^Climb: holds\. The first ten took 1\d\ds by the middle one and the last ten 2\d\ds, 0 were tapped/m,
    );
    expect(all).toContain('Different: holds. 1 tapped Seen it before, 20 of 20 solved; holds at 1 at most');
    expect(all).not.toMatch(/^(Rating|Steps|Step 1):?/m);
    expect(all).toMatch(/^Gentle: 10 of 10 solved, median 100s/m);
    expect(all).toMatch(/^Hard: 10 of 10 solved, median 210s/m);
    expect(all).toContain('roomy hard ones: 2 of 2 solved, median 290s, took off 4 by the middle one');
    expect(all).toContain('other hard ones: 8 of 8 solved, median 190s, took off 4 by the middle one');
    expect(all).toContain('the old rating, by time, all pairs:');
    expect(all).toContain('  3 (level 3)');
  });

  it('does not hold with two seen before', () => {
    expect(said((p) => ({ again: p < 3 }))).toMatch(/^Different: does not hold/m);
  });

  it('names those that went against their kind: a gentle one slower than the middle hard one, or the other way', () => {
    const all = said((p) => ({ time: p === 1 ? 500 : p === 3 ? 40 : p === 20 ? 5 : isHard(p) ? 100 : 20 }));
    expect(all).toContain('Went against their kind:\n  1, gentle, level 1');
    expect(all).toMatch(/^ {2}20, hard, level 20.*5s/m);
    expect(all).not.toMatch(/^ {2}2, hard/m);
    // slower than most of its kind, and yet quicker than the hard ones
    expect(all).not.toMatch(/^ {2}3, gentle/m);
    expect(said((p) => ({ time: isHard(p) ? 100 : 20 }))).toContain('Went against their kind: none');
  });

  it('has the table with the kind of each, and is made of nothing opened', () => {
    expect(said((p) => (p > 1 ? null : {}), true)).toContain('  2, hard, level 2: rated 2, not opened');
    expect(said(() => null)).toContain('Kind: cannot say yet');
    expect(said(() => null)).not.toContain('NaN');
  });
});

/** Twenty levels with a chain or a belt and nothing rusted on: none of them gentle, which is how they are known. */
const THIRD_SET: Known[] = made([20]).map((level, i) => ({ ...level, grade: i % 2 ? 'hard' : 'middling' }));
type Said = (place: number) => Partial<Line> | null;
const lines = (more: Said) => THIRD_SET.flatMap(({ place }) => (more(place) ? [line(place, more(place)!)] : []));
const judgedGold = (more: Said) => golden(together([lines(more)], THIRD_SET).rows, 20);
const reported = (more: Said, table = false) => report(THIRD_SET, [lines(more)], table).join('\n');

/** A player who gets each question right: three slow, ten gold off and five too easy, which are the limits. */
const right: Said = (p) => ({
  time: p <= 3 ? 61 : 60,
  stuck: p <= 4 ? 2 : 0,
  gold: p <= 10 ? 1 : 0,
  felt: p <= 5 ? 'easy' : 'good',
});
/** And one who is one over every one of them. */
const wrong: Said = (p) => ({
  time: p <= 4 ? 100 : 20,
  stuck: 1,
  gold: p <= 11 ? 1 : 0,
  felt: p <= 6 ? 'easy' : 'good',
});

describe('the three questions of the gold', () => {
  it('have the limits that were agreed', () => {
    expect(GOLDEN).toEqual({ over: 60, slow: 3, lost: 10, easy: 5 });
  });

  it('all hold for a player at each limit, and a minute to the second is not slow', () => {
    expect(judgedGold(right)).toMatchObject({
      slow: { verdict: 'holds', n: 3 },
      understood: { verdict: 'holds', n: 10 },
      easy: { verdict: 'holds', n: 5 },
    });
  });

  it('all do not hold for a player one over each', () => {
    expect(judgedGold(wrong)).toMatchObject({
      slow: { verdict: 'does not hold', n: 4 },
      understood: { verdict: 'does not hold', n: 11 },
      easy: { verdict: 'does not hold', n: 6 },
    });
  });

  it('cannot be said of yet by one who has not finished, however far over', () => {
    for (const rest of [null, { solved: false }])
      expect(judgedGold((p) => (p === 20 ? rest && { ...wrong(p), ...rest } : wrong(p)))).toMatchObject({
        slow: { verdict: 'cannot say yet', n: 4 },
        understood: { verdict: 'cannot say yet', n: 11 },
        easy: { verdict: 'cannot say yet', n: 6 },
      });
  });

  it('cannot say what was understood where any line has no figures for it, and answers the other two', () => {
    const none = judgedGold((p) => ({ time: p }));
    expect(none).toMatchObject({ slow: { verdict: 'holds' }, understood: { verdict: 'cannot say yet', n: null } });
    expect(judgedGold((p) => (p === 7 ? {} : right(p))).understood).toMatchObject({ n: null });
  });

  it('are reported with their limits, and not those of the other trials', () => {
    const said = reported(right);
    expect(said).toContain('Slow ones: holds. 3 of the 20 took over 60s; holds at 3 at most with all solved.');
    expect(said).toContain('Understood: holds. 10 gold pieces were taken off for good; holds at 10 at most');
    expect(said).toContain('Not easy: holds. 5 tapped Too easy; holds at 5 at most with all solved.');
    expect(said).not.toMatch(/^(Kind|Climb|Different|Rating|Steps):/m);
    expect(reported(wrong)).toMatch(
      /^Slow ones: does not hold.*\nUnderstood: does not hold.*\nNot easy: does not hold/m,
    );
  });

  it('show the rest without judging it, with the slow ones named', () => {
    const said = reported((p) => ({ ...right(p), clears: p === 1 ? 2 : 0, hints: p === 2 ? 1 : 0, again: p === 9 }));
    expect(said).toContain('Stuck: 4 levels, 8 times in all');
    expect(said).toContain('All: 20 of 20 solved, median 60s, easy 5, good 15, hard 0, hints 1, clears 2, undos 0');
    expect(said).toContain('Took over 60s:\n  1, middling, level 1: tapped easy, 61s, took off 0, stuck 2, gold 1');
    expect(said).not.toMatch(/^ {2}4, hard, level 4:/m);
    expect(said).toContain('Seen it before:\n  9 (level 9)');
    expect(reported(() => ({ time: 9 }))).toContain('Took over 60s: none');
  });

  it('say that the figures are not there, where the lines have none', () => {
    const said = reported((p) => ({ time: p }));
    expect(said).toContain('Understood: cannot say yet. Not every line says how much gold was taken off.');
    expect(said).toContain('Stuck: not said on every line');
    expect(said).not.toMatch(/gold \d|NaN|undefined/);
  });

  it('have the table with what was stuck and gold, and are made of nothing opened', () => {
    expect(reported(right, true)).toMatch(/^ {2}1, middling, level 1: rated 1, solved.*hints 0, stuck 2, gold 1$/m);
    const empty = reported(() => null);
    expect(empty).toContain('Slow ones: cannot say yet. 0 of the 20');
    expect(empty).toContain('Understood: cannot say yet. 0 gold pieces');
    expect(empty).not.toMatch(/NaN|undefined/);
  });
});

/** Five levels whose spring waits, which is what tells them from the other trials. */
const SPRING: Known[] = made([5]).map((level) => ({ ...level, waits: true }));
/** A tally of them, each right at the first go unless it is said otherwise. */
const goes = (more: (place: number) => Partial<Line> | null = () => ({})) =>
  rows(
    SPRING,
    SPRING.map(({ place }) => {
      const its = more(place);
      return its && { goes: 1, ...its };
    }),
  );

describe('the first go', () => {
  it('holds where four of the five were right the first time the spring was let go, with no hint', () => {
    expect(
      firstGo(
        goes((p) => (p === 5 ? { goes: 3 } : {})),
        5,
      ),
    ).toEqual({ verdict: 'holds', n: 4 });
    expect(
      firstGo(
        goes((p) => (p > 3 ? { goes: 2 } : {})),
        5,
      ),
    ).toEqual({ verdict: 'does not hold', n: 3 });
    expect(
      firstGo(
        goes((p) => (p > 3 ? { hints: 1 } : {})),
        5,
      ),
    ).toEqual({ verdict: 'does not hold', n: 3 });
  });

  it('is not said before all are solved', () => {
    expect(
      firstGo(
        goes((p) => (p === 5 ? { solved: false } : {})),
        5,
      ),
    ).toEqual({ verdict: 'cannot say yet', n: 4 });
    expect(
      firstGo(
        goes((p) => (p === 5 ? null : {})),
        5,
      ).verdict,
    ).toBe('cannot say yet');
  });

  it('is all that the report asks of them', () => {
    const lines = SPRING.map(({ place }) => line(place, { goes: 1 }));
    const said = report(SPRING, [lines], true).join('\n');
    expect(said).toContain(
      'First go: holds. 5 of the 5 were right the first time the spring was let go, with no hint; holds at 4 at least with all solved.',
    );
    expect(said).not.toMatch(/Rating|Kind:|Slow ones|Steps:/);
    expect(said).toContain('goes 1');
  });

  it('is read from a line that counts the goes, and from one that does not', () => {
    const text = ['Clockwork trial: 2 of 5 levels opened, 1 solved'];
    text.push('1 t-1 solved 8s on 2 off 0 clears 0 undos 0 hints 0 stuck 0 gold 0 goes 2 good again');
    text.push('2 t-2 open 5s on 1 off 0 clears 0 undos 0 hints 0 stuck 0 gold 0');
    const [a, b] = read(text.join('\n'), SPRING);
    expect([a.goes, a.felt, a.again, b.goes]).toEqual([2, 'good', true, undefined]);
  });

  it('knows the levels of the spring by their waiting, and a tally of them comes back the same', async () => {
    const file = (await import('../src/trial/spring.json')).default as unknown as TrialFile;
    const known = knownOf(file);
    expect(known.every(({ waits }) => waits)).toBe(true);
    const tally = new Tally(
      known.map(({ id }) => id),
      memoryStore(),
    );
    tally.opened(known[0].id);
    tally.ran();
    tally.solved();
    expect(read(tally.text(), known)).toMatchObject([{ id: known[0].id, goes: 1 }]);
  });
});

/** Five with a wheel that ticks, and how each was tapped. */
const TICKS: Known[] = SPRING.map(({ waits: _, ...level }) => ({ ...level, ticks: true as const }));
const tapped = (more: (place: number) => Partial<Line> | null) =>
  together(
    [
      TICKS.flatMap(({ place }) => {
        const its = more(place);
        return its ? [line(place, { felt: 'good', ...its })] : [];
      }),
    ],
    TICKS,
  ).rows;

describe('whether a wheel that ticks was liked', () => {
  it('holds where four of the five were tapped Good', () => {
    expect(
      liked(
        tapped((p) => (p === 2 ? { felt: 'hard' } : {})),
        5,
      ),
    ).toEqual({ verdict: 'holds', n: 4 });
    expect(
      liked(
        tapped((p) => (p < 3 ? { felt: 'easy' } : {})),
        5,
      ),
    ).toEqual({ verdict: 'does not hold', n: 3 });
    expect(
      liked(
        tapped((p) => (p < 3 ? { felt: null } : {})),
        5,
      ),
    ).toEqual({ verdict: 'does not hold', n: 3 });
  });

  it('is not said before all are solved', () => {
    expect(
      liked(
        tapped((p) => (p === 5 ? { solved: false } : {})),
        5,
      ).verdict,
    ).toBe('cannot say yet');
    expect(
      liked(
        tapped((p) => (p === 5 ? null : {})),
        5,
      ).verdict,
    ).toBe('cannot say yet');
  });

  it('is all that the report asks of them', () => {
    const said = report(TICKS, [TICKS.map(({ place }) => line(place, { felt: 'good' }))], true).join('\n');
    expect(said).toContain('Liked: holds. 5 of the 5 were tapped Good; holds at 4 at least with all solved.');
    expect(said).not.toMatch(/Rating|Kind:|Slow ones|Steps:|First go/);
  });

  it('is asked of the levels that have one, which say so', async () => {
    const known = knownOf((await import('../scripts/trial-step.json')).default as unknown as TrialFile);
    expect(known.length).toBeGreaterThan(0);
    for (const { ticks, has } of known) expect([ticks, has]).toEqual([true, expect.stringContaining('ticks')]);
  });
});
