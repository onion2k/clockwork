/** The pool: ideas worked through on as many cores as there are, to the same end. */
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { anyJob } from '../scripts/maker';
import { gather, TRIAL_JOBS, type Wanted } from '../scripts/pool';
import { LONG } from './helpers';

const WORKER = './node_modules/.cache/trial/pool-worker.test.mjs';

// two of the smallest jobs, with two dials, which can carry no machine: looking for the room for one is most of the time
const SMALL: Wanted[] = [
  { step: 1, name: 'three', job: anyJob({ wheels: 3, goals: 2, room: 9 }) },
  { step: 1, name: 'three, and another to spare', job: anyJob({ wheels: 3, goals: 2, room: 9, spare: 1 }) },
];

describe('the pool', LONG, () => {
  it('is the same from the same seed with one worker and with two', async () => {
    await build({
      entryPoints: ['scripts/pool-worker.ts'],
      outfile: WORKER,
      bundle: true,
      platform: 'node',
      format: 'esm',
      packages: 'external',
      logLevel: 'warning',
    });
    const run = (workers: number, seed: number) =>
      gather({ jobs: SMALL, seed, workers, script: WORKER, target: 3, batch: 3, plays: 2 });
    const one = await run(1, 1);
    expect(one.ideas.length).toBeGreaterThanOrEqual(3);
    expect(new Set(one.ideas.map((i) => i.idea)).size).toBe(one.ideas.length);
    for (const { plates } of one.ideas) {
      expect(plates.length).toBeGreaterThan(0);
      expect(plates.length).toBeLessThanOrEqual(6);
    }
    expect(await run(2, 1)).toEqual(one);
    expect((await run(2, 2)).ideas.map((i) => i.idea)).not.toEqual(one.ideas.map((i) => i.idea));
  });

  it('has a job for every row of the plan’s table', () => {
    const of = (step: number) => TRIAL_JOBS.filter((j) => j.step === step).map((j) => j.job);
    expect(new Set(of(1).map((j) => `${j.wheels}/${j.goals}/${j.link}/${j.rusted}`))).toEqual(
      new Set(['3/1/none/0', '4/1/none/0', '3/2/none/0', '4/2/none/0']),
    );
    expect(new Set(of(2).map((j) => `${j.wheels}/${j.link}/${j.rusted}`))).toEqual(new Set(['3/chain/0', '4/chain/0']));
    expect(new Set(of(3).map((j) => `${j.wheels}/${j.link}/${j.rusted}`))).toEqual(
      new Set(['4/belt/0', '5/belt/0', '4/none/1', '5/none/1', '4/chain/1', '5/chain/1', '4/belt/1', '5/belt/1']),
    );
  });
});
