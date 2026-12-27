/**
 * What came back from a trial: the text a player sent, or a recording from the Mac, read into a line to each level, set
 * beside the pretend player's rating of it, and the three questions answered. `felt-check.ts` reads the files.
 */
import { seeded } from '../src/random';
import { FEELS, Tally, type Felt, type Went } from '../src/tally';
import type { TrialFile } from '../src/trial/content';

/**
 * What it takes to hold, as agreed in `plans/trial.md` before anything was played: the least share of pairs tapped
 * differently that the rating has the right way round, over all pairs and over those within one step alike; the most levels
 * that may be tapped Seen it before; and the most of a step that may be tapped Too hard.
 */
export const LIMITS = { rating: 0.75, again: 3, hard: 0.25 } as const;

/** How often ratings are dealt out at random, and from what, so that the figure is the same every time it is asked for. */
const SHUFFLES = 2000;
const SEED = 1;

export type Verdict = 'holds' | 'does not hold' | 'cannot say yet';
/** A level of the trial: its number, its step from none, its rating, and what it has on it in words. */
export interface Known {
  id: string;
  place: number;
  step: number;
  off: number;
  has: string;
}
/** How one level went, as a tally has it. */
export type Line = Went & { id: string };
/**
 * How one level went beside what is known of it. The pieces its player took off are `taken` here, since `off` is the
 * rating's name in the file the levels were made into.
 */
export type Row = Known & Omit<Went, 'off'> & { taken: number };

export function knownOf({ steps }: TrialFile): Known[] {
  let place = 0;
  return steps.flatMap(({ levels }, step) =>
    levels.map(({ id, off, dials, chains, crossed, rusted, rig, toy }) => ({
      id,
      place: ++place,
      step,
      off,
      has: [
        `${dials.length} dial${dials.length === 1 ? '' : 's'}`,
        chains ? (crossed ? 'belt' : 'chain') : null,
        rusted.length ? 'rusted' : null,
        rig?.kind ?? toy,
      ]
        .filter(Boolean)
        .join(', '),
    })),
  );
}

const HEADER = /^Clockwork trial: (\d+) of \d+ levels opened, (\d+) solved$/;
const LINE =
  /^(\d+) (\S+) (solved|open) (\d+)s on (\d+) off (\d+) clears (\d+) undos (\d+) hints (\d+)(?: (easy|good|hard))?( again)?$/;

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
    const [, n, id, state, time, on, off, clears, undos, hints, felt, again] =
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

/** Whether the levels felt different, out of so many there are to play. */
export function different(rows: readonly Row[], levels: number) {
  const solved = rows.filter((row) => row.solved);
  const again = solved.filter((row) => row.again).length;
  const verdict: Verdict =
    again > LIMITS.again ? 'does not hold' : solved.length === levels ? 'holds' : 'cannot say yet';
  return { verdict, again, solved: solved.length };
}

/** The middle one, and not the mean: a phone left lying face up runs a level's clock on for as long as it lies there. */
function median(values: number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  if (!sorted.length) return null;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

export function steps(rows: readonly Row[], known: readonly Known[]) {
  const figures = [...new Set(known.map(({ step }) => step))].map((step) => {
    const opened = rows.filter((row) => row.step === step);
    const solved = opened.filter((row) => row.solved);
    const felt = (which: Felt) => solved.filter((row) => row.felt === which).length;
    const sum = (what: 'hints' | 'clears' | 'undos') => opened.reduce((n, row) => n + row[what], 0);
    return {
      step,
      levels: known.filter((level) => level.step === step).length,
      solved: solved.length,
      median: median(solved.map(time)),
      easy: felt('easy'),
      good: felt('good'),
      hard: felt('hard'),
      hints: sum('hints'),
      clears: sum('clears'),
      undos: sum('undos'),
    };
  });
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

/** All that the command prints, a line to each. */
export function report(known: readonly Known[], files: readonly (readonly Line[])[], table: boolean): string[] {
  const { rows, shared } = together(files, known);
  const solved = rows.filter((row) => row.solved);
  const open = rows.filter((row) => !row.solved);
  const rate = rating(rows, known.length);
  const same = different(rows, known.length);
  const by = steps(rows, known);
  const again = solved.filter((row) => row.again);
  const wrong = mostWrong(rows);
  const what = (row: Known) => `${row.place}, step ${row.step + 1}, ${row.has}: rated ${row.off}`;
  const how = (row: Row) =>
    `tapped ${[row.felt, row.again ? 'again' : null].filter(Boolean).join(' ') || 'nothing'}, ${row.time}s, ` +
    `took off ${row.taken}`;

  const said = [
    `${rows.length} of ${known.length} levels opened, ${solved.length} solved, ` +
      `${solved.filter((row) => row.felt).length} tapped` +
      (files.length > 1 ? `; ${plural(shared, 'level')} ${shared === 1 ? 'was' : 'were'} in more than one file` : ''),
    `Opened and not solved: ${open.map((row) => `${row.place} (${row.time}s)`).join(', ') || 'none'}`,
    '',
    `Rating: ${rate.verdict}. Pairs tapped differently the right way round: all ${shown(rate.all)}, ` +
      `within one step ${shown(rate.within)}; each is to be ${percent(LIMITS.rating)} with all solved.${short(rate)}`,
    `Different: ${same.verdict}. ${same.again} tapped Seen it before, ${same.solved} of ${known.length} solved; ` +
      `holds at ${LIMITS.again} at most with all solved.`,
    `Steps: ${by.verdict}. Each is to take longer than the one before, and at most ${percent(LIMITS.hard)} of each ` +
      `be tapped Too hard.${short(by)}`,
    '',
    'Not judged:',
    `  told apart by time, all pairs: ${shown(rate.time)}`,
    `  told apart by time, within one step: ${shown(rate.timeWithin)}`,
    `  a rating dealt at random does as well over all pairs ${often(rate.chance.all)}, ` +
      `within one step ${often(rate.chance.within)}`,
    '',
    ...by.steps.map(
      (f) =>
        `Step ${f.step + 1}: ${f.solved} of ${f.levels} solved, median ${f.median === null ? 'none' : `${f.median}s`}, ` +
        `easy ${f.easy}, good ${f.good}, hard ${f.hard}, hints ${f.hints}, clears ${f.clears}, undos ${f.undos}`,
    ),
    '',
    'The rating was most wrong about, within a step:' + (wrong.length ? '' : ' none'),
    ...wrong.map(({ row, wrong: n }) => `  ${what(row)}, ${how(row)}, in ${plural(n, 'wrong pair')}`),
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
        `on ${row.on}, clears ${row.clears}, undos ${row.undos}, hints ${row.hints}`
      );
    }),
  ];
}
