/**
 * The pool that the trial's levels are chosen from: every idea of the jobs in
 * the plan's table worked through, a round at a time, until enough of them have
 * passed.
 *
 * Nothing here goes by a clock. Each idea is worked with a source of chance of
 * its own, made from the seed, the job and the idea, and what is made is put
 * back in the order it was asked for: so the same seed gives the same pool,
 * whatever the number of workers and however quick the machine.
 */
import { Worker } from 'node:worker_threads';
import type { Level } from '../src/level';
import { seeded } from '../src/random';
import { LEAST_ROOM } from '../src/stand';
import type { Piece } from '../src/train';
import {
  answered,
  anyJob,
  ATTEMPTS,
  carriers,
  drafted,
  ideas,
  PLATES_OF_AN_IDEA,
  playing,
  signature,
  type Carrier,
  type Idea,
  type Job,
  type Link,
} from './maker';

export type StepNumber = 1 | 2 | 3;

export interface Wanted {
  readonly step: StepNumber;
  readonly name: string;
  readonly job: Job;
}

const row = (step: StepNumber, wheels: number, link: Link, rusted: number, goals: 1 | 2): Wanted => ({
  step,
  name: `${wheels} wheels, ${link}, ${rusted} rusted, ${goals === 1 ? 'one dial' : 'two dials'}`,
  job: anyJob({ wheels, link, rusted, goals, room: LEAST_ROOM }),
});

/** The plan's table. A second dial is in the first step only, where the plan asks for it: it can carry no machine. */
export const TRIAL_JOBS: readonly Wanted[] = [
  row(1, 3, 'none', 0, 1),
  row(1, 4, 'none', 0, 1),
  row(1, 3, 'none', 0, 2),
  row(1, 4, 'none', 0, 2),
  row(2, 3, 'chain', 0, 1),
  row(2, 4, 'chain', 0, 1),
  ...[4, 5].flatMap((wheels) => [
    row(3, wheels, 'belt', 0, 1),
    row(3, wheels, 'none', 1, 1),
    row(3, wheels, 'chain', 1, 1),
    row(3, wheels, 'belt', 1, 1),
  ]),
];

/** What a plate may carry, and how it plays with it: the middle it is carried at says what goes on at its edge. */
export interface PoolCarrier {
  readonly with: Carrier['with'];
  /** Pieces the pretend player takes off in a play, and how much real choice there is in it. */
  readonly off: number;
  readonly worth: number;
}

export interface PoolPlate {
  /** With no toy and no rig: a carrier gives it those. */
  readonly level: Level;
  readonly answers: Piece[][];
  readonly carriers: readonly PoolCarrier[];
}

export interface PoolIdea {
  readonly idea: string;
  readonly step: StepNumber;
  readonly job: string;
  readonly plates: readonly PoolPlate[];
}

export interface Pool {
  readonly ideas: readonly PoolIdea[];
  /** How many ideas were tried, passing or not. */
  readonly tried: number;
}

