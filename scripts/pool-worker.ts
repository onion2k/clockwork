/** One of the workers that make the pool: an idea in, what came of it out. `pool.ts` has all of the working. */
import { parentPort } from 'node:worker_threads';
import { worked, type Task } from './pool';

parentPort!.on('message', ({ i, task }: { i: number; task: Task }) => {
  parentPort!.postMessage({ i, idea: worked(task.wanted, task.idea, task.seed, task.plays) });
});
