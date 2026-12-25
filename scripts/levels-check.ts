/**
 * The levels gate.
 *
 *   npm run levels              every level worked through, and held to the files
 *   npm run levels -- --update  src/answers.json and scripts/levels-baseline.json written again
 *
 * A line is printed for each level: how many answers it has, the wheels in the
 * best of them, and how often placing parts at random solves it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { LEVELS } from '../src/levels';
import { wheelsOf } from '../src/train';
import { changes, faults, idle, percent, work, type Answers, type Randoms } from './levels';

const ANSWERS = 'src/answers.json';
const BASELINE = 'scripts/levels-baseline.json';

/** A file that is not there yet holds nothing, and everything is then a change from nothing. */
function read<T>(path: string): T {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {} as T;
    throw error;
  }
}

/** As Prettier would have it, so that writing a file again does not fail the formatting check. */
const write = async (path: string, value: unknown) =>
  writeFileSync(path, await format(JSON.stringify(value), { parser: 'json', printWidth: 120 }));

async function main() {
  const update = process.argv.includes('--update');
  const started = performance.now();
  const figures = LEVELS.map(work);
  LEVELS.forEach((level, i) => {
    const { answers, random } = figures[i];
    const best = answers.length ? wheelsOf(answers[0]).length : '-';
    console.log(
      `${String(i + 1).padStart(2)} ${level.id.padEnd(18)} answers ${String(answers.length).padStart(3)}  best ${best}  random ${percent(random)}`,
    );
  });
  const wrong = [...faults(LEVELS, figures), ...idle(LEVELS)];
  const moved = changes(LEVELS, figures, read<Answers>(ANSWERS), read<Randoms>(BASELINE));
  console.log(`(${((performance.now() - started) / 1000).toFixed(1)} s)`);
  for (const line of wrong) console.error(line);
  for (const line of moved) console.log(line);

  if (update) {
    if (wrong.length) {
      console.error('\nnot written: fix these first');
      process.exitCode = 1;
      return;
    }
    await write(ANSWERS, Object.fromEntries(LEVELS.map((l, i) => [l.id, figures[i].answers])));
    await write(BASELINE, Object.fromEntries(LEVELS.map((l, i) => [l.id, figures[i].random])));
    console.log('answers and levels baseline written');
    return;
  }
  if (wrong.length || moved.length) {
    if (moved.length) console.error('\nif that was meant, npm run levels -- --update, and say why');
    process.exitCode = 1;
  }
}

await main();
