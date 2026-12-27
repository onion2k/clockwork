/**
 * Which twenty of the pool are played after the first sixty, and in what order:
 * ten gentle and ten hard (`grade.ts`), by the rules in `plans/twenty.md`.
 *
 * It goes as `steps.ts` does: what is wrong with a choice is one function,
 * `broken`, the choosing makes that as little as it can by changing one thing at
 * a time, and the same function then says what it could not put right. Nothing
 * here asks what the pretend player made of a level, for its figure is what the
 * grade is tried against.
 */
import { TOYS, type Level } from '../src/level';
import { seeded, type Random } from '../src/random';
import type { MadeLevel } from '../src/trial/content';
import { alike, finished, type Thing } from './alike';
import { freeHoles, gradeOf, ROOMY } from './grade';
import type { PoolIdea } from './pool';
import { featured, KEYS, named, options, RULES, type Choice, type Features, type Option } from './steps';

export const TWENTY = {
  /** How many of each of the two grades, and how many of those have a machine. */
  each: 10,
  machines: 5,
  /** How many gentle ones it opens with. */
  opening: 2,
  /** How many of the first ten are gentle, and of the last ten hard. */
  half: 7,
  /** The most of one grade running. */
  run: 4,
  /** How many of the hard ones are roomy, and how many free holes that is. */
  roomy: 5,
  free: ROOMY,
  /** How far apart the mean pieces of the two grades may be. */
  pieces: 0.5,
  /** The most of two finished trains that may be the same, of all there is on both. */
  alike: 0.5,
} as const;

const GRADES = ['gentle', 'hard'] as const;

export interface Chosen extends Choice {
  readonly grade: ReturnType<typeof gradeOf>;
  /** The holes with none of the level's own wheels on. */
  readonly free: number;
  /** What is on it when it is done. */
  readonly train: readonly Thing[];
}

/** What the sixty used up: their ideas, each machine or toy with the speed and tray it had, and how each looked when done. */
export interface Had {
  readonly ideas: ReadonlySet<string>;
  readonly carried: ReadonlySet<string>;
  readonly trains: readonly { readonly kind: string; readonly train: readonly Thing[] }[];
}

export const carried = (kind: string, { speed }: Features, { tray }: Level): string =>
  JSON.stringify([kind, speed, tray]);

/**
 * An idea was used where any of its plates is one of the sixty's, told by what a plate is before anything is put under
 * it. The file does not say which idea a level came from. It was used as well where it looks the same when it is done,
 * mirrored or turned or read from its other end.
 */
export function had(pool: readonly PoolIdea[], before: readonly MadeLevel[]): Had {
  const plate = ({ holes, dials, rusted, tray }: Level | MadeLevel) => JSON.stringify([holes, dials, rusted, tray]);
  const plates = new Set(before.map(plate));
  const whole = before.map((made) => ({
    kind: made.rig?.kind ?? made.toy!,
    level: { ...made, name: '', tells: '' },
    answer: made.answers[0],
  }));
  const trains = whole.map(({ kind, level, answer }) => ({ kind, train: finished(level, answer) }));
  // only those with all the same things on them can be the same, which is few to be laid over each other
  const things = (train: readonly Thing[]) =>
    train
      .map(({ is }) => is)
      .sort()
      .join();
  const by = new Map<string, (readonly Thing[])[]>();
  for (const { train } of trains) by.set(things(train), [...(by.get(things(train)) ?? []), train]);
  const again = (train: readonly Thing[]) => by.get(things(train))?.some((t) => alike(train, t, true) === 1) ?? false;
  return {
    ideas: new Set(
      pool
        .filter((i) => i.plates.some((p) => plates.has(plate(p.level)) || again(finished(p.level, p.answers[0]))))
        .map((i) => i.idea),
    ),
    carried: new Set(whole.map(({ kind, level, answer }) => carried(kind, featured(level, answer), level))),
    trains,
  };
}

export type Rule =
  | 'count'
  | 'one dial'
  | 'opening'
  | 'last'
  | 'first ten'
  | 'last ten'
  | 'run'
  | 'roomy'
  | 'halves'
  | 'idea twice'
  | 'tried idea'
  | 'own'
  | 'had'
  | 'machines'
  | 'pieces'
  | 'neighbours alike'
  | 'alike';

export interface Broken {
  readonly rule: Rule;
  readonly by: number;
  readonly said: string;
}

/** How bad a piece of each rule is against the others, for the choosing. */
const WEIGHT: Record<Rule, number> = {
  count: 1000,
  'one dial': 1000,
  'idea twice': 1000,
  'tried idea': 1000,
  opening: 20,
  last: 20,
  'first ten': 20,
  'last ten': 20,
  run: 20,
  roomy: 30,
  halves: 30,
  own: 50,
  had: 50,
  machines: 30,
  pieces: 50,
  'neighbours alike': 20,
  alike: 100,
};

