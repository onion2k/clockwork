/**
 * Which twenty of the pool are played after those there have been, and in what
 * order. There have been two sets of twenty, and what is sought is handed to the
 * choosing (`Sought`): ten gentle and ten hard (`grade.ts`), by the rules in
 * `plans/twenty.md`, and after them twenty that all have a chain or a belt and
 * nothing rusted on, which are the slow ones that `plans/gold.md` asks for.
 *
 * It goes as `steps.ts` does: what is wrong with a choice is one function,
 * `broken`, the choosing makes that as little as it can by changing one thing at
 * a time, and the same function then says what it could not put right. Nothing
 * here asks what the pretend player made of a level, for its figure is what the
 * grade is tried against.
 */
import { TOYS, type Level } from '../src/level';
import { seeded, type Random } from '../src/random';
import type { Grade, MadeLevel } from '../src/trial/content';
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

/** And of the third set, which is half chains and half belts, give or take one, and of four, five and six pieces. */
export const LOOPED = {
  levels: 20,
  chains: 10,
  sway: 1,
  /** The most with six pieces, a third of them, and the fewest with any count. */
  sixes: 6,
  least: 4,
  counts: [4, 5, 6],
  machines: 10,
  /**
   * The most of two finished trains that may be the same, turned or mirrored any way, for every one of the new against every
   * other and against all that were played. It is what neighbours are held to, and a full twenty is had at it: the set is
   * there to be felt to be different, and one that is another laid on its side is not.
   */
  alike: 0.5,
} as const;

export interface Chosen extends Choice {
  readonly grade: ReturnType<typeof gradeOf>;
  /** The holes with none of the level's own wheels on. */
  readonly free: number;
  /** What is on it when it is done. */
  readonly train: readonly Thing[];
}

/** What the levels played before used up: their ideas, each machine or toy with the speed and tray it had, and how each looked when done. */
export interface Had {
  readonly ideas: ReadonlySet<string>;
  readonly carried: ReadonlySet<string>;
  readonly trains: readonly { readonly kind: string; readonly train: readonly Thing[] }[];
}

export const carried = (kind: string, { speed }: Features, { tray }: Level): string =>
  JSON.stringify([kind, speed, tray]);

/**
 * An idea was used where any of its plates is one of those played, told by what a plate is before anything is put under
 * it. The file does not say which idea a level came from. It was used as well where it looks the same when it is done,
 * mirrored or turned or read from its other end.
 */
