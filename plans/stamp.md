# Clockwork: the stamp

State: agreed by Chris on 2026-12-28 and built that day. Chris played the five at `?trial=stamp`, and had them put in the game the same day, as the
chapter _Stop and start_. What came out otherwise than it says here is at the end, and what putting them in settled is after that.

## Context

Chris played the five ticking levels and found that the partial cog works but nothing needs it: "there being no reason to use the partial cog over
the full cog. Either would make a working mechanism." Of the two sketches of a job for it, Chris chose the stamp.

The aim is five levels where a full cog fits, turns, and visibly spoils the work, so that the partial cog is there for a reason.

## What you will play

- **A biscuit maker in a window under the plate.** The spring lifts and drops a stamp, steadily. Your last cog, the blue one, moves a belt of
  biscuits past it.
- **The belt has to stop while the stamp is down.** Only the partial cog can make it stop.
- **You are never told that.** You see it in the biscuits. There are no figures, as ever.

| What you put on                           | What you see                                                      |
| ----------------------------------------- | ----------------------------------------------------------------- |
| A full cog, at any speed                  | The belt never stops, and every star is dragged into a smear      |
| The partial cog where it ticks too often  | Every other biscuit goes by with no star                          |
| The partial cog where it ticks too seldom | The stamp comes down twice on the same biscuit                    |
| The right speed, the wrong way            | The biscuits go back into the oven                                |
| The right cogs                            | One clean star on each, the lamps light, and they drop into a tin |

## What I found by counting

| Question                                                | Found                                                                |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| Are there puzzles where a full cog runs, and spoils it? | Yes: 123 in three minutes, and 45 of them properly different         |
| Do they feel different?                                 | **Less than I'd like:** 40 of the 45 begin with the same move        |
| Two blue cogs, one for the stamp and one for the belt?  | **Hardly any:** one or two in a long search. There is no room for it |

- **That same first move** is a chain or belt from the spring's cog to the one that carries the partial cog. So the five are chosen by hand to
  begin in three different ways.
- **The two-cog puzzle is dropped.** It was the one in the sketch, where you work out which half should stop. Some of that is left: on most of
  these plates the partial cog can go in more than one place, and only one stops the belt at the right moments.
- **It is enough for about six levels in the main game,** which is the most any one machine has there. More would need other
  machines that have to stop and start, such as a bottle filler or a ticket punch.

## The five levels

At `?trial=stamp`, with their own save. The five at `?trial=step` stay as they are, and the main game is not touched.

| #   | New in it                             | Pieces | Ways to be wrong | The stamp falls |
| --- | ------------------------------------- | ------ | ---------------- | --------------- |
| 1   | The smear, with a chain first         | 4      | 8                | twice a turn    |
| 2   | Cogs alone, with no chain or belt     | 4      | 4                | twice a turn    |
| 3   | How often it stops matters            | 4      | 8                | once a turn     |
| 4   | The chain comes after the partial cog | 6      | 5                | twice a turn    |
| 5   | A belt after it, which turns it back  | 5      | 4                | once a turn     |

A turn of the spring is seven seconds, so on 3 and 5 it is seven seconds from one stamp to the next. If that drags when I see it, I change those
two plates for ones that stamp twice a turn.

## The machine

- **It makes sense as a machine.** Biscuits come out of an oven, ride the belt under the stamp and drop into a tin. The stamp is a hopper of icing
  sugar with a star cut in its foot, so it is plain where the white comes from.
- **It is carved in the round,** to the five points in `plans/carved.md`. The spring's half is red and yours is blue.
- **It is read on your phone,** about 270 across: few biscuits, large, with a white star on brown.
- **It makes no ticking noise.** There is one soft sound when it comes right, as the other machines have.

## The order of work

1. **The rule and the machine's timing,** tests first, with nothing drawn.
2. **The machine drawn.** I send you a picture of it right and of it wrong, and carry on without waiting.
3. **The five levels, the page and the words.** The line says _Blue wheel: should stop for the stamp_ in place of _should tick_, and _stops too
   often_ or _stops too seldom_.
4. **Every check,** which takes about eight minutes, then live.

**It was to stop there** if the smear could not be told from a clean star at 270 across. It can, on the smallest of the five.

**Then you play the five.** The question is whether the partial cog now has a reason. If it has, the next plan is six of them in the main game.

**Out of scope:** the main game; turning a partial cog round by a tap; the cuckoo; other machines that stop and start.

## How it is built

- **A rig of its own kind,** `'stamp'` (`StampPlan` in `src/level.ts`), which has its box, its window, its seat and its chains as a stage has
  (`isBoxed`). What it is doing is `src/stamp.ts` and its picture `src/machines/stamp.ts`, put on with `boards.ts` as the stages are.
