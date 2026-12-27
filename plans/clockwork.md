# Clockwork: the first ten levels, playable

State: building, part 8 of 9.

## Context

Chris wants a puzzle game, played for the sake of solving puzzles: no
story, no mending. You fit wheels to a plate so that a spring turns each
dial at the right speed, the right way round. The rules, the stages and the
look were settled in conversation on 2026-12-24, and the look was approved
from a rendered level.

What nobody knows yet is whether the puzzles stay interesting. This plan
builds just enough to find out: wheels and stacking, a solver, ten levels
and hints, in the approved look, played on a phone. If levels 7 to 10 do
not make Chris stop and think, the rules change before anything is added.

**Out of scope:** chains, differentials, ratchets, steppers, a daily
puzzle, a level editor, unlocking. See _Agreed, for later plans_.

## The rules

Lengths are in wheel sizes. `src/train.ts` holds all of this and nothing
else does.

- **A wheel** of size n (1 to 4) has a radius of n and 16n teeth. Holes
  stand at whole numbers, at least 2 apart.
- **It meshes** with a wheel on the same tier when the holes are exactly
  the two sizes apart. So holes only connect along a row, a column, or the
  long side of a 3-4-5.
- **Meshing** reverses the turn and multiplies the speed by driver size
  over driven size. Speeds are exact fractions, never floats.
- **An axle** holds one wheel on each of two tiers, and they turn together.
- **It does not fit** when it would overlap a wheel on its tier, or miss one
  by less than 0.25; when it would cover, or come within 0.25 of, an axle
  that reaches its tier; or when it leaves the plate's room, 8.2 by 10.6.
  The spring's and the dials' axles reach both tiers, so nothing covers them.
- **The spring** is a fixed size 1 on the lower tier. Nothing stacks on it.
- **Locked:** two routes that give one axle different speeds stop everything.
- **Solved:** every dial at its speed, and nothing locked. Spare wheels may
  be left on the plate.

## The levels

These were made again when a dial was given its own wheel: `dials.md`.

Checked with a rough solver. _Random_ is how often placing parts blindly
solves it. `x,y` are holes; the spring turns at 1.

| #   | Name              | Spring | Dials: speed         | Other holes     | Tray          | Plate middle | Answers | Random |
| --- | ----------------- | ------ | -------------------- | --------------- | ------------- | ------------ | ------- | ------ |
| 1   | First turn        | 0,0    | 3,0: -1/2            | none            | 2             | 1.5,0        | 1       | 50%    |
| 2   | Turn back         | 0,0    | 2,2: 1               | 2,0             | 1 1           | 1,1          | 1       | 17%    |
| 3   | Big in the middle | 0,0    | 4,4: 1               | 4,0             | 1 3           | 3,2          | 1       | 9%     |
| 4   | Two on one        | 3,3    | 0,0: 1/4             | 0,3             | 1 2 2         | 1.5,1.5      | 1       | 13%    |
| 5   | Four holes        | 0,0    | 3,4: 1/6             | 3,0 0,4         | 1 2 3         | 2,2          | 1       | 3%     |
| 6   | Locked            | 0,0    | 0,4: 1/3             | 3,0 3,4         | 2 2 3         | 1,2          | 1       | 6%     |
| 7   | Your own way      | 6,5    | 2,1: -1/3            | 4,5 2,5 0,5     | par 4, cap 8  | 3,3          | 3       | 34%    |
| 8   | Two hands         | 6,3    | 2,3: 1 and 2,7: -1/3 | 5,7 4,3 0,7     | par 4, cap 8  | 3,5          | 3       | 16%    |
| 9   | Fast and slow     | 0,7    | 1,3: 2 and 4,3: -1   | 6,4 2,7 4,7     | 1 1 1 2 2 2 3 | 3,5          | 2       | 2%     |
| 10  | Nothing obvious   | 5,8    | 2,8: 1/2             | 5,6 2,4 5,4 6,2 | 1 1 2 2 2 3   | 4,5          | 1       | 0%     |

