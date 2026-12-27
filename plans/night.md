# Clockwork: one night's work

State: agreed by Chris, 2026-12-26. Built that night; what is left is Chris's to say, and is at the end.

## Context

Chris asked for a night's work on four things: a better way to make puzzles than brute force, some sign of heading the right
way, the chalk levels brought up to the toys (perhaps as a raked zen garden), and a camera the player can move a little.

**What was found first:**

- **The feeling of no feedback is real.** On 65 of the 69 toy levels nothing the player has to put right moves until the very
  last part goes on. Up to then the game says nothing either way, so clearing the plate is the only move left.
- **Checking a plate is not what is slow.** The solver takes a fifth of a millisecond on a typical level. The time goes on
  random plates that were never going to be any good.

**Chris's answers, 2026-12-26:** feedback works back from the blue wheel; finished parts go straight into the live game, if
every check passes; one chalk level is taken to a finished sand garden, and the other five follow if it holds up.

## The order, and what goes live

Most useful first, so that a night cut short still leaves something whole. Each part is a branch of its own from `main`.

| #   | Part                                                                | Goes live                                        |
| --- | ------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | Arrows that work back from the blue wheel                           | done, 2026-12-26 (`4d06ec6`)                     |
| 2   | A camera that turns a little                                        | done, 2026-12-26                                 |
| 3   | A better way to make puzzles, and up to ten levels replaced with it | the maker no; six plates it found, the day after |
| 4   | First flower as a raked sand garden, then the other five            | done, 2026-12-26, five of the six                |

**What agreeing this allows, tonight and for these four parts only:** merging each part into `main` and pushing it, which
publishes it. Before each: `npm run check` green, fuzz seeds 1-24 clean, no private details in what is pushed. After each: the
live site is opened and played at 270 wide. If that finds a fault, the last good version is put back by a revert, pushed, and
nothing more is published until Chris has seen it. A part that is not finished or not good enough stays on its branch.

**Out of scope:** zen levels with no guide picture (later, as Chris said), the stepper, the endgame, a daily puzzle, speeds in
figures, any change to artshape-render, deleting any toy, machine or drawing.

## 1. Arrows that work back from the blue wheel

Any wheel joined to the blue wheel, or to a dial, gets an arrow of its own, saying how it has to turn. So a train can be built
from both ends: the spring's side really turns, the blue side says what it needs, and what is left to find is the gap.

- `wanted(level, placed)` in `src/train.ts`: the speed each hole has to have, worked back through teeth, chains and belts from
  each dial's `want`, for wheels the spring does not reach yet. It is the walk `speeds` does, begun at the other end.
- Once the spring turns those wheels their arrows go. The blue wheel keeps its own while it is wrong, as now.
- Two dials joined so that they ask different things of one wheel can never both be right. Those wheels get no arrow, and the
  line of words says that the two cannot both come right like this.
- `src/clue.ts` holds one light to a hole, and no longer to a dial: bright as a wheel is joined, then a quarter as bright.
  `src/picture.ts` draws them with the same tails and points, one to an axle, round its top wheel.
- One early level says in its own words that a train can be built from either end.
- _Check:_ unit tests for teeth, a chain, a belt, a stack, a rusted wheel, two dials that agree and two that do not; a fuzzer
  rule that a wheel put where its arrow is met always leaves the dial right; pictures at 270 and 390.

## 2. A camera that turns a little

Drag on a bare place, or with two fingers anywhere, and the whole scene turns about the middle of the plate: about 25° to
either side and 15° up or down. Let go and it swings back, so the puzzle is always played from the view it was laid out for,
and there is no button to learn. It works on the easel too.

- `src/orbit.ts`, new: how far round it is, its limits and its way back. It knows nothing of the page.
- `src/view.ts`: `pointAt` and `seenAt` assume the eye never turns to a side. They take the eye as it is.
- `src/drag.ts`: a drag that begins on nothing, or a second finger, is told to the orbit. A wheel in the hand goes back when a
  second finger comes, as now. A slip off a wheel never turns the camera, and a wheel tapped ready stays ready.
- **The risk is seeing what was never meant to be seen:** the wells and slots were cut to be looked into from one place. Every
  level is pictured at the four furthest turns, and the limits come in until nothing is wrong.
- With less motion asked for, it follows the finger and goes back at once.

## 3. A better way to make puzzles

Now: holes are thrown at a plate at random and the result is judged. Instead, `scripts/maker.ts` with `npm run make`:

1. **Start from the answer.** List every train a tray can make and the speed it gives, which is only arithmetic, and pick one
   worth finding.
2. **Lay it out.** Wheels only mesh at a few exact distances, so the holes are placed along the train a step at a time. Every
   plate has an answer from the start.
