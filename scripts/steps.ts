/**
 * Which sixty of the pool are played, and in what order: three steps of twenty,
 * by the rules in `plans/trial.md`.
 *
 * What is wrong with a choice is one function, `broken`, which says each rule
 * that is not kept and by how much. The choosing makes it as little wrong as it
 * can, by changing one thing at a time and keeping what is no worse, and then
 * says with the same function what it could not put right. No rule is left out
 * of that list because it was hard to keep.
 *
 * It reads a pool and gives back a choice, and everything left to chance comes
 * from the seed.
 */
import { TOYS, type Level } from '../src/level';
import { seeded, type Random } from '../src/random';
import type { Piece } from '../src/train';
import type { PoolIdea, StepNumber } from './pool';

export const RULES = {
  per: 20,
  /** The pieces taken off in a play, from and to, for each step. */
  ranges: [
    [0, 5],
    [4, 15],
    [10, 30],
  ],
  /**
   * The most taken off on either of the two that open the first step. Those that open a later one are no harder than the
   * middle of the step before, and may be easier than their own step's least: the middle of an easy step is under it.
   */
  opening: 1,
  /** How far under the hardest so far a level may be, in each step, and still be said to climb. */
  dips: [1, 2.5, 5],
  /** How far the last six of a step are to be above the first six after its opening, as a share of the step's range. */
  rise: 1 / 3,
  /** No machine or toy twice within so many levels running, nor more than so often in all. */
  near: 10,
  most: 4,
  machines: 30,
  /** In how many ways each level differs from the one before it. */
  differ: 2,
  /** How far over an even share of a step a job may go. */
  over: 2,
} as const;

export interface Features {
  readonly speed: string;
  readonly stacks: number;
  readonly dials: number;
  readonly loop: 'none' | 'chain' | 'belt';
  readonly rusted: boolean;
  readonly shape: string;
}

export const KEYS = ['speed', 'stacks', 'dials', 'loop', 'rusted', 'shape'] as const;

/**
 * A plate's shape, by what is seen at a glance: whether its holes reach further across than up, further up than across
 * (by more than a hole either way) or about as far, and which side of them the spring is on.
 */
export function shapeOf({ holes }: Level): string {
  const [w, h] = ([0, 1] as const).map(
    (k) => Math.max(...holes.map((p) => p[k])) - Math.min(...holes.map((p) => p[k])),
  );
  const from = holes[0][0] - (Math.max(...holes.map((p) => p[0])) + Math.min(...holes.map((p) => p[0]))) / 2;
  const long = w > h + 1 ? 'wide' : h > w + 1 ? 'tall' : 'square';
  return `${long}, spring ${from < -0.5 ? 'left' : from > 0.5 ? 'right' : 'middle'}`;
}

/** What a level is told from another by. */
export function featured(level: Level, answer: readonly Piece[]): Features {
  const tiers = new Map<number, Set<number>>();
  for (const p of [...answer, ...level.rusted]) {
    if (!('hole' in p)) continue;
    let of = tiers.get(p.hole);
    if (!of) tiers.set(p.hole, (of = new Set()));
    of.add(p.tier);
  }
  return {
    speed: level.dials
      .map((d) => `${d.want.n}/${d.want.d}`)
      .sort()
      .join(' '),
    stacks: [...tiers.values()].filter((t) => t.size > 1).length,
    dials: level.dials.length,
    loop: !level.chains ? 'none' : level.crossed ? 'belt' : 'chain',
    rusted: level.rusted.length > 0,
    shape: shapeOf(level),
  };
}

/** A level as it is chosen: a plate of the pool with what it is to carry. */
export interface Choice {
  readonly idea: string;
  readonly job: string;
  readonly step: StepNumber;
  /** The machine or the toy, and which of the two it is. */
  readonly kind: string;
  readonly machine: boolean;
  /** Pieces taken off in a play, and how much real choice there is. */
  readonly off: number;
  readonly worth: number;
  readonly features: Features;
  readonly level: Level;
  readonly answers: Piece[][];
}

export type Rule =
  | 'count'
  | 'idea twice'
  | 'kind within ten'
  | 'kind over four'
  | 'neighbours alike'
  | 'range'
  | 'opening'
  | 'climb'
  | 'no rise'
  | 'hardest at the end'
  | 'machines'
  | 'spread';

export interface Broken {
  readonly rule: Rule;
  readonly by: number;
  readonly said: string;
}

const median = (of: readonly number[]) => {
  const s = [...of].sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0;
};

/** How bad a piece of each rule is against the others, for the choosing. */
const WEIGHT: Record<Rule, number> = {
  count: 1000,
  'idea twice': 1000,
  'kind within ten': 50,
  'kind over four': 50,
  'neighbours alike': 20,
  range: 10,
  opening: 10,
  climb: 5,
  'no rise': 5,
  'hardest at the end': 5,
  machines: 30,
  spread: 10,
};

