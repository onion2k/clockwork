# Clockwork: a trial of 60 made levels

State: agreed by Chris, 2026-12-27. Parts 1 to 3 are built; part 4 waits for Chris to play.

## Context

Chris wants hundreds or thousands of levels in the end, harder by steps, each different enough to stay interesting, from a
generator quick enough to make them. This trial asks whether made levels can do that, on 60 of them in three steps of 20,
before any more is built.

**It has to answer three things:**

1. Does the pretend player's rating agree with how hard a level felt to Chris?
2. Do the levels feel different from one another?
3. Does a step of 20, easy where it begins and hard where it ends, feel right?

**Chris's answers, 2026-12-27:** played on the phone and on the Mac; one tap after each level says how it felt.

**What was measured first** (one core, 2026-12-27):

- **Plates are not puzzles.** Left to itself the maker made 536 chain plates in 15 seconds, and all of them were one puzzle laid
  out differently.
- **Taking each idea once works.** An idea is what is joined to what, whether each step goes faster or slower, and what is asked
  for. Taken one at a time, 25 seconds made 36, 86 and 81 different ones with three wheels, with a chain, and with a belt and a
  rusted wheel. This is better than using both searches side by side, which is what I had said.
- **Room is what is short.** About a quarter of those could take a toy, and about one in fifteen a machine.
- **Today's levels, by pieces the pretend player takes off in a play** (after the six new plates): the middle level is 0 in
  Wheels, 17 in The chain, 5 in Rusted on, 18 in The crossing and 10 in All together. The worst is 109.

## What will be there to play

- The live site at `?trial`: 60 levels in three steps, in the list there is now. Nothing in the game links to it, and it has a
  save of its own, so Chris's progress is not touched. The same page runs on the Mac under `npm run record`.
- Levels have a step and a number, and no names.
- When one is solved, four small buttons: **Too easy, Good, Too hard, Seen it before**. The last can go with any of the others,
  and all can be passed over.
- A tally kept on the phone, by level: time at it, pieces put on and taken off, clears, undos, hints and the taps. **Send** in
  the list opens the phone's share sheet with it as text, or copies it. Nothing is sent by itself.

| Step | Made of                                      | Taken off in a play |
| ---- | -------------------------------------------- | ------------------- |
| 1    | wheels alone, three or four, one dial or two | 0 to 5              |
| 2    | the chain as well, three or four wheels      | 4 to 15             |
| 3    | belts and rusted wheels, four or five wheels | 10 to 30            |

Each step begins with two easy ones, climbs, and has its hardest near the end. Nothing is over 30.

## The parts

### 1. The maker, an idea at a time

- Bring `scripts/maker.ts`, `scripts/make.ts` and `test/maker.test.ts` over from `build/maker`. Keep `trains`, `layout`,
  `attempt`, `judge` and `playing`. In place of `pool` and `make`, walk the ideas: each is laid out up to forty times, and up to
  six plates are kept.
- Machine last: each plate is tried with every machine whose speed it has (`seated`, on the plans the 54 levels have already),
  then with a toy (`roomFor`). A plate that takes neither is dropped.
- Made until the pool has at least 1,500 ideas that pass, from a seed, on several cores.
- _Check:_ the same seed gives the same pool; no two in it are one idea; every one passes `faults`, `idle` and `amiss`.

### 2. Choosing and ordering the 60

- `scripts/steps.ts`, new, with tests on made-up plates of its own. From the pool, by seed:
  - no idea twice in the 60;
  - no machine or toy twice within ten levels, nor more than four times in all;
  - neighbours differ in at least two of: speed and way asked for, stacks, dials, chain, belt or rust, and the shape of the plate;
  - ratings climb through a step as above, and at least half of the 60 have a machine.
- If a rule cannot be met it says which and by how much, and the report says so. No rule is quietly dropped.
- `npm run make -- --trial` writes `src/trial/levels.json` with the answers beside each. An id is made from the plate itself, so a
  plate that changes is a new level to a save.

### 3. The page

- `src/levels.ts`, `src/game.ts`, `src/main.ts`: the parts, the places and the answers come from what is handed in (`Content` is
  there already), and no longer from `PARTS` alone. `?trial` loads `src/trial` as a file of its own, so the game's own download
  grows only by the wiring.
- `src/tally.ts`, new: a count for each level, told by `GameEvents` and the buttons, with a clock that stops when the page is
  hidden. One line a level and no more, so it cannot grow. It is kept under its own key.
- `src/page.ts`, `index.html`: the four taps and Send, only in the trial, each at least 44 px on a page 270 wide.
- _Check:_ the game without `?trial` is the same to the pixel in every picture there is, and an old save is untouched.

### 4. Reading what comes back

- `scripts/felt.ts`, new: takes the text Chris sends, or a recording from the Mac, and sets the rating beside the taps, the time
  and what was taken off. What is sent is kept in `sessions/`, which git leaves out.
- Built before anything came back, so that how each question is worked out was settled first:
  - **Rating.** Of two levels tapped differently, the rating is right where it has the one tapped harder above the other. Where it has the
    two level it is not right. A time alone tells nothing here, and is shown beside it.
  - **Steps.** The time of a step is its middle level's and not the mean, for a phone left face up on a table runs the clock on.
  - A level counts once it is solved, since that is when the buttons are there. One that was opened and given up is not among the
    taps, and is always listed: it is as strong a word as Too hard.
  - What was not played is not judged, and until all sixty are solved there are only the figures so far. The levels of the first step
    are rated so near each other that a pretend player who goes by the rating and wavers by a seventh of its range passes nine times
    in ten over all sixty, and about three times in ten before that. Two answers are known sooner, since playing on cannot undo them:
    a fourth Seen it before, and more than a quarter of a step Too hard.
