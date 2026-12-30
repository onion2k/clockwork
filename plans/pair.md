# Clockwork: two at once

State: agreed by Chris on 2026-12-30, and being built.

## Context

Chris asked today for "some additional game mechanics to introduce into the puzzles to give more variety and complexity".

**151 of the 156 levels ask the same question:** build one line of parts from the red wheel to one blue wheel. A new part in that line adds little. A new
question adds more.

**So the next thing is two wheels to bring right on one plate,** a blue one and a yellow one, each working its own part of one machine. The train has to
branch. It needs no new rule: five levels do it already, and four of those only turn a toy.

It should also help with "There's quite a lot of guesswork". With one wheel, nothing moves until the last piece goes on. With two, one can be right while the
other is not, so you can see you are half way and which half to keep.

**What Chris finds while playing comes first,** before any of this.

## What I found

| Question                               | One wheel to bring right | Two                                   |
| -------------------------------------- | ------------------------ | ------------------------------------- |
| Properly different plates, same search | 59                       | 168, from only the first 700 it found |
| Has moments where half of it is right  | None                     | Every one                             |
| Marked "good" when you played the 60   | 5 of 11                  | 7 of 9                                |

- "Properly different" means one answer, and no more than half the same as another or as any level in the game. Both searches were for four wheels, for the same time.
- The marks are from the first twenty of the sixty, where both sorts were side by side. It is a small count.
- **The two goats taking turns** are this and one step more: two wheels to bring right, each with a partial cog. A quick count gave about 11 different
  plates, and that was too low: the longer search made for them the same day found 37. They have a plan of their own.

## What you will see

**A chapter of six levels, _Two at once_,** after _All together_, from few pieces to many. It has three new machines, each with a red part the spring
works, a blue part and a yellow part. Each stands on a board beside the plate, as the picture show does, so the puzzle has the whole plate.

| Machine    | Red, the spring                              | Blue                                      | Yellow                               | When one is wrong                                    |
| ---------- | -------------------------------------------- | ----------------------------------------- | ------------------------------------ | ---------------------------------------------------- |
| The band   | A bear conducts                              | A hare plays                              | A mouse plays                        | That one is out of time, and the bear winces at them |
| The cook   | A belt takes pans by, with a pancake in each | Tosses the pancake                        | Pours the honey                      | A pancake on the cook's head, or honey on the belt   |
| The swings | A cat swings to and fro                      | A bear swings to take its hand at one end | A rabbit takes its hand at the other | A star that is broken, and nobody there              |

- **Each machine puts on two different shows,** as the films and plays do: other players in the band, burgers and mustard in the pans, three on swings in an orchard. So no level
  repeats another.
- **You can tell which wheel is wrong by watching,** since each has its own part. The line says it too: _Blue wheel: too slow_.
- **The band is heard once when it comes right,** and there is no steady noise.

## The order of work

1. **Whatever your play turns up.**
2. **The band, with its two levels.** I send you a short film of it with both right, only blue right, only yellow right and neither. If it does not read, it is
   put right before the others are begun.
3. **The cook and the swings,** and their four levels.
4. **The checks,** all of them, and the six played by touch at your phone's width.
5. **I ask before anything goes live.**

**It has worked** if, having played the six, you want more of them. Then there are plates enough for a much longer part of the game, and the goats can follow.
If not, the levels come out and I ask you what to do with the machines.

## The risks

- **Too much to look at.** Three parts moving in a picture that is 140 to 250 pixels wide on your phone. The film of the band is there to find that out early.
- **The swings are the hardest to make read.** If it does not, I bring you another machine in its place and do not force it.
- **Half right looks like nearly done.** The line and the machine both have to say which half is wrong, or it is confusing and not helpful.

**Out of scope:** the dog and the goats, which have a plan of their own; more days (the first four weeks end on 24 January, and I make more when you
ask); any change to the 156 levels; a rule for how hard a level is; and three wheels to bring right.

## How it is built

- **The plan of a machine** is in `src/level.ts`: `TRIOS` (`band`, `fry`, `swings`) and `TrioPlan`, on an easel always, with a chain and beats for the spring's
  part and for each last wheel's. `halves` gives its three runs as it does for two cranks, and `readRig` takes two dials for it and refuses, by name, either whose
  speed is not the one that brings it in step (`rigWants`, asked of each).