type Tell = (rule: Rule, by: number, said: () => string) => void;

/** Each rule that is not kept, told as it is found. What is said of it is only made up where it is wanted. */
function judged(
  steps: readonly (readonly Choice[])[],
  numbers: readonly StepNumber[],
  caps: readonly number[],
  tell: Tell,
): void {
  const all = steps.flat();
  const ideas = new Set<string>(),
    kinds = new Map<string, number>();
  let machines = 0;
  for (let i = 0; i < all.length; i++) {
    const c = all[i];
    if (ideas.has(c.idea)) tell('idea twice', 1, () => `level ${i + 1} is an idea already there`);
    ideas.add(c.idea);
    kinds.set(c.kind, (kinds.get(c.kind) ?? 0) + 1);
    if (c.machine) machines++;
    for (let j = i + 1; j < all.length && j < i + RULES.near; j++)
      if (all[j].kind === c.kind) tell('kind within ten', 1, () => `${c.kind} at levels ${i + 1} and ${j + 1}`);
    if (!i) continue;
    let differ = 0;
    for (const key of KEYS) if (all[i - 1].features[key] !== c.features[key]) differ++;
    if (differ < RULES.differ)
      tell('neighbours alike', RULES.differ - differ, () => `levels ${i} and ${i + 1} differ in ${differ} ways`);
  }
  for (const [kind, n] of kinds)
    if (n > RULES.most) tell('kind over four', n - RULES.most, () => `${kind}, ${n} times`);
  if (machines < RULES.machines)
    tell('machines', RULES.machines - machines, () => `${machines} of the levels have a machine`);

  steps.forEach((step, s) => {
    const number = numbers[s],
      [least, most] = RULES.ranges[number - 1],
      dip = RULES.dips[number - 1];
    const where = (i: number) => `step ${number}, level ${i + 1}`;
    if (step.length < RULES.per)
      tell('count', RULES.per - step.length, () => `step ${number} has only ${step.length} levels`);
    const bound = s && steps[s - 1].length ? median(steps[s - 1].map((c) => c.off)) : RULES.opening;
    let hardest = 0,
      top = -Infinity,
      last = -Infinity;
    const jobs = new Map<string, number>();
    step.forEach(({ off, job }, i) => {
      jobs.set(job, (jobs.get(job) ?? 0) + 1);
      top = Math.max(top, off);
      if (i >= step.length - 3) last = Math.max(last, off);
      if (off > most) tell('range', off - most, () => `${where(i)} takes ${off.toFixed(1)} off, over ${most}`);
      if (i < 2) {
        if (off > bound)
          tell('opening', off - bound, () => `${where(i)} takes ${off.toFixed(1)} off, over ${bound.toFixed(1)}`);
        return;
      }
      if (off < least) tell('range', least - off, () => `${where(i)} takes ${off.toFixed(1)} off, under ${least}`);
      if (off < hardest - dip)
        tell('climb', hardest - dip - off, () => `${where(i)} is ${(hardest - off).toFixed(1)} under one before it`);
      hardest = Math.max(hardest, off);
    });
    if (top > last) tell('hardest at the end', top - last, () => `step ${number} has its hardest before its end`);
    if (step.length === RULES.per) {
      const offs = step.map((c) => c.off),
        rose = median(offs.slice(-6)) - median(offs.slice(2, 8)),
        want = (most - least) * RULES.rise;
      if (rose < want) tell('no rise', want - rose, () => `step ${number} rises by ${rose.toFixed(1)}`);
    }
    for (const [job, n] of jobs)
      if (n > caps[s]) tell('spread', n - caps[s], () => `step ${number} has ${n} of ${job}`);
  });
}

/** The most of one job there may be in a step that has so many to choose among. */
const capped = (jobs: number) => Math.ceil(RULES.per / Math.max(1, jobs)) + RULES.over;

/** What is wrong with these steps: each rule not kept, where, and by how much. */
export function broken(
  steps: readonly (readonly Choice[])[],
  numbers: readonly StepNumber[],
  caps: readonly number[] = numbers.map(() => capped(3)),
): Broken[] {
  const out: Broken[] = [];
  judged(steps, numbers, caps, (rule, by, said) => out.push({ rule, by, said: said() }));
  return out;
}

/** A plate that may be chosen: a machine of one kind on it, or whichever toy the choosing likes. */
export type Option = Omit<Choice, 'kind'> & { readonly kind: string | null };

/** Every plate of the pool with each thing it can carry, by step, the easiest first. */
export function options(pool: readonly PoolIdea[]): Option[][] {
  const out: Option[][] = [[], [], []];
  for (const { idea, job, step, plates } of pool)
    for (const { level, answers, carriers } of plates) {
      const features = featured(level, answers[0]);
      for (const { with: over, off, worth } of carriers)
        out[step - 1].push({
          idea,
          job,
          step,
          off,
          worth,
          features,
          answers,
          level: { ...level, ...over },
          kind: over.rig?.kind ?? null,
          machine: over.rig !== null,
        });
    }
  return out.map((of) => of.sort((a, b) => a.off - b.off));
}

