/** The levels whose machine has to stop, as the browser's tests want them: the answer to each, and a way for whole wheels alone to move its row the way it should go. */
import { readFileSync } from 'node:fs';
import { ways } from '../scripts/ways';
import { HALTS, type HaltKind } from '../src/level';
import { LEVELS } from '../src/levels';
import type { Piece } from '../src/train';

const answers = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Record<string, Piece[][]>;

const of = (kind: HaltKind) => LEVELS.filter(({ rig }) => rig?.kind === kind);
export const HALTED = HALTS.map((kind) => ({ kind, levels: of(kind).map(asked) }));

function asked(level: (typeof LEVELS)[number]) {
  const { want } = level.dials[0],
    speed = Math.abs(want.n) / want.d;
  // that which goes the nearest to as fast as it should, so that what is wrong with it is that it never stops
  const off = ({ turns }: { turns: { n: number; d: number } }) =>
    Math.abs(Math.log(Math.abs(turns.n) / turns.d / speed));
  const [{ on: whole, turns }] = ways(level)
    .filter(({ turns }) => Math.sign(turns.n) === Math.sign(want.n))
    .sort((a, b) => off(a) - off(b));
  return { id: level.id, level, answer: answers[level.id][0], whole, turns };
}
