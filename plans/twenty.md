# Clockwork: twenty more levels, by a rule that came from play

State: agreed by Chris, 2026-12-27; built, and played the same day. The rule did not hold: see _What came back_.

## Context

Chris played the 60 made levels in 36 minutes. They feel different from each other and are mostly Good, but the pretend
player's rating does not say which are hard, and step 3 was easier than step 2. The first plan said that what failed is put
right and tried on 20 more, before any plan for hundreds. This is that.

**What the 60 showed:**

| Kind of level                                               | How many | Middle time | From and to |
| ----------------------------------------------------------- | -------- | ----------- | ----------- |
| Wheels alone                                                | 20       | 14 s        | 9 to 35 s   |
| Something rusted on, with or without a chain or belt        | 12       | 22 s        | 14 to 42 s  |
| A chain or belt further along, nothing rusted               | 18       | 35 s        | 15 to 112 s |
| A chain or belt from the spring's own wheel, nothing rusted | 10       | 72 s        | 13 to 166 s |

- **A rusted wheel is a clue.** It shows where part of the answer goes. The old rating had it as the hardest thing there is.
- **A chain from the spring is hard,** most likely because nothing turns, and so nothing is told, until it is on. That is a guess.
- **Levels of one kind cannot be put in order.** I tried 14 sums on the 60, each judged on levels it had not seen, and the best
  had 61% of pairs within a step the right way round. So a level is given a **kind**, and not a figure. Steps are what Chris asked
  for, and not a smooth climb.
- **The rule was found in these same 60,** so it needs levels it has not seen. That is what the 20 are for.

## What will be there to play

- `?trial` as before, with 20 new levels **in place of the 60**, under the name _Twenty more_. The 60 stay in the repo, so that their
  tally can still be read. The four buttons and Send are the same, and the main game is not touched.
- **Ten gentle** (something rusted on) and **ten hard** (a chain or belt from the spring, nothing rusted).
- Seven of the first ten are gentle and seven of the last ten are hard, with the other three mixed in. So it climbs, and it is still
  the kind that is tested and not the place in the list.
- **Five of the hard ones are roomier,** with five or six free holes where the 60 had three or four. On a small plate trying is
  quicker than thinking: Chris made a move every 3 seconds on every step. This looks at whether more room changes that. It is
  shown, and not judged.
- About 15 to 20 minutes to play, going by the times above.

## The parts

### 1. The kind of a level

- `scripts/grade.ts`, new, with tests: `gradeOf(level, answer)` gives `wheels`, `gentle`, `middling` or `hard`, by the table above. It
  reads the answer and nothing else.

### 2. Choosing the 20

- `scripts/twenty.ts`, new, with tests on made-up plates. It takes the pool there is (`gather` in `scripts/pool.ts`, 1,538 ideas) and
  `featured` and `options` from `scripts/steps.ts` (`options` is to be exported). The rules:
  - no idea that was in the 60, and none twice;
  - **every one of the 20 has a machine or toy of its own.** There are 12 of each to choose from;
  - no machine with the speed and tray of wheels it had in the 60. Levels 4 and 16 were tapped as repeats, and were alike in all three;
  - five of each kind have a machine and five a toy, and the two kinds have about as many pieces (within half a piece, on average), so
    that nothing but the kind tells them apart;
  - neighbours differ in two ways, as before.
- A rule that cannot be kept is said, with by how much. Looked at already: 143 gentle ideas, 24 hard and 10 roomy hard have a machine
  that would be new at that speed and tray.
- `npm run make -- --twenty` writes `src/trial/levels.json`, with each level's kind beside its answer, so that what was expected is
  written down before it is played. The 60 move to `scripts/trial-first.json`, which the page does not load.

### 3. Reading what comes back

- `scripts/felt.ts`: a tally is read by whichever of the two files has its levels, and the 60 read as they do now. For the 20 it answers
  the questions below, and shows beside them the old rating's share, the roomy five against the other five, and the taps.
- `plans/trial.md` gets what came back from the 60, with the table above.

## What will count as working

Said now, before anything is played. It goes by time, since 46 of the 57 taps were Good, which tells little apart. Where a level was
tapped harder than another it had taken longer 87 times in 100, so time does say how it felt.

| Question  | It works if                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| Kind      | of the 100 pairs of a gentle and a hard level, the hard one took longer in at least 70                      |
| Climb     | the last ten have a longer middle time than the first ten, and no more than 5 of the 20 are tapped Too hard |
| Different | no more than 1 of the 20 is tapped Seen it before, which is the same rate as 3 in 60                        |