- **1 to 6 are exact:** the tray is what you need. 1 to 5 teach one idea
  each; in 6 the tempting placing locks the train.
- **7 and 8 are budgets:** any sizes, a slot each. The tray's length is the
  cap and a line across it marks par. The best answer to each is 3.
- **9 has parts to spare. 10 is missing the obvious one:** the easy answer
  needs two 3s, and the tray has one.

An answer counts only if every part in it is needed.

## Parts

- [x] **1. The project.** Copy `clockwork-look/` and `rough/` from the
      planning session's folder into `plans/look/` and `plans/rough/` first:
      that folder goes when its session is deleted. Then `/new-game`, named
      `clockwork`, ports 5210 and 5211. Offer the guardrails kit by its
      `INSTALL.md`. In a commit of its own, move artshape-render from v0.22.2 to
      v0.56.0: the approved look needs `GameGroup.surface`, from v0.55.0.
      _Check:_ `npm run check` green, and this file in `plans/clockwork.md`.
- [x] **2. The train.** `src/level.ts` (the `Level` type, and a reader that
      refuses a bad one by name) and `src/train.ts`: `fits(level, placed, part)`
      giving a reason or null, and `speeds(level, placed)` giving a fraction per
      axle, or locked. `plans/rough/solver.mjs` is the shape to follow, not to
      copy in. _Check:_ unit tests, one for each rule above that fails without
      it. One is known: in level 5, a 3 on the lower tier at 0,4
      is refused, because it leaves the plate's room; with room, it would hit
      the dial's axle.
- [x] **3. The solver and the levels.** `src/solve.ts` (every answer up to a
      number of parts), `src/levels.ts` (the table above), and
      `scripts/levels.ts`, run by `npm run levels`, which writes
      `src/answers.json` and is part of `check`. It fails if a level has no
      answer, if par is not at least one over the best, if the cap is under par,
      or if answers or random figures move from their baseline.
      _Check:_ the table's figures come out again, and a level broken on purpose
      is seen to fail.
- [x] **4. The game without its picture.** `src/game.ts`: place, move, lift,
      undo, restart, and time, which turns the axles. Whatever is placed can
      always be taken back. `src/progress.ts` keeps levels solved, best slots
      used, and what is on each plate. `src/hint.ts` takes the answer sharing
      most with the plate and gives one part to add, or one to lift if nothing
      can be added; asking again gives the next. The sled, arena and physics go,
      with artshape-physics itself. Each gate that held them gets a new job in
      the same change: `bench` times a hint and a step, `pace` gives way to
      `levels`, the autopilot plays the answers, the fuzzer places and lifts at
      random. _Check:_ from any plate the fuzzer reaches, following hints solves
      the level.
- [x] **5. The picture.** `src/teeth.ts`, `cogs.ts`, `finishes.ts` and
      `scene.ts`, from `plans/look/main.js` and `level.js`: brass below, steel
      above, a ruby spring, enamel dials, one opening per size, one warm lamp.
      The teeth are Crack the Safe 2's (`~/projects/cts2/train.js`), carried in
      with a note of where from. Raise the upper tier until it clears the ruby.
      Two additions: a lit ring over every hole a held part fits, drawn on top
      of whatever covers it, and the upper wheel lifting when a stack is held.
      _Check:_ the overlap test from `plans/look/check.js` over every answer,
      with its half-a-tooth-out case seen to fail; `look` pictures at 390x844
      and 1280x800; Chris sees both.
      Settled by Chris on 2026-12-24: the dial is smaller than in the look that
      was agreed, so that a wheel of 1 under it can be seen.
- [x] **6. The hands.** `src/drag.ts`: drag a part from the tray, drawn
      clear of the finger, or tap a part and then a ring. It lands on the tier
      where it meshes; if that is both or neither, the lowest it fits. A tap
      moves a placed wheel to the other tier, a hold lifts the upper wheel to
      show what is under it, and dragging it off returns it. _Check:_ smoke tests
      that solve levels 5 and 7 by touch alone at 390x844, every target at least
      44 px.
