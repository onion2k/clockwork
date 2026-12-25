# Clockwork: a dial comes with its wheel

State: being built, on `build/chains`. Chris played the game on 2026-12-24
and found the dials confusing: a dial sits over the hole where the player
has to put a wheel, and a wheel goes on a shaft, which a dial would block.
Chris's answer is that the wheel under a dial is there when the level
starts, and that the levels may be made again to suit.

## The rule

- **A dial's wheel is the level's,** of a size and on a tier the level says,
  as the spring's is. It is never lifted, moved, counted or in the tray.
- **Nothing goes on a dial's hole,** on either tier, as nothing goes on the
  spring's.
- **A chain may go round it,** as it may round the spring's.
- **Pressed, it says that it stays,** and so does the spring's.
- Everything else in a train is as it was: what it meshes with, what covers
  its axle, what turns it.

So a level is two ends that can be seen from the start, and what goes
between them.

## The levels

All made again, by search, since a dial's wheel is no longer the player's to
choose: the old first level would be solved as it opened. The old ones are
not kept, and the new have names of their own, so that a save has nothing
solved that was not played. The order of what is brought in stays: one
wheel, which way it turns, two on an axle, a lock, a budget, spare wheels,
and then the chain.

What a level must be, beside what the levels gate holds already:

- not solved, nor any dial turning, with nothing on it;
- no hole that nothing could ever go in;
- a wrong way to try that a player would think of, from the third on.

## Parts

- [x] **1. The rule,** through the game, the solver, the hints, the hands and
      the picture, with the tests on plates of their own (`test/plates.ts`), so
      that they stand still when the levels move.
- [x] **2. The levels,** and the lines that teach. Twenty-four: fourteen with
      wheels alone and ten with a chain, the first of them solved by the chain
      with no wheel at all. They were found by `plans/rough/dial-search.mjs`,
      whose answers `src/solve.ts` finds again.
- [ ] **3. Chris plays them.**
