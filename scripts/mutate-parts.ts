/**
 * The files the mutation gate goes over, in parts. Stryker first runs every test there is with every line of what it is
 * to change counted, and over all of it at once that is half an hour, in which one test or another runs out of its own
 * time. A part at a time, the longest takes twelve minutes, on a machine that is at other work.
 */

/** What goes together: what plays, what is round it and small, and the machines. The rules are what is left. */
export const PARTS: readonly (readonly string[])[] = [
  ['game', 'drag', 'invariants', 'autopilot', 'hint', 'gold', 'gilding', 'tally', 'progress', 'clue'],
  [
    ...['room', 'stand', 'toy', 'tray', 'works', 'steam', 'teeth', 'orbit', 'gaze', 'arrival', 'rungs', 'sound'],
    ...['install', 'offline', 'frame-cost', 'random', 'levels', 'dress', 'words', 'chapters/making', 'trial/content'],
  ],
  [
    ...['seat', 'rig', 'stage', 'window', 'well', 'drawing', 'draughtsman', 'pictures', 'acts/act', 'acts/bears'],
    ...['acts/boat', 'acts/cuckoo', 'acts/frog', 'acts/horse', 'acts/mouse', 'acts/seals', 'acts/serpent'],
    ...['acts/smiths', 'acts/sweets'],
  ],
].map((part) => part.map((name) => `src/${name}.ts`));

/**
 * What Stryker is given for each part. The last is all that its config names and no part here does, so that a new file
 * is gone over without being put in one.
 */
export const parts = (all: readonly string[]): string[] =>
  [...PARTS, [...all, ...PARTS.flat().map((file) => `!${file}`)]].map((part) => part.join());