- [x] **7. The page.** The level list with all ten open, hint, undo and
      restart, and under the plate one line for a wrong dial: _Still_,
      _Backwards_, _Too slow_, _Too fast_ or _Locked_. No numbers beyond the
      level's own. The dial's gold frame moves at the wanted speed from wherever
      the hand is, so a wrong hand drifts away from it; when the speed comes
      right it eases back round the hand. Beating par earns a mark. Sounds: a
      click to place, a tick while running (taken out on 2026-12-27: it never
      stopped), a clunk when locked. _Check:_ a smoke
      test plays all ten from the answers.
- [ ] **8. Where the phone gets it.** WebGPU needs https, so the dev server
      over Wi-Fi will not do. Settled on 2026-12-24: GitHub Pages, public, at
      https://onion2k.github.io/clockwork/, put there by every push to `main`.
      _Check:_ it runs on Chris's phone, with the frame time read there and
      written down.
- [ ] **9. Chris plays it.** All ten, on the phone, before anything is
      explained. Did 7 to 10 make you stop and think? Did you ever try wheels at
      random? Was a stack ever hard to read? The answers go under this box, and
      decide what the next plan is.

Parts 2 to 4, 6 and 7 can be built on `sonnet` by the `builder` agent. Part
5 is judged by eye, so it stays on `opus`. Parts are built in order, on a
branch, and each waits for Chris's word before it is merged.

## Edge cases

- A part dropped on no hole, on a full one, or where it does not fit: back
  to the tray, with the reason shown on the plate.
- A second finger, a drag that leaves the screen, a call or a tab switch
  mid-drag: the part goes back, and none is lost or doubled.
- A wheel lifted while turning, or from the middle of a train: what it drove
  stops, and what is left keeps its place.
- A closed loop through a 3-4-5: the speeds can agree while the teeth do not
  line up. No such loop fits in the plate's room as it is, and `npm run
levels` would name one if the room or the holes ever changed. Loops of
  right angles always line up, which is why a size has 16 teeth.
- Budget at the cap: the tray takes no more, and says so by being full.
- An old save, a save naming a level that has gone, and no storage at all.
- Reduced motion: the train still turns, since that is the game; the shudder
  and the easing go.
- No WebGPU: a line saying so, and not a black page.

## Agreed, for later plans

Written here so it is not lost. Each is a plan of its own, in this order.

1. **Chains.** Pick two wheels and it joins them over any distance, keeping
   the direction. It needs a clear straight lane on its tier, a chained wheel
   cannot also mesh, and a level has one, rarely two. Kept as a list of
   wheels, so that weaving through more can come later.
2. **Differentials.** One sits on a dial's own axle. Its lower and upper
   wheels turn separately, and the dial turns at their average. Built, played
   and taken out: see `differentials.md`.
3. **The endgame: the obvious part missing.** For example, 3 times the
   spring's speed from wheels of 1, 2 and 4, by averaging 2 and 4. It comes
   after 1 and 2 because wheels alone make very few: the search found two
   such plates in about two million. With no differentials it has to come of
   wheels and chains, and nobody has yet looked how many there are.
4. **Ratchets and steppers,** only if the rest runs out of ideas.

Also agreed: a new part always gets a few exact levels of its own, several
levels are open at once and the hardest are optional, and hints never cost
anything.

## What the figures rest on

- **Good levels exist, but are rare.** About 17 million random plates gave
  roughly 600 with one or two answers and at least three tempting wrong ones.
  Changing one hole at a time and keeping the better plate finds them far
  faster, so that is how to look for more.
- **Rare is not the same as fun.** The solver counts answers and wrong turns.
  Only part 9 can say whether finding them is a pleasure.
- **60 frames a second** was measured on this Mac, headless, at a phone's
  resolution. No phone has been tried.

## Verification

`npm run check` green, with the `levels` gate in it, and `npm run fuzz --
--seeds 1-24` clean. Then the whole of it by hand: `npm run dev`, a 390x844
window, levels 1 to 10 solved by touch, one hint asked for in each, one level
locked on purpose, the page reloaded halfway through a level. Then part 9.
