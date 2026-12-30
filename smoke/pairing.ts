/** The levels with two wheels to bring right, as the browser's tests want them: the answer to each, and the shortest way of having either wheel right with the other going wrong. */
import { readFileSync } from 'node:fs';
import { TRIOS, type TrioKind } from '../src/level';
import { LEVELS } from '../src/levels';
import { answers } from '../src/solve';
import { dialRight, type Piece } from '../src/train';

const written = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Record<string, Piece[][]>;

const of = (kind: TrioKind) => LEVELS.filter(({ rig }) => rig?.kind === kind);
export const PAIRED = TRIOS.map((kind) => ({ kind, levels: of(kind).map(asked) }));

function asked(level: (typeof LEVELS)[number]) {
  /** What is on the plate where only the blue wheel is right, and where only the yellow is. */
  const half: [Piece[] | null, Piece[] | null] = [null, null];
  /** And where both are going, and wrong: the first there is of each two ways to be that, which is no more than a few. */
  const wrong = new Map<string, Piece[]>();
  answers(level, undefined, (turning, on) => {
    const right = level.dials.map((dial) => dialRight(dial, turning[dial.hole]));
    for (const i of [0, 1])
      if (right[i] && !right[1 - i] && turning[level.dials[1 - i].hole] && on.length < (half[i]?.length ?? Infinity))
        half[i] = [...on];
    const goes = level.dials.map(({ hole }) => turning[hole]);
    if (!right[0] && !right[1] && goes[0] && goes[1]) {
      const how = goes.map((g) => `${g!.n}/${g!.d}`).join();
      if (!wrong.has(how)) wrong.set(how, [...on]);
    }
  });
  return {
    id: level.id,
    level,
    answer: written[level.id][0],
    blue: half[0]!,
    yellow: half[1]!,
    wrong: [...wrong.values()],
  };
}