- **The first question was easier than it looked, and is asked twice.** Each step is rated over the one before, so a player who finds each
  step harder than the last, and cares nothing for the rating within it, had 79 pairs in a hundred the right way round, and would have 91
  if every tap went by the step. Of pairs within one step the same player had 37, and one who agrees with the rating 82. So the three in
  four has to be had of the pairs within a step as well, by Chris's word on 2026-12-27, before anything had come back.
  Of 2,000 pretend players who go by the step alone, every one passed the first question as it was, and one in a hundred passes both. One
  who goes by the rating and wavers by a fifth of its range passes both six times in ten, so a near miss within a step is not proof
  that the rating is wrong, and is answered by the twenty more.

## What will count as working

Said now, so that it is not decided after seeing the answer:

| Question  | It works if                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Rating    | of all pairs of levels tapped differently, the rating has at least three in four the right way round, and of those within one step as well |
| Different | no more than 3 of the 60 are tapped Seen it before                                                                                         |
| Steps     | the later steps take longer than the earlier, and no step has more than a quarter tapped Too hard                                          |

If all three hold, the next plan is for a few hundred. Where one does not, that is put right and tried on 20 more. It is one
player and 60 taps, so it says whether to go on, and not that the rating is right for everybody.

## Order, and what agreeing this allows

1. The six new plates go live first, which is agreed already and waits on its last check.
2. Parts 1 and 2, then a sheet of pictures of all 60 for Chris to see.
3. Part 3, which can be built beside them on three plates made by hand.
4. **When every check passes, it is merged and pushed, which puts it on the live site at `?trial`.** The site and the code are
   public, so anyone who finds the address can play it. That is the only thing this lets me publish.
5. Chris plays, and sends the tally. Part 4 and the report come after.

The scripts are for the `builder` agent, by this plan; the page and the choosing are looked at here.

**Out of scope:** new machines or variations on them, the stepper, the endgame, names, a list for thousands, the checks for
thousands, and any change to the 75 levels there are. The trial cannot say how tired anyone would be of 24 machines over 1,000
levels. That is the next thing to settle if this works.

## Verification

- Tests first, seen failing. `npm run check` green, `npm run fuzz -- --seeds 1-24` clean and run over the trial as well, and the
  mutation gate over the files touched.
- The levels gate works through the 60, with one answer each, held exactly.
- All 60 are opened, solved by their answers and by hints alone in the browser at 270x600, with no rule broken; all are looked at
  empty and solved.
- New in `smoke/`: `?trial` and back leaves the main save as it was; a tap is kept over a reload; Send gives the text; the page
  opened with no network. Pictures of the four buttons at 270 and 390 wide.
- Boot, frame and download before and after, for the game with and without `?trial`.
- After it is pushed: played at `?trial` on the live site by script, and the main game checked again. Not tried on a real phone
  until Chris does.

## What came of parts 1 to 3

- **The pool:** 7,155 ideas tried from seed 1 and 1,538 passed. A machine could be seated on 35% of the ideas with one dial in step
  1, 39% in step 2 and 20% in step 3. Sliding the puzzle to one end of its plate is most of what made the room.
- **A fault met on the way:** in three of the first sixty a hole was partly under a wheel nobody can lift. The levels gate refuses that
  now, of every level there is, and the pool and the sixty were made again.
- **The rule not kept:** the second level of step 2 takes 4.6 off in a play, and the middle of step 1 is 3.9. The two that open
  steps 2 and 3 were let under their step's least, since an easy opening and that least cannot both be had.
- **The buttons** lie on the tray once a level is solved, and beside the plate on a wide screen. With room of their own they made the
  plate a fifth smaller at 270 wide.
- **The download:** the game's own grew by 743 bytes, gzipped, and the trial is another 6,393 that only its address waits for.

## What came back

Chris played all 60 on 2026-12-27, on the Mac, in 36 minutes. Every move is in a recording as well as the tally.

| Question  | Answer                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| Rating    | Does not hold: 60% of the pairs tapped differently were the right way round, and 28% of those within a step |
| Different | Holds, at its limit: 3 tapped Seen it before                                                                |
| Steps     | Does not hold: step 3 was quicker than step 2. The middle levels took 14, 43.5 and 28 seconds.              |

46 of the 57 taps were Good, 10 Too easy and 1 Too hard. What was behind it:

- **A rusted wheel is a clue,** and the rating had it as the hardest thing there is. All 14 levels that took 50 seconds or more had a chain
  or a belt and nothing rusted. None of the 12 with something rusted took over 42.
- **Trying is quicker than thinking.** A move was made about every 3 seconds on every step, and a hard level was one with more tries in
  it. Two in five of the pieces taken off had been right.
- **Repeats are the machine with its speed and its tray.** Levels 4 and 16 were tapped, and were alike in all three. The other tapped, level 40, was
  the second with the mouse.
- **Three in four within a step was too much to ask.** One play of a level is partly luck, and were the rating perfect one play of each would
  have only about 66% of those pairs the right way round. It had 28 by the taps and 45 by time, so the answer is the same.
- Time says how a level felt: where one was tapped harder than another it had taken longer 87 times in 100.

What was put right, and tried on twenty more, is `plans/twenty.md`.
