/**
 * Every module loads, the levels among them, which are read as theirs does.
 *
 * It is run before the rest (`vitest.config.ts`), for the mutation gate's sake. A fault that stops a module from loading
 * stops every test file that has it at its top, and a file that does not load fails no test: the gate gives up there
 * and counts the fault as let through. A hundred and fifty were, until each was loaded inside a test, and that one first.
 */
import { describe, expect, it } from 'vitest';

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
