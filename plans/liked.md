# Clockwork: the made levels Chris liked, in the game

State: planned and built on the night of 2026-12-27, when Chris asked for it to be got on with. Chris gave the word for it to go live on
2026-12-28, if every check passed.

## Context

Chris has played 80 levels that a script made, sixty and then twenty, and tapped _Good_ on 65 of them and never _Seen it before_. They are not in
the game. The game has 78, the trial has pages of its own, and there are now more experiments about than anyone can keep in mind. So the ones
that were liked go in, and the trial's pages can close once what is on them has been played.

## What the player will see

- **Five more chapters in the Toys part,** after _All together_: _Small jobs_, _Steady work_, _Fiddly bits_, _Long evenings_ and _Midnight oil_.
  The list stays in the two parts it has. The game goes from 78 levels to 141, and the toys from 69 to 132.
- **They bring nothing new in.** Every mechanism there is turns up in all of them, in no set order, which is what the chapters before them teach.
- **They climb in steps,** as Chris asked of the long game, by how long each one took Chris, the quickest
  first. Within a chapter the order is for variety, and not exact, since one play of a level says little.
- **A name each,** as every level in the game has.

## What was measured for this

| Question                            | Found                                                                                                          |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| How many were liked?                | 65: 46 of the sixty and 19 of the twenty                                                                       |
| Is any of them in the game already? | Two finish looking exactly like _Upper hand_ and _Set in its ways_, turned or mirrored. They stay out: 63      |
| Is any nearly another?              | Three pairs share about 86 parts in 100 of what is on them when done. They are kept well apart                 |
| Do they climb?                      | The quickest thirteen are mostly wheels alone, and of the slowest twenty-five all but one have a chain or belt |
| Do the machines go round?           | As played, two would be on nine levels. With no more than six each, 24 of the 63 change theirs                 |

**The limit on a machine goes from five levels to six.** 132 levels over 24 machines is five and a half each, so five cannot be kept. Chris
said early on that six machines over thirty levels was a lot of repetition; that was also five each. So this is the thing most
likely to be felt, and what the next machines would be for.

## The parts

1. **Choosing and dressing** (`plans/rough/liked.ts`, run once): takes the 63 from the two sets that were played, gives each its machine so that
   none is on more than six levels and none on two running, changes as few as can be, and puts them in order. A level whose
   machine is changed is the same puzzle: holes, tray, speed and answer.
2. **The chapters:** five files in `src/chapters`, in the words of `making.ts` that `written` in `scripts/maker.ts` already writes, and their
   place in `src/levels.ts`. The answers and the odds are written by the levels gate (`npm run levels -- --update`).
3. **The tests that hold the levels** (`test/levels.test.ts`): the table of names; six in place of five; and that these five chapters bring in
   nothing, so that what is asked of a chapter that does is not asked of them. What is asked of every level is asked of these.
4. **The list:** ten headings in one part, and numbers up to CXXXII. It is looked at and measured at 270 wide.

**Out of scope:** the eleven that were _Too easy_, the one _Too hard_, two _Seen it before_ and one that was not said of; the twenty with the gold and the five where the
spring waits, which have not been played; new machines; any change to the 78; closing the trial's pages.

## What building it settled

- **No level past 89 would have opened.** The brass plate with a level's number had no C, and the game stopped there. The trial
  never got that far, since each of its pages begins again from one. There is a C now, and a test of every number there is room for.
- **The plates that were there would have lost half their dressing.** How many gauges, glasses and gems a plate has grows from the first level to the
  last, so that the first are plain, and with 132 toys instead of 69 each would have been set back. It now grows over the first 69 and stops.
- **24 machines change and not 13.** The game asks more of a toy than the trial did: that no lamp of it is hidden behind the edge of its window,
  that it keeps to its well, and that it is not too much for a phone to draw. A level gets only what passes, by the name it will have.
- **A few toys are small,** where the plate is crowded: _Cold start_ and _Hard bargain_ are the least of them.
- **Two tests of the toys had become slow.** They worked out where a toy stands 24 times for each level. They now ask once, and take a tenth as
  long under the mutation gate.
- **Three tests did not test what they said,** which the new levels showed: the fuzzer had been catching those faults for them, by one seed's luck,
  and with more levels it played another way. Each has a case of its own now.
- The 63 come to 2,957 bytes of download, 47 each.

## What will count as working

Chris plays the five chapters, or as much of them as is wanted. It works if they feel like the same game, and the last of the five harder than the
first. **If the machines are felt to repeat,** the next thing made is machines and not levels.

## Verification

- `npm run check`, with fuzz seeds 1-24. The levels gate holds each to its one answer and to room for what it drives.
- Each of the 63 looked at, at the phone's size, bare and solved.
- The list pictured on the narrowest phone, with the last chapter open. No picture of a level may move; those of the list will.
- The download grows, and is written again with by how much. Boot and frame should not move.
- All 63 solved by a finger, by script, doing what the hints show.
