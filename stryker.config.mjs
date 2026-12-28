// The logic is mutated and not the page: main.ts, page.ts and little.ts are the page, matrix.ts,
// picture.ts, cogs.ts, toys.ts, rigs.ts, stages.ts and what is in machines and toybox, sheet.ts, carve.ts, craft.ts, finishes.ts and lighting.ts its picture, sw.ts
// the browser's own events, debug.ts the test API and trial/index.ts and trial/asking.ts what the trial has on the page, and of them only the marks on a wheel's metal are held by a unit
// test. The chapters are the levels themselves, which the levels gate holds to their answers, exactly. The rest is
// stepped headless, frame-cost.ts among them: it is the perf gate's measuring
// arithmetic, with a clock of the test's own. The survivors are judged by
// scripts/mutation-check.ts against mutation-baseline.json; break is the
// budget, a score the whole suite may not fall under, set below the first
// run's and raised as the baseline comes down.
export default {
  testRunner: 'vitest',
  mutate: [
    'src/**/*.ts',
    '!src/main.ts',
    '!src/page.ts',
    '!src/little.ts',
    '!src/matrix.ts',
    '!src/picture.ts',
    '!src/pool.ts',
    '!src/dressing.ts',
    '!src/toys.ts',
    '!src/rigs.ts',
    '!src/stages.ts',
    '!src/machines/*.ts',
    '!src/toybox/*.ts',
    '!src/carve.ts',
    '!src/sheet.ts',
    '!src/chapters/!(making).ts',
    '!src/craft.ts',
    '!src/ornaments.ts',
    '!src/cogs.ts',
    '!src/finishes.ts',
    '!src/lighting.ts',
    '!src/debug.ts',
    // in two, since a list given to Stryker by hand is split at its commas
    '!src/trial/index.ts',
    '!src/trial/asking.ts',
    '!src/sw.ts',
  ],
  incremental: true,
  // every line of the solver is counted in the first run of the tests, which is forty times as slow for it
  dryRunTimeoutMinutes: 20,
  // a mutant that runs out of time is counted as caught, so on a busy machine five seconds of grace caught some that nothing does
  timeoutMS: 30_000,
  reporters: ['clear-text', 'progress', 'json'],
  thresholds: { high: 80, low: 60, break: 50 },
};