3. **Add temptations.** Extra holes go where a wheel in the tray would also mesh, so each one makes a believable wrong turn.
   `answers` in `src/solve.ts` says how many answers are left.
4. **Play it.** A pretend player builds from both ends by the arrows, and says how many choices it had, how often it had to
   take something off, and how soon it was told anything. That, and not only the odds of luck, is how plates are ranked.
5. **Keep them different.** Two plates with the same train, tray and shape count as one.

- _Check:_ the old search and the new one run on the same job for the same time, and the report gives both counts. If the new
  one is not clearly better, the report says that and nothing is replaced.
- Then the pretend player is run over all 69, and up to ten of those that play worst get new plates. Each keeps its name, its
  toy or machine, its place and its id. `test/levels.test.ts` still holds a chapter easy where it begins and hard where it ends.

## 4. The sand garden

A round tray of raked sand turns under a rake on an arm, in place of the slate and chalk. The puzzle is the same.

- **The furrows are solid,** with two slopes each that the lamp catches. A rake has several teeth and leaves parallel lines,
  and a new pass covers an old one. The marks are the ring in `src/drawing.ts`; what changes is what each one looks like.
- **Stones, moss and a little bridge or lantern** stand where the right pattern leaves room, so the right wheel rakes round
  them and a wrong one runs over them, with the rake seen to ride up. That is a guide with no picture, and the way to zen
  levels later. The painted hint becomes the faintest pressed line.
- **A levelling board** takes the place of the sponge. Real mechanical sense throughout, by the five points in
  `plans/carved.md`.
- **First flower first:** three moving sketches with different sand, rake and light, the best one built and finished. Then
  Widdershins, Full bloom and Snowflake, which are the same machine; Garland, as a long bed that goes by; and Curiosity, whose
  cat is drawn with a single stick. If the cat reads worse in sand than in chalk it stays in chalk, and the report says so.
- **The chalk stays in the code.** Each level says which it is made of, so going back is a word a level.
- _Check:_ within the limits a machine is held to now (32,000 triangles, 46 things to draw), the perf budget, and a phone 270
  wide. The levels gate also refuses a stone that the right pattern touches.

## How the night is run

- Before Chris goes: ask the Mac to stay awake. It has to be left plugged in with the lid open.
- Part 3 is scripts, so the `builder` agent can start it while parts 1 and 2 are built here. Only one part runs the browser,
  the bench or the mutation gate at a time.
- Tests first, seen failing. The gates, the docs (`CLAUDE.md`, `README.md`) and the mutation baseline go with each part.
- No decision waits for Chris. Where one comes up, the smaller and more reversible choice is made and written in the report.
- This plan goes into the repository as `plans/night.md`, ticked as it goes.
- If a usage limit stops the work, what is live is whole and the rest is on its branch.

## In the morning

One message: what is live, what is not and why, what was decided alone, and films of parts 1, 2 and 4, with the sand beside the
chalk. Three things only Chris can say: whether the arrows stop the resetting or give too much away, whether the camera should
swing back or stay where it is put, and whether sand beats chalk.

## Verification

For every part: `npm run check` green, `npm run fuzz -- --seeds 1-24` clean, the mutation gate over the files touched, new
pictures looked at, boot, frame and download given before and after, and the levels it changes played on the live site at
270x600 by script. Nobody will have tried it on a real phone, and the report will say so.

## What came of it

- **3, the puzzle maker.** Set beside the old search on four jobs, three times each, for thirty seconds: the old one found more
  plates in seven of the twelve and the new one in five. The new one was ahead every time with a belt and a rusted wheel, behind
  every time with three plain wheels, and there was little in it with a chain. So it is not clearly better, and by what was
  agreed no level was replaced. What it does have is the pretend player. That names the levels where the most work is thrown
  away, Last of all and Tight line first, and found a plate that plays better for six of the ten worst. Chris had those six put
  in on 2026-12-27: Last of all, The long way, Night shift, Change of heart, Odd job and Fair wind. The maker itself is still on
  `build/maker`, and is not in the game.
- **4, the sand.** Five of the six are raked. Curiosity was tried with a rake of two widths, and its cat could not be
  made out with either, so it is chalk still. First flower has a lantern in the middle and Widdershins a small pine; the
  bridge was not made. What is raked is a little darker than the sand, or it could not be read from a phone at arm's length.
- **Decided alone:** that nothing was replaced that night; that the second part of the list is called
  Drawings, since five of the six are not chalk.
- **For Chris, from play:** whether the arrows stop the resetting or give too much away; whether the plate should stay where it
  is turned; whether sand beats chalk.
