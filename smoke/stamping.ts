/** The levels with a stamp, as the browser's tests want them: the answer to each, and a way for whole wheels alone to move the belt the way it should go. */
import { readFileSync } from 'node:fs';
import { ways } from '../scripts/ways';
import { readLevel } from '../src/level';
import type { TrialFile } from '../src/trial/content';

const { steps } = JSON.parse(readFileSync('src/trial/stamp.json', 'utf8')) as TrialFile;

export const STAMPED = steps[0].levels.map((made) => {
  const level = readLevel({ ...made, name: steps[0].name }),
    { want } = level.dials[0],
    speed = Math.abs(want.n) / want.d;
  // that which goes the nearest to as fast as it should, so that what is wrong with it is that it never stops
  const off = ({ turns }: { turns: { n: number; d: number } }) =>
    Math.abs(Math.log(Math.abs(turns.n) / turns.d / speed));
  const [{ on: whole, turns }] = ways(level)
    .filter(({ turns }) => Math.sign(turns.n) === Math.sign(want.n))
    .sort((a, b) => off(a) - off(b));
  return { id: made.id, level, answer: made.answers[0], whole, turns };
});
