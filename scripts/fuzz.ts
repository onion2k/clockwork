/**
 * The monkey, over many seeds side by side: see `fuzzer.ts`.
 *
 *   npm run fuzz                         seeds 1-12, 60000 frames each
 *   npm run fuzz -- --seeds 1-50 --frames 50000
 *   npm run fuzz -- --seed 17            one seed again, with what was done before it went wrong
  *   npm run fuzz -- --stop                the game's own that have one wheel that ticks
 *   npm run fuzz -- --turns              the game's own with two of those, that take turns

 *   npm run fuzz -- --back               the game's own whose spring's wheel changes over
 
 *   npm run fuzz -- --days               the puzzles for each day, with midnight coming now and then
 *
 * Fails, and says how to play the failure again, if any seed breaks a rule
 * or throws. Says how much of each thing was done and happened, so a monkey
 * that stopped getting about is noticed.
 */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import answers from '../src/answers.json';
import { daysAt, readDays, type DaysFile } from '../src/days';
import days from '../src/days/days.json';
import { CONTENT, type Content, type Days } from '../src/game';
import { LEVELS } from '../src/levels';

import { fuzz, type FuzzResult } from './fuzzer';

/** What days there are on each day's number. */
function calendar(): (n: number) => Days {
  const store = readDays(days as unknown as DaysFile);
  return (n) => daysAt(store, n);
}

/** The game's own that are so, and their answers. */
const ours = (so: (level: (typeof LEVELS)[number]) => unknown): Content => ({
  levels: LEVELS.filter(so),
  answers: answers as unknown as Content['answers'],
});

/** Which levels a seed plays, by the flag that asks for them; the game's where there is none. */
const SETS: Readonly<Record<string, () => Content>> = {
  days: () => CONTENT,

  stop: () => ours(({ steps }) => steps === 1),
  turns: () => ours(({ steps }) => steps === 2),
  back: () => ours(({ over }) => over),
};

if (!isMainThread) {
  const { seed, frames, set } = workerData as { seed: number; frames: number; set: string };
  parentPort!.postMessage(fuzz(seed, frames, set ? SETS[set]() : undefined, set === 'days' ? calendar() : undefined));
} else {
  await main();
}

async function main() {
  const args = process.argv.slice(2);
  const value = (name: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const one = value('seed');
  const range = (value('seeds') ?? '1-12').split('-').map(Number);
  const seeds = one !== undefined ? [+one] : Array.from({ length: range[1] - range[0] + 1 }, (_, k) => range[0] + k);
  const frames = +(value('frames') ?? 60_000);
  const set = Object.keys(SETS).find((name) => args.includes(`--${name}`)) ?? '';
  const started = performance.now();
  const queue = [...seeds];
  const results: FuzzResult[] = [];
  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(seeds.length, availableParallelism() - 1)) }, async () => {
      for (let seed = queue.shift(); seed !== undefined; seed = queue.shift()) {
        results.push(
          await new Promise<FuzzResult>((resolve, reject) => {
            const worker = new Worker(new URL(`file://${process.argv[1]}`), { workerData: { seed, frames, set } });
            worker.once('message', resolve);
            worker.once('error', reject);
          }),
        );
      }
    }),
  );
  results.sort((a, b) => a.seed - b.seed);
  const sum = (key: 'done' | 'happened') => {
    const out: Record<string, number> = {};
    for (const r of results) for (const [k, n] of Object.entries(r[key])) out[k] = (out[k] ?? 0) + n;
    return Object.entries(out)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${n}`)
      .join(', ');
  };
  const failed = results.filter((r) => r.failure);
  console.log(
    `${seeds.length} seed${seeds.length === 1 ? '' : 's'}, ${frames} frames each (${((performance.now() - started) / 1000).toFixed(1)} s)`,
  );
  console.log(`  done: ${sum('done')}`);
  console.log(`  happened: ${sum('happened')}`);
  console.log(`  levels got to: ${new Set(results.flatMap((r) => r.levels)).size}`);
  for (const r of failed) {
    const f = r.failure!;
    console.error(`\nseed ${f.seed} failed at frame ${f.frame}:`);
    for (const p of f.problems) console.error(`  ${p}`);
    console.error('  after:');
    for (const l of f.log) console.error(`    ${l}`);
    console.error(`  again: npm run fuzz -- --seed ${f.seed} --frames ${frames}${set ? ` --${set}` : ''}`);
  }
  if (failed.length) process.exitCode = 1;
  else console.log('  no rule broken');
}