/** A figure made from words, for a seed: FNV-1a, cut to what a seed can be and still be multiplied exactly. */
export function hashed(words: string): number {
  let h = 2166136261;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** One idea worked: its trains laid out, and the plates kept that carry something, those with a machine first. */
export function worked(wanted: Wanted, { key, trains }: Idea, seed: number, plays: number): PoolIdea | null {
  const random = seeded(hashed(`${seed}|${wanted.name}|${key}`) >>> 11);
  // a wheel to spare in the tray on some, and none on others
  const spare = random() < 0.5 ? 0 : 1;
  const found = new Map<string, { level: Level; answers: Piece[][]; with: Carrier['with'][] }>();
  const machined = () => [...found.values()].filter((p) => p.with.some((c) => c.rig)).length;
  // two dials carry no machine, so there is no looking on for one
  const enough = () => (wanted.job.goals === 2 ? found.size >= PLATES_OF_AN_IDEA : machined() >= PLATES_OF_AN_IDEA);
  for (let k = 0; k < ATTEMPTS && !enough(); k++) {
    // every other time the plate is laid out close, with little to mislead, which leaves the room a machine wants
    const job: Job = { ...wanted.job, spare, ...(k % 2 ? { compact: 8, temptations: 1 } : {}) };
    const draft = drafted(job, trains[Math.floor(random() * trains.length)], random);
    if (typeof draft === 'string') continue;
    const answers = answered(job, draft.level, draft.answer);
    if (typeof answers === 'string') continue;
    const sign = signature(draft.level, draft.answer);
    if (found.has(sign)) continue;
    const carried = carriers(draft.level, draft.answer);
    if (!carried.length) continue;
    found.set(sign, {
      level: { ...draft.level, toy: null, rig: null },
      answers,
      with: carried.map((c) => c.with),
    });
  }
  if (!found.size) return null;
  const plates = [...found.values()]
    .sort((a, b) => Number(b.with.some((c) => c.rig)) - Number(a.with.some((c) => c.rig)))
    .slice(0, PLATES_OF_AN_IDEA)
    .map(({ level, answers, with: of }): PoolPlate => {
      const played = new Map<string, { off: number; worth: number }>();
      return {
        level,
        answers,
        carriers: of.map((over) => {
          const at = over.middle.join();
          let figures = played.get(at);
          if (!figures) {
            const f = playing({ ...level, ...over }, { plays, seed: 1, answers });
            played.set(at, (figures = { off: f.takeBacks, worth: f.worth }));
          }
          return { with: over, ...figures };
        }),
      };
    });
  return { idea: key, step: wanted.step, job: wanted.name, plates };
}

/** An idea to be worked, as it is handed to a worker. */
export interface Task {
  readonly wanted: Wanted;
  readonly idea: Idea;
  readonly seed: number;
  readonly plays: number;
}

export interface Gathering {
  readonly jobs: readonly Wanted[];
  readonly seed: number;
  readonly workers: number;
  /** The built file of `pool-worker.ts`. */
  readonly script: string;
  /** How many ideas are to have passed, and how many of each job are tried between one count of them and the next. */
  readonly target: number;
  readonly batch: number;
  readonly plays: number;
  /** Told how it stands after each round. */
  readonly told?: (tried: number, passed: number) => void;
}

/** Worked by so many workers, each given the next as it finishes one; what comes back is in the order of what went. */
function handed(workers: readonly Worker[], tasks: readonly Task[]): Promise<(PoolIdea | null)[]> {
  const out = new Array<PoolIdea | null>(tasks.length);
  let next = 0,
    done = 0;
  return new Promise((resolve, reject) => {
    if (!tasks.length) resolve(out);
    for (const worker of workers) {
      const give = () => {
        if (next < tasks.length) worker.postMessage({ i: next, task: tasks[next++] });
      };
      worker.removeAllListeners();
      worker.on('error', reject);
      worker.on('exit', (code) => reject(new Error(`a worker stopped, ${code}`)));
      worker.on('message', ({ i, idea }: { i: number; idea: PoolIdea | null }) => {
        out[i] = idea;
        if (++done === tasks.length) resolve(out);
        else give();
      });
      give();
    }
  });
}

/** Rounds of every job until enough ideas have passed, or there are no more ideas. */
export async function gather(of: Gathering): Promise<Pool> {
  const lists = of.jobs.map((wanted) => ({
    wanted,
    ideas: ideas(wanted.job, seeded(hashed(`${of.seed}|${wanted.name}`) >>> 11)),
  }));
  const workers = Array.from({ length: of.workers }, () => new Worker(of.script));
  const passed: PoolIdea[] = [];
  let tried = 0;
  try {
    for (let round = 0; passed.length < of.target; round++) {
      const tasks = lists.flatMap(({ wanted, ideas: all }) =>
        all
          .slice(round * of.batch, (round + 1) * of.batch)
          .map((idea): Task => ({ wanted, idea, seed: of.seed, plays: of.plays })),
      );
      if (!tasks.length) break;
      for (const idea of await handed(workers, tasks)) if (idea) passed.push(idea);
      tried += tasks.length;
      of.told?.(tried, passed.length);
    }
  } finally {
    for (const worker of workers) {
      worker.removeAllListeners();
      await worker.terminate();
    }
  }
  return { ideas: passed, tried };
}
