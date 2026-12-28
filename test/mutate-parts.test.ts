/** The mutation gate is run in parts, and what matters is that no file is left out of all of them, or is in two. */
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import baseline from '../mutation-baseline.json';
import config from '../stryker.config.mjs';
import { PARTS, parts } from '../scripts/mutate-parts';

describe('the parts the mutation gate is run in', () => {
  const named = PARTS.flat();
  it('name files that are there and are judged, each once', () => {
    expect(new Set(named).size).toBe(named.length);
    for (const file of named) {
      expect(existsSync(file), file).toBe(true);
      expect(Object.keys(baseline), file).toContain(file);
    }
  });
  it('are handed on whole: nothing the config says has a comma in it, which Stryker would split it at', () => {
    expect(config.mutate.filter((glob) => glob.includes(','))).toEqual([]);
  });
  it('end with everything that is in none of them, whatever that is', () => {
    const all = parts(['src/**/*.ts', '!src/main.ts']);
    expect(all).toHaveLength(PARTS.length + 1);
    expect(all[0].split(',')).toEqual(PARTS[0]);
    expect(all.at(-1)!.split(',')).toEqual(['src/**/*.ts', '!src/main.ts', ...named.map((file) => `!${file}`)]);
  });
});
