/**
 * The mutation gate over every file, a part at a time, and then judged as one: `npm run mutate`. What is said after `--`
 * is handed on to Stryker. It stops at the first part that cannot be run, since what is judged then would be of an older run.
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
