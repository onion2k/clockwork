/**
 * What came back from a trial: the text a player sent, or a recording from the Mac, read into a line to each level, set
 * beside what was expected of it, and the three questions answered. `felt-check.ts` reads the files. There have been three
 * trials: the sixty, which went by the pretend player's rating, the twenty, which went by the kind of level each is, and
 * twenty more, which ask what the gold on the right pieces did (`plans/gold.md`). Beside them are a handful whose spring
 * waits, which ask one thing: whether the way was right the first time it was let go (`plans/waits.md`). And a
 * handful have a wheel that ticks, which ask whether they were liked (`plans/stepper.md`), and so do the five where it has a
 * stamp to stop for (`plans/stamp.md`).
 */
import { seeded } from '../src/random';
import { FEELS, Tally, type Felt, type Went } from '../src/tally';
import type { TrialFile } from '../src/trial/content';
import { freeHoles, ROOMY, type Grade } from './grade';

/**
 * What it takes to hold, as agreed in `plans/trial.md` before anything was played: the least share of pairs tapped
 * differently that the rating has the right way round, over all pairs and over those within one step alike; the most levels
 * that may be tapped Seen it before; and the most of a step that may be tapped Too hard.
 */
export const LIMITS = { rating: 0.75, again: 3, hard: 0.25 } as const;
/**
 * And of the twenty, as agreed in `plans/twenty.md` before any was played: the least share of pairs of a gentle level and a
 * hard one where the hard one takes longer, and the same two of Seen it before and Too hard. It goes by time and not by taps,
 * since nearly every one of the sixty was tapped Good, and the few that were not had gone by time.
 */
export const GRADED = { kind: 0.7, again: 1, hard: 0.25 } as const;

/**
 * And of the twenty with the gold, as agreed in `plans/gold.md` before any was played: the seconds over which a level was
 * slow and the most that may be, the most gold pieces that may be taken off for good, and the most levels that may be
 * tapped Too easy.
 */
export const GOLDEN = { over: 60, slow: 3, lost: 10, easy: 5 } as const;

/**
 * And of the levels whose spring waits, as agreed in `plans/waits.md` before any was played: the fewest that are to be right
 * the first time the spring is let go, with no hint.
 */
export const FIRST_GO = 4;

/** And of those with a wheel that ticks, as agreed in `plans/stepper.md` before any was played: the fewest to be tapped Good. */
export const LIKED = 4;

/** How often ratings are dealt out at random, and from what, so that the figure is the same every time it is asked for. */
const SHUFFLES = 2000;
const SEED = 1;

export type Verdict = 'holds' | 'does not hold' | 'cannot say yet';
/**
 * A level of the trial: its number, its step from none, its rating, what it has on it in words, and the kind it was made as,
 * where it was made as one.
 */
export interface Known {
  id: string;
  place: number;
  step: number;
  off: number;
  has: string;
  grade: Grade | null;
  roomy: boolean;
  /** Written where its spring waits, which is what tells a trial of those from the rest. */
  waits?: true;
  /** Written where it has a wheel that ticks, which tells those as well. */
  ticks?: true;
}
/**
 * How often a level was at a dead end with its player told which pieces were right, and how many of those were taken off
 * for good. A tally sent before there was gold has neither.
 */
interface Golds {
  stuck?: number;
  gold?: number;
}
/** How one level went, as a tally has it: one sent before there were goes, or from a level with none, says nothing of them. */
export type Line = Omit<Went, keyof Golds | 'goes'> & Golds & { goes?: number; id: string };
/**
 * How one level went beside what is known of it. The pieces its player took off are `taken` here, since `off` is the
 * rating's name in the file the levels were made into.
 */
export type Row = Known & Omit<Line, 'off' | 'id'> & { taken: number };

