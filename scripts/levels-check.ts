/**
 * The levels gate.
 *
 *   npm run levels              every level worked through, and held to the files
 *   npm run levels -- --update  src/answers.json and scripts/levels-baseline.json written again
 *
 * A line is printed for each level: how many answers it has, the wheels in the
 * best of them, and how often placing parts at random solves it. The levels
 * being tried (`src/trial`) are worked through after the game's, and held to
 * the one answer each came with: `npm run make -- --third` writes those, and
 * `spring.json` beside them is the levels whose spring waits, held as well to
 * what `unfair` asks of them. What `needless` asks is of the game's own, where a
 * wheel that ticks has something to stop for, and so is what `hollow` and `narrow`
 * ask, of a tray that has lost a wheel and of a budget.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { LEVELS } from '../src/levels';
import { contentOf, type TrialFile } from '../src/trial/content';
import tried from '../src/trial/levels.json';
import spring from '../src/trial/spring.json';
import { wheelsOf } from '../src/train';
import {
  changes,
  faults,
  hollow,
  idle,
  narrow,
  needless,
  percent,
  unfair,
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
  /** What is wrong with a set of levels being tried, held to the one answer each came with. */
  const worked = (file: unknown) => {
    const { levels: trial, answers: came } = contentOf(file as TrialFile).content;
    const found = trial.map(work);
    // how often luck finds one is not kept for these, and is held to itself
    const lucky = Object.fromEntries(trial.map(({ id }, i) => [id, found[i].random]));
    console.log(`and ${trial.length} being tried`);
    return [
      ...faults(trial, found),
      ...idle(trial),
      ...trial.flatMap(unfair),
      ...trial.flatMap(({ id }, i) =>
        found[i].answers.length > 1 ? [`${id}: ${found[i].answers.length} answers`] : [],
      ),
      ...changes(trial, found, came as Answers, lucky),
    ];
  };
  const wrong = [
    ...faults(LEVELS, figures),
    ...idle(LEVELS),
    ...LEVELS.flatMap(unfair),
    ...LEVELS.flatMap(needless),
    ...LEVELS.flatMap((level, i) => [...hollow(level, figures[i].answers), ...narrow(level, figures[i].answers)]),
    ...worked(tried),
    ...worked(spring),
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
