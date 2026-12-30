/** The levels that were tried, as `scripts/tried.ts` reads them from their files. */
import { describe, expect, it } from 'vitest';
import file from '../scripts/trial-gold.json';
import { contentOf, type TrialFile } from '../scripts/tried';
import { placing } from '../src/levels';

const FILE = file as unknown as TrialFile;
const plate = (id: string) => ({ ...FILE.steps[0].levels[0], id });

describe('the levels of the trial', () => {
  it('are listed by their steps, in one part, and numbered through from one', () => {
    const { parts, content } = contentOf({
      steps: [
        { name: 'Step 1', levels: [plate('t-a'), plate('t-b')] },
        { name: 'Step 2', levels: [plate('t-c')] },
      ],
    });
    expect(parts.map(({ name }) => name)).toEqual(['Trial']);
    expect(parts.map(({ chapters }) => chapters.map((c) => [c.name, c.levels.length]))).toEqual([
      [
        ['Step 1', 2],
        ['Step 2', 1],
      ],
    ]);
    expect(content.levels.map(({ id, name }) => [id, name])).toEqual([
      ['t-a', 'Step 1'],
      ['t-b', 'Step 1'],
      ['t-c', 'Step 2'],
    ]);
    const placeOf = placing(parts);
    expect(content.levels.map((l) => placeOf(l))).toEqual([1, 2, 3].map((number) => ({ number, of: 3 })));
  });

  it('are refused by name where one will not do', () => {
    const wrong = { ...plate('t-bad'), holes: [] };
    expect(() => contentOf({ steps: [{ name: 'Step 1', levels: [wrong] }] })).toThrow('t-bad');
  });
});