export function had(pool: readonly PoolIdea[], before: readonly MadeLevel[]): Had {
  const plate = ({ holes, dials, rusted, tray }: Level | MadeLevel) => JSON.stringify([holes, dials, rusted, tray]);
  const plates = new Set(before.map(plate));
  const whole = before.map((made) => ({
    kind: made.rig?.kind ?? made.toy!,
    level: { ...made, name: '', tells: '', waits: made.waits ?? false, steps: made.steps ?? 0 },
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
  | 'loops'
  | 'sixes'
  | 'mix'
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
  loops: 30,
  sixes: 30,
  mix: 30,
  'neighbours alike': 20,
  alike: 100,
};

/**
 * What `alike` says of two trains over a ceiling, which the choosing asks of the same ones hundreds of thousands of times:
 * kept by the ceiling, and by whether they are turned.
 */
const known = new Map<number, readonly WeakMap<readonly Thing[], WeakMap<readonly Thing[], number>>[]>();
function likeness(one: readonly Thing[], other: readonly Thing[], turned: boolean, above: number): number {
  let kept = known.get(above);
  if (!kept) known.set(above, (kept = [new WeakMap(), new WeakMap()]));
  const of = kept[Number(turned)];
  let by = of.get(one);
  if (!by) of.set(one, (by = new WeakMap()));
  let found = by.get(other);
  if (found === undefined) by.set(other, (found = alike(one, other, turned, above)));
  return found;
}

type Tell = (rule: Rule, by: number, said: () => string) => void;

/** What a set of twenty is to be, beside what every set is held to. */
export interface Sought {
  /** The sorts of level it takes, and the grades that are of each. */
  readonly sorts: readonly (readonly Grade[])[];
  /** Which sort each place begins with, so that there are as many places as this is long. */
  readonly order: readonly number[];
  /** What those played before are called, and each of them by where it stands among them. */
  readonly played: string;
  readonly nth: (i: number) => string;
  /**
   * The most of two finished trains that may be the same, and whether every two are laid over each other any way they
   * could be turned or mirrored. Where not, only neighbours are, and a level with the same machine as one played.
   */
  readonly alike: number;
  readonly anyWay: boolean;
  /** Its own rules about one level, and about the twenty of them. */
  each(levels: readonly Chosen[], i: number, tell: Tell): void;
  whole(levels: readonly Chosen[], tell: Tell): void;
}

/** Each rule that is not kept, told as it is found. */
function judged(levels: readonly Chosen[], { ideas, carried: old, trains }: Had, sought: Sought, tell: Tell): void {
  const seen = new Set<string>(),
    kinds = new Set<string>(),
    { played, anyWay } = sought;
  for (let i = 0; i < levels.length; i++) {
    const c = levels[i],
      here = () => `level ${i + 1}`;
    if (c.features.dials !== 1) tell('one dial', 1, () => `${here()} has ${c.features.dials} dials`);
    if (seen.has(c.idea)) tell('idea twice', 1, () => `${here()} is an idea already there`);
    seen.add(c.idea);
    if (ideas.has(c.idea)) tell('tried idea', 1, () => `${here()} is an idea of ${played}`);
    if (kinds.has(c.kind)) tell('own', 1, () => `${here()} has ${c.kind}, as one before it has`);
    kinds.add(c.kind);
    if (old.has(carried(c.kind, c.features, c.level)))
      tell('had', 1, () => `${here()} has ${c.kind} at the speed and tray ${played} had it`);
    // as they lie, or, where the set does not ask it of every two, turned only for the one just before it and for the
    // same machine among those played
    for (let j = 0; j < i; j++) {
      const over = likeness(c.train, levels[j].train, anyWay || j === i - 1, sought.alike) - sought.alike;
      if (over > 1e-9) tell('alike', over, () => `${here()} looks as level ${j + 1} does when they are done`);
    }
    for (let j = 0; j < trains.length; j++) {
      const over = likeness(c.train, trains[j].train, anyWay || trains[j].kind === c.kind, sought.alike) - sought.alike;
      if (over > 1e-9) tell('alike', over, () => `${here()} looks as ${sought.nth(j)} did when it was done`);
    }
    sought.each(levels, i, tell);
    if (!i) continue;
    let differ = 0;
    for (const key of KEYS) if (levels[i - 1].features[key] !== c.features[key]) differ++;
    if (differ < RULES.differ)
      tell('neighbours alike', RULES.differ - differ, () => `levels ${i} and ${i + 1} differ in ${differ} ways`);
  }
  sought.whole(levels, tell);
}

/** Where each grade stands to begin with, which keeps the rules of the order. */
const ORDER = 'GGHGGHGGHGHHGHHGHHGH';
const GRADES = ['gentle', 'hard'] as const;

/** The second set: ten gentle and ten hard, gentle where it begins and hard where it ends. */
export const GENTLE_AND_HARD: Sought = {
  sorts: GRADES.map((grade) => [grade]),
  order: [...ORDER].map((letter) => (letter === 'G' ? 0 : 1)),
  played: 'the sixty',
  nth: (i) => `level ${i + 1} of the sixty`,
  alike: TWENTY.alike,
  anyWay: false,
  each(levels, i, tell) {
    const c = levels[i];
    if (i < TWENTY.opening && c.grade !== 'gentle') tell('opening', 1, () => `level ${i + 1} is ${c.grade}`);
    let running = 1;
    while (running <= i && levels[i - running].grade === c.grade) running++;
    if (running > TWENTY.run) tell('run', 1, () => `level ${i + 1} is the ${running}th ${c.grade} running`);
  },
  whole(levels, tell) {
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
    if (apart > 1e-9)
      tell('pieces', apart, () => `the mean pieces are ${means.map((m) => m.toFixed(1)).join(' and ')}`);

    const hard = levels.filter((c) => c.grade === 'hard'),
      roomy = hard.filter((c) => c.free >= TWENTY.free).length;
    if (roomy !== TWENTY.roomy)
      tell('roomy', Math.abs(TWENTY.roomy - roomy), () => `${roomy} of the hard ones are roomy`);
    halves.forEach((half, h) => {
      for (const want of [true, false])
        if (!half.some((c) => c.grade === 'hard' && c.free >= TWENTY.free === want))
          tell('halves', 1, () => `half ${h + 1} has no hard one that is ${want ? 'roomy' : 'not roomy'}`);
    });
  },
};

/** The third set: every one with a chain or a belt and nothing rusted on, in no order that is claimed to mean anything. */
export const LOOPS: Sought = {
  sorts: [['hard', 'middling']],
  order: Array.from({ length: LOOPED.levels }, () => 0),
  played: 'those played',
  // the sixty are first in what was played, and the twenty after them
  nth: (i) => (i < 60 ? `level ${i + 1} of the sixty` : `level ${i - 59} of the twenty`),
  alike: LOOPED.alike,
  anyWay: true,
  each() {},
  whole(levels, tell) {
    if (levels.length !== LOOPED.levels)
      tell('count', Math.abs(LOOPED.levels - levels.length), () => `there are ${levels.length} of them`);
    const machines = levels.filter((c) => c.machine).length;
    if (machines !== LOOPED.machines)
      tell('machines', Math.abs(LOOPED.machines - machines), () => `${machines} of them have a machine`);
    const chains = levels.filter((c) => c.features.loop === 'chain').length,
      apart = Math.abs(LOOPED.chains - chains) - LOOPED.sway;
    if (apart > 0) tell('loops', apart, () => `${chains} of them have a chain`);
    const having = (n: number) => levels.filter((c) => c.answers[0].length === n).length;
    const sixes = having(6);
    if (sixes > LOOPED.sixes) tell('sixes', sixes - LOOPED.sixes, () => `${sixes} of them have six pieces`);
    for (const n of LOOPED.counts) {
      const found = having(n);
      if (found < LOOPED.least) tell('mix', LOOPED.least - found, () => `${found} of them have ${n} pieces`);
    }
  },
};

/** What is wrong with these levels: each rule not kept, and by how much. */
export function broken(levels: readonly Chosen[], before: Had, sought: Sought = GENTLE_AND_HARD): Broken[] {
  const out: Broken[] = [];
  judged(levels, before, sought, (rule, by, said) => out.push({ rule, by, said: said() }));
  return out;
}

/** How many changes are tried. */
const TRIED = 300_000;
/**
 * What it is worth for the jobs and the shapes of a sort to be spread evenly: far under any rule, so that it only
 * chooses between those that keep them as well as each other.
 */
const VARIED = 0.02;

const pick = <T>(of: readonly T[], random: Random): T => of[Math.floor(random() * of.length)];

type Candidate = Option & Pick<Chosen, 'grade' | 'free' | 'train'>;

/**
 * The plates that may be chosen, by sort, in an order that owes nothing to what the pretend player made of them:
 * `options` gives them easiest first, and a place picked by chance in that order would be picked by that figure.
 */
function candidates(pool: readonly PoolIdea[], { ideas }: Had, { sorts }: Sought): Candidate[][] {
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
  return sorts.map((grades) => all.filter(({ of }) => grades.includes(of.grade)).map(({ of }) => of));
}

const chosenOf = (option: Candidate, toy: string): Chosen => ({
  ...named(option, toy),
  grade: option.grade,
  free: option.free,
  train: option.train,
});

/** The sort a level is of. */
const sortOf = ({ sorts }: Sought, grade: Grade) => sorts.findIndex((of) => of.includes(grade));

/** How unevenly the jobs and shapes of each sort are spread: the sum of the squares of how many each has. */
function bunched(levels: readonly Chosen[], sought: Sought): number {
  const counts = new Map<string, number>();
  for (const c of levels)
    for (const key of [
      `${sortOf(sought, c.grade)} job ${c.job}`,
      `${sortOf(sought, c.grade)} shape ${c.features.shape}`,
    ])
      counts.set(key, (counts.get(key) ?? 0) + 1);
  let sum = 0;
  for (const n of counts.values()) sum += n * n;
  return sum;
}

/** Twenty levels from a pool that are not any played before them, and the rules that could not be kept. */
export function choose(
  pool: readonly PoolIdea[],
  before: readonly MadeLevel[],
  seed: number,
  tried = TRIED,
  sought: Sought = GENTLE_AND_HARD,
): { levels: Chosen[]; broken: Broken[] } {
  const random = seeded(seed),
    old = had(pool, before),
    by = candidates(pool, old, sought),
    used = new Set<string>(),
    levels: Chosen[] = [];
  for (const sort of sought.order) {
    const free = by[sort].filter((o) => !used.has(o.idea));
    // a pool with too few of a sort leaves places out, which the count then says
    if (!free.length) continue;
    const found = pick(free, random);
    used.add(found.idea);
    levels.push(chosenOf(found, pick(TOYS, random)));
  }

  const cost = () => {
    let sum = VARIED * bunched(levels, sought);
    judged(levels, old, sought, (rule, amount) => (sum += WEIGHT[rule] * amount));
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
      // another of the same sort, so that there are as many of each as there were, for as long as the pool had them
      const next = pick(by[sortOf(sought, was.grade)], random);
      levels[i] = chosenOf(next, was.machine ? pick(TOYS, random) : was.kind);
    }
    const then = cost();
    // an idea taken twice is a rule like the rest, so nothing here keeps count of which are taken
    if (then <= now) now = then;
    else if (j !== i) [levels[i], levels[j]] = [levels[j], levels[i]];
    else levels[i] = was;
  }
  return { levels, broken: broken(levels, old, sought) };
}