export function knownOf({ steps }: TrialFile): Known[] {
  let place = 0;
  return steps.flatMap(({ levels }, step) =>
    levels.map((level) => {
      const { id, off, dials, chains, crossed, rusted, rig, toy, grade = null, waits, steps } = level;
      return {
        ...(waits ? { waits: true as const } : {}),
        ...(steps ? { ticks: true as const } : {}),
        id,
        place: ++place,
        step,
        off,
        grade,
        roomy: grade !== null && freeHoles(level) >= ROOMY,
        has: [
          `${dials.length} dial${dials.length === 1 ? '' : 's'}`,
          chains ? (crossed ? 'belt' : 'chain') : null,
          rusted.length ? 'rusted' : null,
          steps ? 'ticks' : null,
          rig?.kind ?? toy,
        ]
          .filter(Boolean)
          .join(', '),
      };
    }),
  );
}

/** Which of the trials there have been a file is of, the first to the last, by the levels it names. */
export const whose = (text: string, trials: readonly Known[][]): Known[] =>
  trials.find((known) => known.some(({ id }) => text.includes(id))) ?? trials.at(-1)!;

const HEADER = /^Clockwork trial: (\d+) of \d+ levels opened, (\d+) solved$/;
const LINE =
  /^(\d+) (\S+) (solved|open) (\d+)s on (\d+) off (\d+) clears (\d+) undos (\d+) hints (\d+)(?: stuck (\d+) gold (\d+))?(?: goes (\d+))?(?: (easy|good|hard))?( again)?$/;

const refuse = (line: number, why: string): never => {
  throw new Error(`line ${line}: ${why}`);
};

/** The text that `Tally.text()` sends, as it comes out of a phone's paste. */
function readText(text: string, known: readonly Known[]): Line[] {
  const places = new Map(known.map(({ id, place }) => [id, place]));
  const lines: Line[] = [];
  let header: { at: number; opened: number; solved: number } | null = null;
  text.split('\n').forEach((raw, i) => {
    const said = raw.trim().replace(/\s+/g, ' ');
    if (!said) return;
    const at = i + 1;
    if (!header) {
      const [, opened, solved] = HEADER.exec(said) ?? refuse(at, `cannot be read: ${said}`);
      header = { at, opened: +opened, solved: +solved };
      return;
    }
    const [, n, id, state, time, on, off, clears, undos, hints, stuck, gold, goes, felt, again] =
      LINE.exec(said) ?? refuse(at, `cannot be read: ${said}`);
    const place = places.get(id) ?? refuse(at, `no level ${id}: ${said}`);
    if (+n !== place) refuse(at, `${id} is level ${place}: ${said}`);
    if (lines.some((line) => line.id === id)) refuse(at, `${id} is there twice: ${said}`);
    lines.push({
      id,
      solved: state === 'solved',
      time: +time,
      on: +on,
      off: +off,
      clears: +clears,
      undos: +undos,
      hints: +hints,
      ...(stuck ? { stuck: +stuck, gold: +gold } : {}),
      ...(goes ? { goes: +goes } : {}),
      felt: (felt as Felt | undefined) ?? null,
      again: Boolean(again),
    });
  });
  const said = header as { at: number; opened: number; solved: number } | null;
  if (!said) throw new Error('there is no first line: not a tally');
  const solved = lines.filter((line) => line.solved).length;
  if (said.opened !== lines.length || said.solved !== solved)
    refuse(
      said.at,
      `says ${said.opened} opened and ${said.solved} solved, and what follows has ${lines.length} opened and ` +
        `${solved} solved: was it cut short?`,
    );
  return lines;
}

const parsed = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
};
const isObject = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

/**
 * A session recorded on the Mac: its last tally line is how the tally stood at the end. It is turned into the text that
 * would have been sent, so that there is one reader.
 */
function readRecording(text: string, known: readonly Known[]): Line[] {
  const all = text.trimEnd().split('\n');
  const ids = known.map(({ id }) => id);
  let last: { at: number; kept: unknown } | null = null;
  for (const [i, raw] of all.entries()) {
    if (!raw.trim()) continue;
    const line = parsed(raw);
    // only the last may have been cut off in the middle of being written
    if (line === undefined && i < all.length - 1) refuse(i + 1, `cannot be read: ${raw.trim()}`);
    if (isObject(line) && line.what === 'tally') last = { at: i + 1, kept: line.kept };
  }
  if (!last) throw new Error('there is no tally line in this recording');
  const { at, kept } = last;
  const levels = typeof kept === 'string' ? parsed(kept) : undefined;
  if (typeof kept !== 'string' || !isObject(levels)) return refuse(at, 'cannot be read: its tally is not one');
  // the tally lets go of a level it does not know without a word, so it is asked for here
  for (const id of Object.keys(levels)) if (!ids.includes(id)) refuse(at, `no level ${id}`);
  return readText(new Tally(ids, { load: () => kept, store: () => {} }).text(), known);
}

