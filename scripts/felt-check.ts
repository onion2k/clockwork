/**
 * What a player sent back from the trial, set beside what the pretend player said of each level: see `felt.ts`. It is a
 * report and not a gate, and ends well whatever the answers are.
 *
 *   npm run felt -- sessions/phone.txt sessions/2027-01-01.jsonl            in the order they were played
 *   npm run felt -- sessions/phone.txt --levels                             with a line to every level
 *
 * A file is the text the game's Send gives, or a recording made by `npm run record`.
 */
import { readFileSync } from 'node:fs';
import type { TrialFile } from '../src/trial/content';
import made from '../src/trial/levels.json';
import spring from '../src/trial/spring.json';
import stamp from '../src/trial/stamp.json';
import step from '../src/trial/step.json';
import { knownOf, read, report, whose } from './felt';
import first from './trial-first.json';
import second from './trial-second.json';

const USAGE = 'usage: npm run felt -- <tally.txt or session.jsonl> [more, in the order played] [--levels]';

const args = process.argv.slice(2);
const paths = args.filter((arg) => arg !== '--levels');
if (!paths.length || paths.some((path) => path.startsWith('--'))) {
  console.error(USAGE);
  process.exitCode = 1;
} else {
  const trials = [first, second, made, spring, step, stamp].map((file) => knownOf(file as unknown as TrialFile));
  let known = trials[2];
  let at = '';
  try {
    const files = paths.map((path, i) => {
      at = path;
      const text = readFileSync(path, 'utf8'),
        its = whose(text, trials);
      if (i && its !== known) throw new Error('this is of another trial than the one before it');
      known = its;
      return read(text, known);
    });
    console.log(report(known, files, args.includes('--levels')).join('\n'));
  } catch (error) {
    console.error(`${at}: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
