/** Days made of the tests' own plates, for what the game does with a day, whatever the store that ships holds. */
import { daysAt, type Stored } from '../src/days';
import type { Content } from '../src/game';
import type { Level } from '../src/level';
import { contentOf, PLATE_CONTENT, PLATES } from './plates';

/** A store of these, with what the solver finds for each, found when it is asked for. */
export function storeOf(levels: readonly Level[]): Stored[] {
  const { answers } = contentOf(levels);
  return levels.map((level) => ({
    level,
    get answers() {
      return answers[level.id]!;
    },
  }));
}

export const STORE = storeOf(PLATES);

/** The tests' plates, with the days there are on day `n` beside them. */
export const dated = (n: number, content: Content = PLATE_CONTENT, store = STORE): Content => ({
  ...content,
  days: daysAt(store, n),
});