/** What `alike` says of two trains, which the choosing asks of the same ones hundreds of thousands of times. */
const known = [false, true].map(() => new WeakMap<readonly Thing[], WeakMap<readonly Thing[], number>>());
function likeness(one: readonly Thing[], other: readonly Thing[], turned: boolean): number {
  const of = known[Number(turned)];
  let by = of.get(one);
  if (!by) of.set(one, (by = new WeakMap()));
  let found = by.get(other);
  if (found === undefined) by.set(other, (found = alike(one, other, turned)));
  return found;
}

type Tell = (rule: Rule, by: number, said: () => string) => void;

/** Each rule that is not kept, told as it is found. */
function judged(levels: readonly Chosen[], { ideas, carried: old, trains }: Had, tell: Tell): void {
  const seen = new Set<string>(),
    kinds = new Set<string>();
  let running = 0;
  for (let i = 0; i < levels.length; i++) {
    const c = levels[i],
      here = () => `level ${i + 1}`;
    if (c.features.dials !== 1) tell('one dial', 1, () => `${here()} has ${c.features.dials} dials`);
    if (seen.has(c.idea)) tell('idea twice', 1, () => `${here()} is an idea already there`);
    seen.add(c.idea);
    if (ideas.has(c.idea)) tell('tried idea', 1, () => `${here()} is an idea of the sixty`);
    if (kinds.has(c.kind)) tell('own', 1, () => `${here()} has ${c.kind}, as one before it has`);
    kinds.add(c.kind);
    if (old.has(carried(c.kind, c.features, c.level)))
      tell('had', 1, () => `${here()} has ${c.kind} at the speed and tray the sixty had it`);
    // as they lie; and turned any way for the one just before it, or for the same machine in the sixty
    for (let j = 0; j < i; j++) {
      const over = likeness(c.train, levels[j].train, j === i - 1) - TWENTY.alike;
      if (over > 1e-9) tell('alike', over, () => `${here()} looks as level ${j + 1} does when they are done`);
    }
    for (let j = 0; j < trains.length; j++) {
      const over = likeness(c.train, trains[j].train, trains[j].kind === c.kind) - TWENTY.alike;
      if (over > 1e-9) tell('alike', over, () => `${here()} looks as level ${j + 1} of the sixty did when it was done`);
    }
    if (i < TWENTY.opening && c.grade !== 'gentle') tell('opening', 1, () => `${here()} is ${c.grade}`);
    running = i && levels[i - 1].grade === c.grade ? running + 1 : 1;
    if (running > TWENTY.run) tell('run', 1, () => `${here()} is the ${running}th ${c.grade} running`);
    if (!i) continue;
    let differ = 0;
    for (const key of KEYS) if (levels[i - 1].features[key] !== c.features[key]) differ++;
    if (differ < RULES.differ)
      tell('neighbours alike', RULES.differ - differ, () => `levels ${i} and ${i + 1} differ in ${differ} ways`);
  }

  const last = levels.at(-1);
  if (last && last.grade !== 'hard') tell('last', 1, () => `the last is ${last.grade}`);

  const halves = [levels.slice(0, TWENTY.each), levels.slice(TWENTY.each)] as const;
  for (const [rule, half, grade] of [
    ['first ten', halves[0], 'gentle'],
    ['last ten', halves[1], 'hard'],
  ] as const) {
    const n = half.filter((c) => c.grade === grade).length;
    if (n !== TWENTY.half) tell(rule, Math.abs(TWENTY.half - n), () => `${n} of them are ${grade}`);
  }

  const means: number[] = [];
  for (const grade of GRADES) {
    const of = levels.filter((c) => c.grade === grade);
    if (of.length !== TWENTY.each)
      tell('count', Math.abs(TWENTY.each - of.length), () => `${of.length} of them are ${grade}`);
    const machines = of.filter((c) => c.machine).length;
    if (machines !== TWENTY.machines)
      tell('machines', Math.abs(TWENTY.machines - machines), () => `${machines} of the ${grade} have a machine`);
    if (of.length) means.push(of.reduce((sum, c) => sum + c.answers[0].length, 0) / of.length);
  }
  // the means are of whole pieces, so a difference that is half a piece is not to be told for a hair over it
  const apart = means.length > 1 ? Math.abs(means[0] - means[1]) - TWENTY.pieces : 0;
  if (apart > 1e-9) tell('pieces', apart, () => `the mean pieces are ${means.map((m) => m.toFixed(1)).join(' and ')}`);

  const hard = levels.filter((c) => c.grade === 'hard'),
    roomy = hard.filter((c) => c.free >= TWENTY.free).length;
  if (roomy !== TWENTY.roomy)
    tell('roomy', Math.abs(TWENTY.roomy - roomy), () => `${roomy} of the hard ones are roomy`);
  halves.forEach((half, h) => {
    for (const want of [true, false])
      if (!half.some((c) => c.grade === 'hard' && c.free >= TWENTY.free === want))
        tell('halves', 1, () => `half ${h + 1} has no hard one that is ${want ? 'roomy' : 'not roomy'}`);
  });
}