const pick = <T>(of: readonly T[], random: Random): T => of[Math.floor(random() * of.length)];

/** An option with its toy named, where it is a toy. */
export const named = (option: Option, toy: string): Choice =>
  option.kind === null
    ? { ...option, kind: toy, level: { ...option.level, toy: toy as Level['toy'] } }
    : (option as Choice);

/** How many changes are tried. */
const TRIED = 300_000;
/** What the choice there is in a level is worth against a rule: enough to choose between two that are alike in all else. */
const WORTH = 0.02;
/**
 * And what it is worth for the climb of a step to be an even one, to a level that is the whole of the step's range from
 * where a straight line would have it. The rules let a step climb in a jump, and this is what has it climb by degrees.
 */
const EVEN = 3;

/** How hard the level at this place of a step would be, were the climb after its opening a straight line. */
const straight = (number: StepNumber, i: number) => {
  const [least, most] = RULES.ranges[number - 1];
  return least + ((most - least) * (i - 2)) / (RULES.per - 3);
};
/** How far to either side of what is there another is looked for, among those of a step in order of how hard they are. */
const NEAR = 60;

/** Where in a list, in order of how hard, the one nearest so hard is. */
function nearest(of: readonly Option[], off: number): number {
  let lo = 0,
    hi = of.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (of[mid].off < off) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Three steps of twenty from a pool, and the rules that could not be kept. */
export function choose(
  pool: readonly PoolIdea[],
  seed: number,
  tried = TRIED,
): { steps: Choice[][]; broken: Broken[] } {
  const random = seeded(seed);
  const by = options(pool),
    numbers: StepNumber[] = [1, 2, 3],
    caps = by.map((of) => capped(new Set(of.map((o) => o.job)).size));
  const used = new Set<string>();
  // to begin with, each place has one about as hard as a straight climb would have there, of an idea not yet taken
  const at: Option[][] = by.map((of, s) => {
    const [least] = RULES.ranges[s],
      out: Option[] = [];
    const ideas = new Set(of.map((o) => o.idea).filter((i) => !used.has(i))).size;
    const places = Math.min(RULES.per, ideas);
    for (let i = 0; i < places; i++) {
      const target = i < 2 ? (s ? least : 0) : straight(numbers[s], i);
      const from = nearest(of, target);
      let found: Option | undefined;
      for (let reach = NEAR; !found; reach *= 4) {
        const free = of.slice(Math.max(0, from - reach), from + reach).filter((o) => !used.has(o.idea));
        if (free.length) found = pick(free, random);
      }
      used.add(found.idea);
      out.push(found);
    }
    return out.sort((a, b) => a.off - b.off);
  });
  const steps = at.map((step) => step.map((o) => named(o, pick(TOYS, random))));

  const cost = () => {
    let sum = 0;
    judged(steps, numbers, caps, (rule, amount) => (sum += WEIGHT[rule] * amount));
    steps.forEach((step, s) => {
      const [least, most] = RULES.ranges[s];
      step.forEach((c, i) => {
        sum -= WORTH * Math.min(c.worth, 30);
        if (i >= 2) sum += (EVEN * Math.abs(c.off - straight(numbers[s], i))) / (most - least);
      });
    });
    return sum;
  };
  let now = cost();
  const filled = [0, 1, 2].filter((s) => steps[s].length);
  for (let n = 0; n < tried && filled.length; n++) {
    const s = pick(filled, random),
      step = steps[s],
      i = Math.floor(random() * step.length),
      was = step[i],
      kind = random();
    let j = i;
    if (kind < 0.15) {
      j = Math.floor(random() * step.length);
      [step[i], step[j]] = [step[j], step[i]];
    } else if (kind < 0.25) {
      if (was.machine) continue;
      const toy = pick(TOYS, random);
      step[i] = { ...was, kind: toy, level: { ...was.level, toy } };
    } else {
      const of = by[s];
      // mostly one about as hard as what is there or what is beside it, and now and then any at all
      const other = step[Math.max(0, Math.min(step.length - 1, i + Math.floor(random() * 5) - 2))].off;
      const from = nearest(of, other) + Math.floor((random() - 0.5) * 2 * NEAR);
      const next = kind < 0.8 ? of[Math.max(0, Math.min(of.length - 1, from))] : pick(of, random);
      if (next.idea !== was.idea && used.has(next.idea)) continue;
      step[i] = named(next, was.machine ? pick(TOYS, random) : was.kind);
    }
    const then = cost();
    if (then <= now) {
      now = then;
      if (step[i].idea !== was.idea && j === i) {
        used.delete(was.idea);
        used.add(step[i].idea);
      }
    } else if (j !== i) [step[i], step[j]] = [step[j], step[i]];
    else step[i] = was;
  }
  return { steps, broken: broken(steps, numbers, caps) };
}
