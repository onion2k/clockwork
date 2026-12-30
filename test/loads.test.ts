/**
 * Every module loads, the levels among them, which are read as theirs does.
 *
 * It is run before the rest (`vitest.config.ts`), for the mutation gate's sake. A fault that stops a module from loading
 * stops every test file that has it at its top, and a file that does not load fails no test: the gate gives up there
 * and counts the fault as let through. A hundred and fifty were, until each was loaded inside a test, and that one first.
 *
 * The levels that are being tried are read here too. Some have what none of the game's own has, as a spring that waits,
 * and a fault in reading that stopped the files that read one at their top, and nothing here.
 */
import { describe, expect, it } from 'vitest';
import type { TrialFile } from '../scripts/tried';

// main.ts is the page and sw.ts the worker: each begins as it loads, and neither has what it wants here
const MODULES = import.meta.glob(['../src/*.ts', '../src/chapters/*.ts', '!../src/main.ts', '!../src/sw.ts']);

describe('a module', () => {
  it.each(Object.keys(MODULES))('loads: %s', async (name) => {
    await expect(MODULES[name]()).resolves.toBeDefined();
  });

  it('is one of all there are', () => {
    expect(Object.keys(MODULES).length).toBeGreaterThan(40);
    expect(Object.keys(MODULES)).toContain('../src/levels.ts');
  });
});

// the module is loaded inside the test as well, since it has the reader at its own top
const TRIED = import.meta.glob<{ default: unknown }>('../scripts/trial-*.json');

describe('the levels that were tried', () => {
  it.each(Object.keys(TRIED))('are read: %s', async (name) => {
    const { contentOf } = await import('../scripts/tried');
    const { content } = contentOf((await TRIED[name]()).default as TrialFile);
    expect(content.levels.length).toBeGreaterThan(0);
  });

  it('have the spring that waits among them', () => {
    expect(Object.keys(TRIED)).toContain('../scripts/trial-spring.json');
  });
});