export const read = (text: string, known: readonly Known[]): Line[] =>
  text.trimStart().startsWith('{') ? readRecording(text, known) : readText(text, known);

/**
 * The files of one player, in the order they were played, with each level counted once: by the first that has it solved,
 * or, where none has, by the one with the most time on it.
 */
export function together(files: readonly (readonly Line[])[], known: readonly Known[]) {
  let shared = 0;
  const rows = known.flatMap((level): Row[] => {
    const had = files.flatMap((lines) => lines.filter((line) => line.id === level.id));
    if (!had.length) return [];
    if (had.length > 1) shared++;
    const best = had.find((line) => line.solved) ?? [...had].sort((a, b) => b.time - a.time)[0];
    const { off: taken, ...went } = best;
    return [{ ...went, ...level, taken }];
  });
  return { rows, shared };
}

export interface Share {
  right: number;
  pairs: number;
  /** How many of the pairs were rated the same, which is not the right way round. */
  ties: number;
}

/**
 * Of every pair of solved levels that `told` tells apart, or only those in one step, how many the rating has the right
 * way round: the greater rating to the one told the greater.
 */
export function share(
  rows: readonly Row[],
  told: (row: Row) => number | null,
  within = false,
  missed?: (a: Row, b: Row) => void,
): Share {
  const judged = rows.flatMap((row) => {
    const value = row.solved ? told(row) : null;
    return value === null ? [] : [{ row, value }];
  });
  const found = { right: 0, pairs: 0, ties: 0 };
  judged.forEach((a, i) => {
    for (const b of judged.slice(i + 1)) {
      if (a.value === b.value || (within && a.row.step !== b.row.step)) continue;
      found.pairs++;
      if (a.row.off === b.row.off) found.ties++;
      if ((a.row.off - b.row.off) * (a.value - b.value) > 0) found.right++;
      else missed?.(a.row, b.row);
    }
  });
  return found;
}

const tap = (row: Row) => (row.felt ? FEELS.indexOf(row.felt) : null);
const time = (row: Row) => row.time;

/**
 * How often the ratings, dealt out at random among the tapped levels, would do as well: over all pairs, and over those
 * within one step. Each is nothing where there is no such pair.
 */
export function chance(rows: readonly Row[]) {
  const tapped = rows.filter((row) => row.solved && row.felt);
  const real = [share(tapped, tap), share(tapped, tap, true)];
  const asWell = [0, 0];
  const random = seeded(SEED);
  const offs = tapped.map((row) => row.off);
  for (let n = 0; n < SHUFFLES; n++) {
    for (let i = offs.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [offs[i], offs[j]] = [offs[j], offs[i]];
    }
    const dealt = tapped.map((row, i) => ({ ...row, off: offs[i] }));
    real.forEach(({ right }, k) => {
      if (share(dealt, tap, k === 1).right >= right) asWell[k]++;
    });
  }
  const [all, within] = real.map(({ pairs }, k) => (pairs ? asWell[k] / SHUFFLES : null));
  return { all, within };
}

const under = ({ right, pairs }: Share) => pairs > 0 && right < LIMITS.rating * pairs;

/**
 * Whether the rating is right, out of so many levels there are to play. Nothing is said of it before they are all solved: the
 * ratings of the first step lie so near each other that a player who goes by them, only not exactly, is mostly failed by
 * those alone.
 */
export function rating(rows: readonly Row[], levels: number) {
  const all = share(rows, tap);
  const within = share(rows, tap, true);
  // a player who only finds each step harder than the last has most of all the pairs right, so each share is asked for
  const short = [...(under(all) ? ['all pairs'] : []), ...(under(within) ? ['within one step'] : [])];
  const done = rows.filter((row) => row.solved).length === levels;
  const said = done && (short.length > 0 || within.pairs > 0);
  const verdict: Verdict = !said ? 'cannot say yet' : short.length ? 'does not hold' : 'holds';
  return {
    verdict,
    short,
    all,
    within,
    time: share(rows, time),
    timeWithin: share(rows, time, true),
    chance: chance(rows),
  };
}

