# Clockwork: three zen gardens

State: agreed by Chris, 2026-12-27; built, in the game, and played.

## Context

Zen levels with no guide picture were Chris's idea, kept for later. Five drawings have since been raked in sand, and Chris says sand is
better than chalk. So now three zen levels are made to try, and no more than three until they have been played.

**Chris chose, 2026-12-27:** only the stones say what the last wheel should do; and they go in the main game.

## What the player will see

- **A bed of bare sand with stones in it.** No pattern is pressed there, and no arrows show on the plate.
- **The line under the plate** says _Rake a way round the stones_. It never says how fast, or too slow, or backwards.
- **A wrong last wheel** rakes a pattern that runs into a stone. The rake rides up over it, as it does now, and only then does the line say
  _The rake runs over a stone_. The small picture on the button marks that stone, so that it is seen from the plate on a phone.
- **The right one** rakes round every stone. The view goes over to the garden by itself, as it does now, and the pattern is finished there.
  Nobody has been shown it before that.

**What stays as it is everywhere else:** Hint, Undo and Clear; the gold at a dead end; _Locked_; and _Solved_, which comes as soon as the
wheel is right and not once the rake has gone round. So a player does know at once whether a wheel is right. The stones show why it is not.

**The risk is guesswork,** which is what the arrows were put in to cure. Two things limit it:

1. **Few ways to be wrong.** No plate lets the last wheel go at more than three wrong speeds.
2. **No wrong wheel gets by.** Each one runs over a stone within one turn of the bed, about 8 seconds, wherever the rake begins.

If it is guesswork all the same, one word in a level brings the arrows and the words back and leaves the pattern a surprise.

## What was measured for this

| Question                                    | Found                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Do the stones there now show a wrong wheel? | 14 of 17 wrong speeds are caught. Three on Snowflake are not, and nothing checks for it    |
| Can stones be placed that catch them all?   | Yes: 21 wrong speeds from 8 starts each, on 15 of 56 bold round patterns and 14 of 24 long |
| How soon?                                   | On the best of those nearly always within half a turn, about 4 seconds                     |
| Are there new puzzles that fill the plate?  | About 360 in 14 seconds, none like any level so far                                        |
| How many wrong speeds do they allow?        | One to three on most                                                                       |

These came from scripts of mine and not from the game. The new check below asks the game's own code.

## The three gardens

| Level           | Bed   | Pattern                              | Puzzle                                 |
| --------------- | ----- | ------------------------------------ | -------------------------------------- |
| Stepping stones | round | three or four wide, open loops       | a chain and three wheels, the gentlest |
| Still water     | round | loops that go the other way          | a belt and three wheels                |
| The long shore  | long  | one slow wave, by stones in its bays | a chain and four wheels                |

- They are a new chapter, _Zen garden_, after _First drawings_. Each has a pattern unlike the five there are, four or five stones with moss
  round them, and nothing in the middle, since a wrong rake is not lifted over a lantern or a tree.
- The five sand levels there now are not touched, Snowflake among them: they have their pattern and their arrows.

## The parts

1. **One word for what guides a garden.** `guide: 'pressed' | 'arrows' | 'stones'` on `Garden` in `src/level.ts`, read by `readGarden`, and
   `pressed` where it is not written, so that every level there is stays as it was. `arrows` leaves out only the pattern; `stones` leaves
   out the arrows and the words as well.
2. **The picture.** `src/machines/sand.ts` leaves out what is pressed (`pressedFor`, `pressedAlong`). `src/clue.ts` shows nothing for such a
   level, the spring's arrow and those of joined wheels too.
3. **The stone that is run over.** `Swung.onto` in `src/drawing.ts` knows it already. The drawing keeps which have been run over since the
   train last changed, for the line (`src/words.ts`) and the button (`src/little.ts`), and `window.game` can read it.
4. **The levels gate** (`scripts/levels.ts`, beside `misdrawn`): for a garden with no pattern, every wrong speed that can be come to lifts
   the rake all the way over a stone within one turn, from 24 places to begin; and there are at most three such speeds. The 70% rule stays.
