import { configDefaults, defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

/** Vitest's own order, the longest first, but for one file that is before them all: `test/loads.test.ts` says why. */
class LoadsFirst extends BaseSequencer {
  override async sort(files: TestSpecification[]) {
    const first = ({ moduleId }: TestSpecification) => (moduleId.endsWith('/loads.test.ts') ? 0 : 1);
    return (await super.sort(files)).sort((a, b) => first(a) - first(b));
  }
}

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // What makes and chooses the levels being tried is a script, which the mutation gate does not change. Its tests go
    // through every rule there is thousands of times over, and would be run again for each change to any of them.
    exclude: [
      ...configDefaults.exclude,
      ...(process.env.STRYKER_MUTATOR_WORKER ? ['test/{maker,pool,steps,alike,grade,twenty,made,felt}.test.ts'] : []),
    ],
    environment: 'node',
    setupFiles: ['test/breath.ts'],
    sequence: { sequencer: LoadsFirst },
    // A test is timed out only so that one which never ends is caught: how fast the game steps is the bench's to
    // hold, not this. Vitest's own five seconds failed tests at random in three games copied from here, each a test
    // that plays the real game for a few seconds, on a busy machine and on a CI runner a third the speed of the
    // one they were written on. The tests here take a thirtieth of a second at most; a game's will not.
    testTimeout: 30_000,
  },
});