- **`readLevel`** refused a stepper with any rig. It allows one with this kind alone, and refuses this kind without one. A stroke of the
  stamp is a jump of the blue wheel, so the wanted beat is held to the plan as `rigWants` holds the speed.
- **The belt goes as the wheel does.** `Rig.step` is told the last wheel's average speed, which knows nothing of jumps. It will be told as
  well how far that wheel has really turned (`motion.dials[0].hand`, as a toy is), and only this kind reads it.
- **Coming into step** (`Stamp.settle`): the belt is brought to whole biscuits, and the stamp to the middle of a wait. Where it is wrong they are
  brought to the worst of it, as every stage is. A smear is as long as the belt went while the stamp was down, and is never painted on.
- **The levels:** `src/trial/stamp.json`, with a set in `src/trial/index.ts` and a key in `src/tally.ts`. Found by `plans/rough/stamp-search.ts`,
  which is written.
- **A new rule in the levels gate** (`scripts/levels.ts`): a level with a stamp is refused where no train of whole cogs runs the belt. That is what
  was wrong with the last five.
- **Written down:** `plans/stepper.md` gets what Chris said and its sixth rule changed. `CLAUDE.md` gets the stamp, its edge cases, and the right
  time for `check:quick`, which is about 36 seconds and not 10.

## Edge cases

- The partial cog, or the wheel under it, lifted while the stamp is down, or in the middle of a jump.
- A lock, which stops the stamp too. The blue wheel standing, where the stamp falls on one biscuit over and over: the star gets no deeper and
  nothing piles up.
- A right plate opened again: in step at once, with clean biscuits and no sound.
- Changed from right to wrong and back: spoilt biscuits ride off, and are not mended on the belt.
- Less motion asked for: it goes, being the game, and nothing shakes or falls.
- Hidden and come back to; the window on a phone held sideways; the eye turned as far round as it goes.

## Verification

- **Unit tests, seen to fail first:** each row of the table of what you see, on a real plate; a clean star on every biscuit for ten turns of the
  spring once right; what is refused by the reader and by the new rule. Each new test is checked by breaking the line it is for.
- **`test/stage.test.ts`, `rig.test.ts` and `look`:** the other ten stages and every picture unchanged.
- **The fuzzer:** `npm run fuzz -- --stamp`, with a new rule that a solved stamp never smears; then `-- --seeds 1-24`.
- **The browser:** `smoke/stamp.spec.ts` plays all five by touch at 270 and 390 across, and puts a full cog in the partial one's place on each
  to see the smear. New pictures in `smoke/look.spec.ts`, right and wrong.
- **Loading and drawing:** the download is 328,034 bytes now, of 409,600 allowed. The figures before and after go in the report.
- **`npm run check` green,** and after the push the five played on the live page.

## What came out otherwise

- **It is not one of the stages.** Every stage is two halves that go steadily and are in step or are not. This is one half that has to stop for the
  other, so all the stages' timing would have been bent to fit it. It is a rig beside them, and shares with them what they are let into.
- **Its box is 36 by 20,** where a stage's is 43 by 26. At a stage's size it had room on two of the five plates.
- **Plate 4 has the smallest machine,** at 0.85 where the others are at 1.05 or 1.2.
- **A star is lost where the sifter comes down off the middle of a biscuit** by more than it takes to be all on it. Before that, a slow train of
  whole cogs left a clean star at a biscuit's edge now and then, which the browser's test found and no unit test had.
- **On three of the five a train of whole cogs runs the belt at just the speed that is asked for,** and spoils every star. On plate 2 the nearest is
  half as fast, and on plate 5 four times.
- **A frame that came half a second late smeared a star on a plate that was right,** because all that a wheel turned in a frame was spread evenly over
  it. The fuzzer found it, on five seeds of twenty-four. The belt now goes by its own jump inside a frame, and stands until that begins.
- **The line says nothing of stopping until something has gone by:** how fast the blue wheel should go, and which way, and no more.

## In the game

- **A chapter of their own, _Stop and start_,** after _All together_ and before the made levels, since the wheel that ticks is a thing to be learnt.
  They are _Wait for it_, _Fresh batch_, _Take your time_, _Piece of cake_ and _Icing on the cake_, the same plates in the order they were tried.
- **The first says where the wheel goes** while its plate is bare: _The wheel with a gap goes on top of another_. Nothing says what it is for.
- **The same machine is on all five,** which no other chapter has, and none begins as easily as the first of the other chapters do. Both are for
  the levels still to come.
- **What they showed that a page of their own had not:** the odds of luck never put on a wheel that ticks, so they were nought on every level with
  one; the gate would have taken a whole wheel in an answer for one that ticks; and on _Piece of cake_ five cups of one size stood
  over the edge of the tray.
