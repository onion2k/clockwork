/**
 * The levels gate.
 *
 *   npm run levels              every level worked through, and held to the files
 *   npm run levels -- --update  src/answers.json and scripts/levels-baseline.json written again
 *
 * A line is printed for each level: how many answers it has, the wheels in the
 * best of them, and how often placing parts at random solves it. What
 * `needless` asks is of a wheel that ticks, which has something to stop for, what `unmet` asks is of two that take turns, who are
 * to be seen to meet, and what `hollow` and `narrow` ask is of a
 * tray that has lost a wheel and of a budget. The store of days (`src/days/days.json`) is worked through last: each is
 * asked all of that, and the store its own rules, which `almanac` has.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { readDays, type DaysFile } from '../src/days';
import days from '../src/days/days.json';
import { LEVELS } from '../src/levels';
import { answers } from '../src/solve';
import { wheelsOf } from '../src/train';
import {
  almanac,
  changes,
  faults,
  hollow,
  homeAgain,
  idle,
  narrow,
  needless,
  percent,
  unfair,
  unmet,
  work,
  type Answers,
  type Randoms,
} from './levels';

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
  /** The store of days, each worked through as a level is, but for the luck of it, which is not kept. */
  const dated = () => {
    const store = readDays(days as unknown as DaysFile),
      found = store.map(({ level }) => ({ answers: answers(level), random: 0 }));
    console.log(`and ${store.length} days`);
    return almanac(store, found, LEVELS, Object.fromEntries(LEVELS.map(({ id }, i) => [id, figures[i].answers])));
  };
  const wrong = [
    ...faults(LEVELS, figures),
    ...idle(LEVELS),
    ...LEVELS.flatMap(unfair),
    ...LEVELS.flatMap(needless),
    ...LEVELS.flatMap(unmet),
    ...homeAgain(LEVELS),
    ...LEVELS.flatMap((level, i) => [...hollow(level, figures[i].answers), ...narrow(level, figures[i].answers)]),
    ...dated(),
  ];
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
