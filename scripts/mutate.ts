/**
 * The mutation gate over every file, a part at a time, which `npm run mutate` then judges as one. What this is given is
 * handed on to Stryker, but npm gives what follows `--` to the judge: `node node_modules/.cache/scripts/mutate.mjs
 * --concurrency 7`. It stops at the first part that cannot be run, since what is judged then would be of an older run.
 */
import { spawnSync } from 'node:child_process';
import config from '../stryker.config.mjs';
import { parts } from './mutate-parts';

const all = parts(config.mutate);
for (const [i, files] of all.entries()) {
  console.log(`mutation: part ${i + 1} of ${all.length}`);
  const { status } = spawnSync('npx', ['stryker', 'run', '--mutate', files, ...process.argv.slice(2)], {
    stdio: 'inherit',
  });
  if (status !== 0) {
    console.error(`mutation: part ${i + 1} could not be run, or let through more than the budget`);
    process.exit(status ?? 1);
  }
}
