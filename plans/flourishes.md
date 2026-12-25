# Clockwork: the machine round the puzzle

State: built, on `build/flourishes`, and waiting for Chris to look at it. Chris asked for it on 2026-12-25:
"add some flourishes and effects to the graphics. Maybe some glass windows into
the machines, extra dials and gauges, cogs and levers, gems and plaques,
scratches, dirt, pipes with liquid and bubbles... Things to make the level more
immersive and interesting really." The endgame waits until Chris has played.

## What it is

The plate becomes the front of a machine. There is glass let into it with works
turning behind, a gauge, a sight glass with liquid and bubbles, a lever, gems
and a plaque; pipes and a tank stand round it; and the metal has been used.

**One idea holds it together: the machine wakes as the plate comes right.** The
liquid rises and the needle climbs with the share of the dials that are right.
Solved, the gems light, the glass brightens and the lever goes over. Locked, the
works stop with the spring, and the needle goes into the red.

**Out of scope:** any change to a rule, a level, a save or a sound; anything
that can be pressed; anything a level needs to be solved.

## What holds

1. **The puzzle is in front.** The wheels, the holes and the dials are the
   brightest and the cleanest things there are. All else is darker, is lower than
   the underside of the lowest wheel, and gives no light in a colour that already
   means something: gold is right, pale blue is a hint.
2. **Nothing stands where a wheel could go,** on either tier, right or wrong. It
   is worked out from what fits on the bare plate and never from the answers, so
   what is left bare tells nobody anything.
3. **Nothing is taken for a part of the puzzle.** No gem is red, since the
   spring's is; no gauge is blue, since a dial is; what turns is under glass.
4. **A level is always dressed the same,** by its name, and no two alike. The
   first are plain and the later ones are richer.
5. **With less motion asked for** nothing moves that is not the puzzle. What the
   machine says it still says, at once.
6. **It keeps to the budgets,** and is given up with the rungs on a slow machine.

## Parts

- [x] **1. The look,** seen at a phone's size and a desktop's, and gone over by eye.
- [x] **2. Where things stand** (`src/dress.ts`), held to 2 and 4 by unit tests.
- [x] **3. What the machine does** (`src/works.ts`), held to 5 by unit tests.
- [x] **4. The gates:** the pictures written again, each looked at; perf, bench,
      leaks, fuzz, mutation; a stage in the smoke test.
- [ ] **5. Chris looks at it.**

## What was found on the way

- **The fuzzer found the needle going off the end of its scale:** freed from a
  lock it swung back past nought. There is a pin at each end now.
- **A tick on a gauge was a bevelled solid,** and the marks on one gauge were 8,328
  triangles. What is printed is a flat band now, and the machine on the fullest
  plate went from 101,000 triangles to 50,000, which a unit test holds it under.
- **A very fine clear coat on a small curved thing** puts the whole lamp in one
  pixel, and the bloom makes a white blot of it. `rough/sparks.mjs` counts them.

## What is not known

- What it costs on a phone. On this Mac a frame went from 1.17 ms to 1.38, of the
  8 there are. The steam and the dust are the first thing given up, with the soft dark
  in the corners; the shapes stay at every rung. On the first phone it was seen on, on
  2026-12-25, it was smeared: the ladder had believed what the phone said of its
  GPU, and taken it to one pixel a point (`src/rungs.ts`).