/** What is wrong with these levels: each rule not kept, and by how much. */
export function broken(levels: readonly Chosen[], before: Had): Broken[] {
  const out: Broken[] = [];
  judged(levels, before, (rule, by, said) => out.push({ rule, by, said: said() }));
  return out;
}

/** Where each grade stands to begin with, which keeps the rules of the order. */
const ORDER = 'GGHGGHGGHGHHGHHGHHGH';
/** How many changes are tried. */
const TRIED = 300_000;
/**
 * What it is worth for the jobs and the shapes of a grade to be spread evenly: far under any rule, so that it only
 * chooses between those that keep them as well as each other.
 */
const VARIED = 0.02;

const pick = <T>(of: readonly T[], random: Random): T => of[Math.floor(random() * of.length)];

type Candidate = Option & Pick<Chosen, 'grade' | 'free' | 'train'>;

/**
 * The plates that may be chosen, by grade, in an order that owes nothing to what the pretend player made of them:
 * `options` gives them easiest first, and a place picked by chance in that order would be picked by that figure.
 */
function candidates(pool: readonly PoolIdea[], { ideas }: Had): Candidate[][] {
  const all = options(pool)
    .flat()
    .filter((o) => !ideas.has(o.idea) && o.features.dials === 1)
    .map((o) => ({
      key: JSON.stringify([o.idea, o.job, o.level]),
      of: {
        ...o,
        grade: gradeOf(o.level, o.answers[0]),
        free: freeHoles(o.level),
        train: finished(o.level, o.answers[0]),
      },
    }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return GRADES.map((grade) => all.filter(({ of }) => of.grade === grade).map(({ of }) => of));
}

const chosenOf = (option: Candidate, toy: string): Chosen => ({
  ...named(option, toy),
  grade: option.grade,
  free: option.free,
  train: option.train,
});

/** How unevenly the jobs and shapes of each grade are spread: the sum of the squares of how many each has. */
function bunched(levels: readonly Chosen[]): number {
  const counts = new Map<string, number>();
  for (const c of levels)
    for (const key of [`${c.grade} job ${c.job}`, `${c.grade} shape ${c.features.shape}`])
      counts.set(key, (counts.get(key) ?? 0) + 1);
  let sum = 0;
  for (const n of counts.values()) sum += n * n;
  return sum;
}

/** Twenty levels from a pool that are not the sixty before them, and the rules that could not be kept. */
export function choose(
  pool: readonly PoolIdea[],
  before: readonly MadeLevel[],
  seed: number,
  tried = TRIED,
): { levels: Chosen[]; broken: Broken[] } {
  const random = seeded(seed),
    old = had(pool, before),
    by = candidates(pool, old),
    used = new Set<string>(),
    levels: Chosen[] = [];
  for (const letter of ORDER) {
    const free = by[letter === 'G' ? 0 : 1].filter((o) => !used.has(o.idea));
    // a pool with too few of a grade leaves places out, which the count then says
    if (!free.length) continue;
    const found = pick(free, random);
    used.add(found.idea);
    levels.push(chosenOf(found, pick(TOYS, random)));
  }

  const cost = () => {
    let sum = VARIED * bunched(levels);
    judged(levels, old, (rule, amount) => (sum += WEIGHT[rule] * amount));
    return sum;
  };
  let now = cost();
  for (let n = 0; n < tried && levels.length; n++) {
    const i = Math.floor(random() * levels.length),
      was = levels[i],
      kind = random();
    let j = i;
    if (kind < 0.25) {
      j = Math.floor(random() * levels.length);
      [levels[i], levels[j]] = [levels[j], levels[i]];
    } else if (kind < 0.35) {
      if (was.machine) continue;
      const toy = pick(TOYS, random);
      levels[i] = { ...was, kind: toy, level: { ...was.level, toy } };
    } else {
      // another of the same grade, so that there are ten of each for as long as the pool had them
      const next = pick(by[was.grade === 'gentle' ? 0 : 1], random);
      levels[i] = chosenOf(next, was.machine ? pick(TOYS, random) : was.kind);
    }
    const then = cost();
    // an idea taken twice is a rule like the rest, so nothing here keeps count of which are taken
    if (then <= now) now = then;
    else if (j !== i) [levels[i], levels[j]] = [levels[j], levels[i]];
    else levels[i] = was;
  }
  return { levels, broken: broken(levels, old) };
}