/** Whether the levels felt different, out of so many there are to play, with so many at the most seen before. */
export function different(rows: readonly Row[], levels: number, most: number = LIMITS.again) {
  const solved = rows.filter((row) => row.solved);
  const again = solved.filter((row) => row.again).length;
  const verdict: Verdict = again > most ? 'does not hold' : solved.length === levels ? 'holds' : 'cannot say yet';
  return { verdict, again, solved: solved.length };
}

/** The middle one, and not the mean: a phone left lying face up runs a level's clock on for as long as it lies there. */
function median(values: number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  if (!sorted.length) return null;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

/** How some of the levels went between them. */
function figured(levels: readonly Known[], rows: readonly Row[]) {
  const opened = rows.filter((row) => levels.some(({ id }) => id === row.id));
  const solved = opened.filter((row) => row.solved);
  const felt = (which: Felt) => solved.filter((row) => row.felt === which).length;
  const sum = (what: 'hints' | 'clears' | 'undos') => opened.reduce((n, row) => n + row[what], 0);
  return {
    levels: levels.length,
    solved: solved.length,
    median: median(solved.map(time)),
    taken: median(solved.map((row) => row.taken)),
    easy: felt('easy'),
    good: felt('good'),
    hard: felt('hard'),
    hints: sum('hints'),
    clears: sum('clears'),
    undos: sum('undos'),
  };
}

export function steps(rows: readonly Row[], known: readonly Known[]) {
  const figures = [...new Set(known.map(({ step }) => step))].map((step) => ({
    step,
    ...figured(
      known.filter((level) => level.step === step),
      rows,
    ),
  }));
  const all = figures.every((f) => f.solved === f.levels);
  // too hard of the whole step cannot be made good by playing the rest of it, so it is said at once, and a time is not
  const short = figures.flatMap((f, i) => [
    ...(f.hard > LIMITS.hard * f.levels ? [`step ${f.step + 1} has ${f.hard} of ${f.levels} Too hard`] : []),
    ...(all && i > 0 && f.median! <= figures[i - 1].median!
      ? [`step ${f.step + 1} took no longer than step ${f.step}`]
      : []),
  ]);
  const verdict: Verdict = short.length ? 'does not hold' : all ? 'holds' : 'cannot say yet';
  return { verdict, short, steps: figures };
}

/** Of every pair of a gentle level and a hard one, both solved, how many had the hard one take longer. */
export function kinds(rows: readonly Row[], levels: number): Share & { verdict: Verdict } {
  const solved = rows.filter((row) => row.solved);
  const found = { right: 0, pairs: 0, ties: 0 };
  for (const hard of solved.filter((row) => row.grade === 'hard'))
    for (const gentle of solved.filter((row) => row.grade === 'gentle')) {
      found.pairs++;
      if (hard.time > gentle.time) found.right++;
      else if (hard.time === gentle.time) found.ties++;
    }
  const verdict: Verdict =
    solved.length < levels ? 'cannot say yet' : found.right < GRADED.kind * found.pairs ? 'does not hold' : 'holds';
  return { verdict, ...found };
}

/** Whether the second half of them took longer than the first, by the middle one of each, and few were too hard. */
export function climb(rows: readonly Row[], known: readonly Known[]) {
  const half = known.length / 2;
  const first = figured(known.slice(0, half), rows),
    last = figured(known.slice(half), rows);
  const all = first.solved + last.solved === known.length,
    hard = first.hard + last.hard;
  const short = [
    ...(hard > GRADED.hard * known.length ? [`${hard} of ${known.length} were Too hard`] : []),
    ...(all && last.median! <= first.median! ? [`the last ten took no longer`] : []),
  ];
  const verdict: Verdict = short.length ? 'does not hold' : all ? 'holds' : 'cannot say yet';
  return { verdict, short, first: first.median, last: last.median, hard };
}

/**
 * The three questions of the gold. None is answered before every level is solved, and what was understood cannot be
 * where a line says nothing of the gold.
 */
export function golden(rows: readonly Row[], levels: number) {
  const done = rows.filter((row) => row.solved).length === levels;
  const answered = (n: number | null, most: number) => {
    const verdict: Verdict = !done || n === null ? 'cannot say yet' : n > most ? 'does not hold' : 'holds';
    return { verdict, n };
  };
  const lost = rows.every((row) => row.gold !== undefined) ? rows.reduce((sum, row) => sum + row.gold!, 0) : null;
  return {
    slow: answered(rows.filter((row) => row.time > GOLDEN.over).length, GOLDEN.slow),
    understood: answered(lost, GOLDEN.lost),
    easy: answered(rows.filter((row) => row.felt === 'easy').length, GOLDEN.easy),
  };
}

/**
 * Whether the way was looked at and not tried: how many of so many levels were right the first time the spring was let go,
 * with no hint. Nothing is said of it before they are all solved.
 */
export function firstGo(rows: readonly Row[], levels: number): { verdict: Verdict; n: number } {
  const n = rows.filter((row) => row.solved && row.goes === 1 && row.hints === 0).length;
  const done = rows.filter((row) => row.solved).length === levels;
  return { verdict: !done ? 'cannot say yet' : n >= FIRST_GO ? 'holds' : 'does not hold', n };
}

/** Whether they were liked: how many of so many levels were tapped Good. Nothing is said of it before they are all solved. */
export function liked(rows: readonly Row[], levels: number): { verdict: Verdict; n: number } {
  const n = rows.filter((row) => row.solved && row.felt === 'good').length;
  const done = rows.filter((row) => row.solved).length === levels;
  return { verdict: !done ? 'cannot say yet' : n >= LIKED ? 'holds' : 'does not hold', n };
}

/** Those that went against their kind: gentle ones slower than the middle hard one, and hard ones quicker than the middle gentle one. */
function against(rows: readonly Row[], known: readonly Known[]): Row[] {
  const middle = (grade: Known['grade']) =>
    figured(
      known.filter((level) => level.grade === grade),
      rows,
    ).median;
  const [gentle, hard] = [middle('gentle'), middle('hard')];
  if (gentle === null || hard === null) return [];
  return rows.filter((row) => row.solved && (row.grade === 'hard' ? row.time < gentle : row.time > hard));
}

/**
 * Those the rating was most wrong about: the ones in the most pairs within a step that it had the wrong way round, since
 * a pair across two steps is mostly the steps' doing.
 */
export function mostWrong(rows: readonly Row[], most = 6) {
  const wrong = new Map<Row, number>();
  share(rows, tap, true, (a, b) => {
    for (const row of [a, b]) wrong.set(row, (wrong.get(row) ?? 0) + 1);
  });
  return [...wrong]
    .map(([row, n]) => ({ row, wrong: n }))
    .sort((a, b) => b.wrong - a.wrong || a.row.place - b.row.place)
    .slice(0, most);
}

/** Rounded down, so that a share just short of its limit is never shown as having reached it. */
const percent = (part: number) => `${Math.floor(100 * part)}%`;
const shown = ({ right, pairs, ties }: Share) =>
  pairs ? `${percent(right / pairs)} (${right} of ${pairs} pairs, ${ties} rated the same)` : 'no pairs yet';
const often = (part: number | null) => (part === null ? 'no pairs yet' : `${(100 * part).toFixed(1)}% of the time`);
/** What an answer falls short in, or has so far. */
const short = (found: { verdict: Verdict; short: readonly string[] }) =>
  found.short.length
    ? ` Short${found.verdict === 'cannot say yet' ? ' so far' : ''}: ${found.short.join(' and ')}.`
    : '';
const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

const seconds = (n: number | null) => (n === null ? 'none' : `${n}s`);
const told = (name: string, f: ReturnType<typeof figured>) =>
  `${name}: ${f.solved} of ${f.levels} solved, median ${seconds(f.median)}, ` +
  `easy ${f.easy}, good ${f.good}, hard ${f.hard}, hints ${f.hints}, clears ${f.clears}, undos ${f.undos}`;
const what = (row: Known) => `${row.place}, ${row.grade ?? `step ${row.step + 1}`}, ${row.has}: rated ${row.off}`;
const how = (row: Row) =>
  `tapped ${[row.felt, row.again ? 'again' : null].filter(Boolean).join(' ') || 'nothing'}, ${row.time}s, ` +
  `took off ${row.taken}`;
const seen = ({ verdict, again, solved }: ReturnType<typeof different>, of: number, most: number) =>
  `Different: ${verdict}. ${again} tapped Seen it before, ${solved} of ${of} solved; holds at ${most} at most with all solved.`;

/** What was asked of the sixty, answered. */
function sixty(rows: readonly Row[], known: readonly Known[]): string[] {
  const rate = rating(rows, known.length);
  const by = steps(rows, known);
  const wrong = mostWrong(rows);
  return [
    `Rating: ${rate.verdict}. Pairs tapped differently the right way round: all ${shown(rate.all)}, ` +
      `within one step ${shown(rate.within)}; each is to be ${percent(LIMITS.rating)} with all solved.${short(rate)}`,
    seen(different(rows, known.length), known.length, LIMITS.again),
    `Steps: ${by.verdict}. Each is to take longer than the one before, and at most ${percent(LIMITS.hard)} of each ` +
      `be tapped Too hard.${short(by)}`,
    '',
    'Not judged:',
    `  told apart by time, all pairs: ${shown(rate.time)}`,
    `  told apart by time, within one step: ${shown(rate.timeWithin)}`,
    `  a rating dealt at random does as well over all pairs ${often(rate.chance.all)}, ` +
      `within one step ${often(rate.chance.within)}`,
    '',
    ...by.steps.map((f) => told(`Step ${f.step + 1}`, f)),
    '',
    'The rating was most wrong about, within a step:' + (wrong.length ? '' : ' none'),
    ...wrong.map(({ row, wrong: n }) => `  ${what(row)}, ${how(row)}, in ${plural(n, 'wrong pair')}`),
  ];
}

/** What was asked of the twenty, answered. */
function twenty(rows: readonly Row[], known: readonly Known[]): string[] {
  const kind = kinds(rows, known.length);
  const up = climb(rows, known);
  const odd = against(rows, known);
  const of = (which: (level: Known) => boolean) => figured(known.filter(which), rows);
  const hard = (name: string, f: ReturnType<typeof figured>) =>
    `  ${name}: ${f.solved} of ${f.levels} solved, median ${seconds(f.median)}, took off ${f.taken ?? 'none'} by the middle one`;
  return [
    `Kind: ${kind.verdict}. The hard one took longer in ${kind.right} of ${kind.pairs} pairs, ${kind.ties} took as long; ` +
      `holds at ${Math.round(100 * GRADED.kind)} in 100 with all solved.`,
    `Climb: ${up.verdict}. The first ten took ${seconds(up.first)} by the middle one and the last ten ${seconds(up.last)}, ` +
      `${up.hard} were tapped Too hard; the last are to take longer, and at most ${GRADED.hard * known.length} be too hard.` +
      short(up),
    seen(different(rows, known.length, GRADED.again), known.length, GRADED.again),
    '',
    'Not judged:',
    hard(
      'roomy hard ones',
      of((level) => level.grade === 'hard' && level.roomy),
    ),
    hard(
      'other hard ones',
      of((level) => level.grade === 'hard' && !level.roomy),
    ),
    `  the old rating, by time, all pairs: ${shown(share(rows, time))}`,
    '',
    told(
      'Gentle',
      of((level) => level.grade === 'gentle'),
    ),
    told(
      'Hard',
      of((level) => level.grade === 'hard'),
    ),
    '',
    'Went against their kind:' + (odd.length ? '' : ' none'),
    ...odd.map((row) => `  ${what(row)}, ${how(row)}`),
  ];
}

const goldOf = (row: Row) => (row.stuck === undefined ? '' : `, stuck ${row.stuck}, gold ${row.gold}`);

/** What was asked of the twenty with the gold, answered. */
function gold(rows: readonly Row[], known: readonly Known[]): string[] {
  const { slow, understood, easy } = golden(rows, known.length);
  const long = rows.filter((row) => row.time > GOLDEN.over);
  const all = rows.every((row) => row.stuck !== undefined);
  const stuck = rows.filter((row) => row.stuck);
  const times = stuck.reduce((sum, row) => sum + row.stuck!, 0);
  return [
    `Slow ones: ${slow.verdict}. ${slow.n} of the ${known.length} took over ${GOLDEN.over}s; ` +
      `holds at ${GOLDEN.slow} at most with all solved.`,
    `Understood: ${understood.verdict}. ` +
      (understood.n === null
        ? 'Not every line says how much gold was taken off.'
        : `${understood.n} gold pieces were taken off for good; holds at ${GOLDEN.lost} at most with all solved.`),
    `Not easy: ${easy.verdict}. ${easy.n} tapped Too easy; holds at ${GOLDEN.easy} at most with all solved.`,
    '',
    'Not judged:',
    all
      ? `  Stuck: ${plural(stuck.length, 'level')}, ${plural(times, 'time')} in all`
      : '  Stuck: not said on every line',
    `  ${told('All', figured(known, rows))}`,
    '',
    `Took over ${GOLDEN.over}s:` + (long.length ? '' : ' none'),
    ...long.map((row) => `  ${row.place}, ${row.grade}, ${row.has}: ${how(row)}${goldOf(row)}`),
  ];
}

/** What was asked of those whose spring waits, answered. */
function spring(rows: readonly Row[], known: readonly Known[]): string[] {
  const { verdict, n } = firstGo(rows, known.length);
  return [
    `First go: ${verdict}. ${n} of the ${known.length} were right the first time the spring was let go, with no hint; ` +
      `holds at ${FIRST_GO} at least with all solved.`,
    '',
  ];
}

/** What was asked of those with a wheel that ticks, answered. The rest of what is asked of it is asked of the player. */
function ticking(rows: readonly Row[], known: readonly Known[]): string[] {
  const { verdict, n } = liked(rows, known.length);
  return [
    `Liked: ${verdict}. ${n} of the ${known.length} were tapped Good; holds at ${LIKED} at least with all solved.`,
    '',
  ];
}

/**
 * Which questions a set of levels was made to answer, by what they were chosen as: the sixty have no kind, the twenty have
 * gentle ones among them, and the twenty with the gold have none, for nothing on them is rusted.
 */
function asked(known: readonly Known[]) {
  if (known.every(({ waits }) => waits)) return spring;
  if (known.every(({ ticks }) => ticks)) return ticking;
  if (known.every(({ grade }) => !grade)) return sixty;
  return known.some(({ grade }) => grade === 'gentle') ? twenty : gold;
}

/** All that the command prints, a line to each. */
export function report(known: readonly Known[], files: readonly (readonly Line[])[], table: boolean): string[] {
  const { rows, shared } = together(files, known);
  const solved = rows.filter((row) => row.solved);
  const open = rows.filter((row) => !row.solved);
  const again = solved.filter((row) => row.again);
  const said = [
    `${rows.length} of ${known.length} levels opened, ${solved.length} solved, ` +
      `${solved.filter((row) => row.felt).length} tapped` +
      (files.length > 1 ? `; ${plural(shared, 'level')} ${shared === 1 ? 'was' : 'were'} in more than one file` : ''),
    `Opened and not solved: ${open.map((row) => `${row.place} (${row.time}s)`).join(', ') || 'none'}`,
    '',
    ...asked(known)(rows, known),
    'Seen it before:' + (again.length ? '' : ' none'),
    ...again.map((row) => `  ${row.place} (${row.has})`),
  ];
  if (!table) return said;
  return [
    ...said,
    'Every level:',
    ...known.map((level) => {
      const row = rows.find((r) => r.id === level.id);
      if (!row) return `  ${what(level)}, not opened`;
      return (
        `  ${what(row)}, ${row.solved ? 'solved' : 'open'}, ${how(row)}, ` +
        `on ${row.on}, clears ${row.clears}, undos ${row.undos}, hints ${row.hints}` +
        (asked(known) === gold ? goldOf(row) : '') +
        (asked(known) === spring ? `, goes ${row.goes ?? 0}` : '')
      );
    }),
  ];
}