**How far to trust it.** One play of a level is partly luck. If the rule is as good as it looked, Kind passes 84 times in 100 and Kind and
Climb both pass 74 in 100. If the rule is worth nothing, both pass 4 in 100. So a pass means a good deal, and a near miss does not
prove the rule wrong.

- **All three hold:** the next plan is for a few hundred, in steps made of these kinds.
- **Kind fails:** the rule is dropped, and difficulty is set by playing levels and not by a rule. That would limit how many there can be.
- **Only Different or Climb fails:** that is put right in the plan for hundreds.

## Order, and what agreeing this allows

1. Parts 1 and 2, by the `builder` agent, on a branch of its own.
2. Part 3, tried on made-up tallies whose answers are known, as before.
3. A sheet of pictures of the 20 for Chris, **without saying which are hard**, so that it does not colour the play.
4. **When every check passes it is merged and pushed, which puts the 20 on the live site at `?trial` in place of the 60.** The site and
   the code are public. That is the only thing this lets me publish.
5. Chris plays, on the Mac with `npm run record` if there is the choice, since that keeps every move, and sends the tally.

**Out of scope:**

- **Telling the player that a piece is right.** Two in five of the pieces taken off had been right, so this matters, and I think it
  comes next. It would change how hard every level is, so doing it now would spoil this test.
- The middling kind. It is only just told from the hard one by the 60 (luck would do as well one time in 20), and would go between the
  two in the game.
- New machines, two dials with a chain, names, the checks for thousands, and any change to the 75 levels there are.

## Verification

- Tests first, seen failing. `npm run check:quick`, the levels gate (one answer each, held exactly), `npm run fuzz -- --trial --seeds 1-24`
  and `leaks:check`.
- `gradeOf` is run over the 60 and has to give the four counts in the table: 20, 12, 18 and 10.
- The whole browser suite. All 20 solved by touch with hints alone at 270x600, and all looked at empty and solved. The two pictures of
  the four buttons are taken again, since the level behind them changes.
- The download baseline is written again through `/gate-moved`, with by how much; it should fall. Nothing in the game's own code changes,
  so boot and frame should not move.
- The reader gives the same words for the 60's tally as it does now, and the right answers for made-up players of the 20: one who goes
  by the kind, one at random, one the other way about.
- After it is pushed: the 20 played at `?trial` on the live site by script, and the main game checked again.

## What came of the parts

- **Levels that look alike.** The first 20 kept every rule above, and two that stood side by side were one train read from either end, with
  the spring and the dial changed about: solved, they were nearly one picture, and nothing but looking said so. `scripts/alike.ts` says how
  much of one finished train lies over another. No two of the 20 may share more than half of what is on them, nor may one of them and one of the 60; and
  neighbours may not however they are turned, nor may a machine and the same one in the 60. One of the 60 mirrored, or read
  from its other end, counts as an idea that has been had. The three levels tapped as repeats do not prove that this matters.
- **Every rule was kept,** the new ones among them, and the pool was not made again.
- **One who played the 60** finds the 20 begun at their first, with nothing solved. Their browser's tally of the 60 is dropped when the next is kept,
  so it is to be sent before.

## What came back

Chris played all 20 on 2026-12-27, in 18 minutes. There is a tally and no recording.

| Question  | Answer                                                                                                                             |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind      | Does not hold: the hard one took longer in 60 of the 100 pairs, and 70 were asked for. Luck alone gives 60 or more 21 times in 100 |
| Climb     | Does not hold: the last ten took 33.5 seconds by the middle one and the first ten 39. None was tapped Too hard                     |
| Different | Holds: one was tapped Seen it before, level 18                                                                                     |

19 were tapped Good and one Too easy. **So the rule is dropped,** as was said before it was played.

- **Level 1 is not to blame.** It was gentle, came first and took the longest of all, 136 seconds. Without it the hard one took longer in 60
  pairs of 90, which is still short.
- **A rusted wheel is not always a clue.** None of the 12 in the 60 took over 42 seconds. Of the ten here four took 55 or more.
- **Nothing else that can be read off a level does better.** Seventeen simple things were tried on both sets: how many pieces, holes, holes to
  spare, stacks and sizes there are, how fast and which way the dial goes, a chain or a belt, and the like. None says which is slow in the one
  and in the other. A chain was slower than a belt here and quicker in the 60.
- **What a slow level has is tries.** Seven took over 70 seconds, and six of those were cleared at least once; none of the other 13 was. A
  move was made every 3.5 seconds, near enough as before. Which way is tried first is partly luck, so one play of a level may never say much
  about it.
- **One thing from the 60 was hardly asked here:** wheels alone took 14 seconds by the middle one, and those with a chain or a belt 31. It may
  be all there is to make steps of. None of the 20 was wheels alone with nothing rusted, so it has not been tried on levels nobody had seen.