- **What it is doing** is `src/trio.ts`, on the pattern of `Stage` (`src/stage.ts`). The difference is that each of the two is brought into step with the spring by itself, so
  that one is seen right while the other is not. `Told` (`src/rig.ts`) gains whether each dial is right, from `Motion.reading`. What each three do is a file in `src/acts`.
- **The picture** is a file for each in `src/machines`, by the five points in `plans/carved.md`, put together from `boards.ts`, `shafts.ts`, `folk.ts` and `carve.ts`. The yellow is
  `HALF[2]`, which the two-crank drawing has already. `seat.ts`, `rigs.ts` and the button (`latest.ts`) learn the new sort.
- **What needs nothing:** the rules, the solver, hints, arrows, gold, undo and the save, which all take two dials now. The words are there too (`STONES` in `src/words.ts`).
- **The levels** are `src/chapters/pair.ts`, found by `scripts/maker.ts` with `goals: 2` and `room: 0`, and kept apart by `alike` (`scripts/alike.ts`) from each other, from every level and from every day.
- **The levels gate** (`scripts/levels.ts`) asks one thing more of such a level: each of the two can be got right with the other wrong. `test/levels.test.ts` counts a machine with its show, so that
  the rule that nothing comes round again within six levels still holds.
- **Who builds:** the reader, the gate and the tests go to the `builder` agent. The machines, and choosing and naming the levels, are done by whoever reads and commits it, on `build/pair`.

## Edge cases

- Both wrong, each way of one right, and both; right and then not, where only the one that changed goes out of step.
- One standing while the other turns; one going backwards; a lock, which stops all three; a wheel lifted while something is in the air.
- Opened solved: in step at once, and not heard for it. Muted. Less motion asked for, where nothing flies.
- The arrows and the gold with one of the two right; a hint, which must not undo what is gold. One that is right by a way no answer has is not gold, and a hint does take it off: the gate holds that to half the ways at most.
- The button before anything has been made and after something is spoilt; nothing past the edge of the board from the four furthest turns of the eye.
- The line at 270 across with something wrong of both wheels.

## Verification

- **Tests seen to fail first,** each checked by breaking its line: `test/trio.test.ts` (from many starts, each half falls into step by itself, and a wrong one is always seen to be),
  `level`, `rig`, `seat`, `words`, `levels` and `beside` (no more than 40,000 triangles, nothing over the edge). The fuzzer and `src/invariants.ts` hold that none of the three is ever nowhere or
  spoilt while it is right.
- **A stage in `smoke/progress.spec.ts`** that solves one of the six, and pictures of each machine right and with one wrong, at both widths, all looked at.
- **`npm run check` green,** `npm run fuzz -- --seeds 1-24` clean, and the boot, frame and download figures before and after. There are 36,939 bytes left of the download, and the last seven
  machines, with their levels, came to 7 to 13 kB for each three or four.
- **All six solved by touch** at 270 and 390 across, here first, and on the live page once Chris has said yes.

## What was built

- **Two of the machines are not as they were first planned.** The breakfast had one wheel pour the batter and the other toss it, so that with the first wrong there was
  nothing to toss; and on the trapeze a catch that was made had no need of its net. In both, one wheel hid whether the other was right, which is what the chapter is for. Now
  the pancakes are in their pans from the start, for one wheel to toss and the other to pour over, and on the swings each has an end of its own to be at. Each is seen to be right or
  wrong whatever the other does, and `test/acts.test.ts` holds it.
- **On most of the first plates a wheel was only ever right or still,** so that nothing would have been seen to go wrong. The gate asks for more than was planned (`lopsided`): that
  either wheel can be right while the other is turning, and wrong. Of the plates that do that there were 45, and `plans/rough/pair-search.ts` is how they were found.
- **On two of the six first chosen, one wheel right was mostly a false start:** the answer had no use for the way that it was right by, and it would have had to come off again. That
  is the opposite of being shown which half to keep, so those two have other plates, and the gate refuses a level where it is so of more than half of the ways.
- **A wheel that was wrong could play in time.** One that beats a dozen times to one of the spring's cannot be kept off all of its beats, so what is in time is asked of the wheel as
  well as of the beat.