5. **The levels.** Plates by `make` in `scripts/maker.ts`, kept only where they fill the plate and `alike` finds none like them; patterns and
   stones by a search on the lines of the one above; where the chains go under the easel by `plans/rough/easel-place.ts`. Written by hand
   in `src/chapters/zen.ts`, and listed in `src/levels.ts`.

## Order, and what agreeing this allows

1. Parts 1 to 4, tests first, by the `builder` agent on a branch. I read it, run the checks and commit it.
2. _Stepping stones_ is finished, and I look at it at the phone's size: right, wrong, and part way. Then the other two.
3. You are sent pictures. I carry on without waiting, unless you say here that you want to see them first.
4. **When every check passes, it is merged and pushed. That puts the three new levels live in the main game.** The site and the code are
   public. That is the only thing this lets me publish.
5. You play the three. **It works if** you would call them calm and not guesswork. If they are guesswork, I set them to `arrows`, you play
   them again, and you say which is better. More gardens are planned only after that.

This does not wait for your results on the 20 gold levels, and does not touch them.

**Out of scope:** more than one right answer; _Solved_ waiting for the rake; a garden raked by hand; new sounds; new kinds of stone or
plant; Snowflake's stones; any change to the five sand levels or the trial.

## Verification

- Tests first, seen failing: the word read, refused and defaulted; no arrow and no word of speed on such a level, in any state; the line
  before a stone is run over, after it, after the train changes, and with a refusal, a hint, the gold and a lock; the gate refusing a
  garden whose stones miss a wrong speed, with Snowflake as it stands for the proof.
- In `src/invariants.ts` for the fuzzer: on such a level no arrow is lit, and no stone is marked where the plate is right.
- `npm run check`, with fuzz seeds 1-24 and the mutation gate on each file touched.
- New pictures of one garden bare, wrong and right, on a phone and wide, with the button. None of the old ones may move.
- The download will grow a little, and is written again through `/gate-moved` with by how much. Boot and frame should not move.
- All three solved by touch at 270x600, and by script on the live site after the push. Nobody will have played them on a real phone
  until you do.

## What building it settled

- **The check on the stones is stricter than the one planned.** From 24 places to begin it passed a garden that one wrong wheel in fifty
  got by in, between two of the 24. It also began every rake with the bed in one place. `missed` now asks for the longest a wrong rake
  can go round every stone, from 720 places round its crank and with the bed anywhere, and refuses a whole turn. The worst there is: 0.82
  of a turn on _Stepping stones_, 0.45 on _Still water_, 0.9 on _The long shore_. Eight times as many places say the same.
- **It refused my first two gardens for _Stepping stones_.** Three loops go round the same way every turn when a wheel is three times too
  slow, and four do not, so it has four; and its stones were moved until the slowest wheel met one from everywhere.
- **A chapter is easy where it begins, here too.** The rule is that luck solves the first of a chapter more than 15 times in 100. Of 131
  plates with a chain and three wheels that fill the plate, two did, at 20, and _Stepping stones_ is one of them. _The long shore_ is at 0.5.
- **The three as they are:** _Stepping stones_ has four loops with a stone between each two, and three wrong speeds; _Still water_ two rings
  round two stones, and two wrong speeds; _The long shore_ one wave that comes round every 46, and two.
- **Which stones have been run over** is what the line and the button go by, and it is counted only while the last wheel turns. A crank that
  stands still while the bed goes round under it goes over stones as well, and nobody has done anything wrong yet.
- **What the button shows** is every stone run over since the train last changed, in red, and not only the last.

## What play said

- **Chris played all three, 2026-12-27:** "I've played the zen levels and that made me realise I don't look at the pattern at all. I just fit
  the cogs and chains until they work." A garden with no pattern is no different to play from one that has it, so no more are planned, and
  the three stay. What it says of the rest of the game is tried in `plans/waits.md`.
