# Clockwork: working on it

A puzzle game: fit wheels to a plate so that a spring turns each dial at the
right speed, the right way round. TypeScript, Vite, and WebGPU through
[artshape-render](https://github.com/onion2k/artshape-render), with the sound
from [artshape-sound](https://github.com/onion2k/artshape-sound). The README
says what the game is; this file says how it is made. The house rules in
`~/.claude/CLAUDE.md` apply too. `plans/clockwork.md` is what is being built,
part by part, and `plans/chains.md`, `plans/dials.md`, `plans/flourishes.md` and `plans/mechanisms.md` what
came after. `plans/machines.md`, `plans/more.md`, `plans/under.md`, `plans/carved.md`, `plans/chalk.md`, `plans/drawings.md`, `plans/toys.md`, `plans/trial.md`, `plans/twenty.md`, `plans/gold.md`, `plans/zen.md`, `plans/waits.md`, `plans/liked.md`, `plans/stepper.md`, `plans/stamp.md`, `plans/full.md`, `plans/fewer.md`, `plans/makedo.md`, `plans/days.md`, `plans/pair.md`, `plans/shifting.md` and `plans/chapters.md` are what is being built now. `plans/differentials.md` is what was built, played and taken out.

## The factory

This repo is a line that turns ideas into a browser game that loads fast,
draws fast and has no bugs, one feature at a time, and it holds those three
properties as numbers from the first commit. Every change goes down the same
line: a spec agreed, tests written and seen failing, the change built, every
gate run, the result looked at, the report made with evidence, then a
commit. The line does not skip a station, and it stops when a gate is red:
a red gate is fixed before anything else lands, never skipped with
`--no-verify` and never made green by moving its baseline.

The three properties are bug free (`src/invariants.ts` and the fuzzer; every
bug found becomes a test, and a rule where it is one), loads fast and draws fast (`perf`, `bench`, and a rung to
step down to when a feature cannot fit the budget). Nothing in the game is left
to chance: the same things done give the same game, and the scripts that play
it at random do so from a seed, so every failure can be played again.

## Gates

What each holds, and where its figure and its tolerance are kept. A figure
is not copied here; read it from its file.

| Gate          | Holds                                                        | Figure kept in                                     | Tolerance, in                      |
| ------------- | ------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------- |
| `perf`        | boot, the least of 24 frames, the gzipped download           | `smoke/perf-baseline.json`                         | `smoke/judging.ts`                 |
| `perf`        | the same, against the budget                                 | `BUDGET` in `smoke/perf.spec.ts`                   | none: a budget is a limit          |
| `bench`       | a frame and a hint, against the reference arithmetic         | `scripts/bench-baseline.json`                      | `TOLERANCE`, `scripts/benching.ts` |
| `levels`      | every level solvable and fair, its answers, the odds of luck | `src/answers.json`, `scripts/levels-baseline.json` | none, held exactly                 |
| `leaks`       | wheels, undo list, save bytes, heap, an hour of play         | ceilings in `scripts/leaks.ts`                     | the ceilings                       |
| `look`        | the scenes, to the pixel                                     | `smoke/screens/`                                   | `TOLERANCE`, `smoke/look.spec.ts`  |
| `fuzz`        | `src/invariants.ts`, over seeds 1-12 by default              | none                                               | none                               |
| `determinism` | the autopilot from a seed twice, hashed, seeds 1-6           | none                                               | none                               |

A budget is what the game may cost at all; a baseline is what it cost at
the last commit, held both ways, so a step toward a budget is noticed as
much as a step over it. The perf tolerances are the measured wobble of a
headless boot and a GPU frame, and say so in `smoke/judging.ts`. The
download does not wobble, so it is held to the byte: a change that adds to
it writes the perf baseline again and says by how much, and one that
should not have is looked into.

**The mutation gate is not one of them.** It broke the code on purpose to see whether a test noticed, took hours, and in
over a hundred commits found gaps in the tests and no bug in the game, so Chris had it taken out on 2026-12-28. `npm run
mutate` is still there. Nothing asks for it, `mutation-baseline.json` is what it said that day and is held by nothing,
and it is not run without the user's word. What it was for is done by hand: see _Definition of done_.

`test/loads.test.ts` runs first, and loads every module and reads every level being tried inside a test, so that one
which does not load is said by name, and not by every file that has it at its top.

## Commands

    npm run dev            the game at http://localhost:5210
    npm run record         the same, with each session written to sessions/ as it is played
    npm run check:quick    formatting, types, lint, unit tests (the pre-commit hook; ~40 s)
    npm run check          all of it: check:quick, fuzz, determinism, leaks, levels, bench, smoke with perf and look (eight minutes, six and a half of them the browser)
    npm test               unit tests (Vitest, test/)
    npm run fuzz           the game played at random; -- --seed N plays one failure again, -- --days plays the days, with midnight coming now and then, -- --stop and -- --back the game's own that have a wheel that ticks or a spring's that changes over, which a seed seldom comes to, and -- --turns those with two that take turns
    npm run make           plates that a script makes, best first; -- --level <id> for a level there is, and -- --third writes scripts/trial-gold.json (-- --trial and --twenty those played before it)
    npm run felt           what the tallies of what was tried say: -- sessions/phone.txt, or a recording, or both in the order they were played; --levels for every level
    npm run determinism | leaks | levels | bench | perf | look | smoke
                           each gate on its own, as in Gates; check runs leaks:check

A unit test is allowed thirty seconds, and `vitest.config.ts` says why.

`smoke` runs every test but `perf` three at a time, and then `perf` alone.

`--update` on `levels` or `bench`, `npm run perf:update` and
`look:update` write a baseline again. Only through `/gate-moved`, only
for a change meant to move it, and the commit says why. Look at every picture.
The bench writes its baseline from two readings, and only where they agree:
a baseline written while the machine is at other work fails every run after
it.

## How the code is laid out

- `src/game.ts` is the game without the picture: the level open, its plate,
  place, lift, move, undo, restart, hints and time. It tells what happened
  through `GameEvents`, and knows nothing of the renderer or the page.
- `src/drag.ts` is the hands: what a pointer does to the game, and what the
  picture shows of it. It knows nothing of the page.
  A wheel drawn over a hole goes in that hole when it is let go, and a chain
  round the two wheels it is drawn round: what is seen is what is done,
  wherever the pointer is and however it slips. The fuzzer holds it.
  A wheel goes to the tier where it meets the most (`landing`), and while it is
  over a hole the tier is said (`going`) and those it meets are lit (`links`).
  One let go that a tap would take to the other tier is `offered` it. None of it
  is said before the first level whose answers use the upper tier (`tiered`).
- `src/main.ts` wires it. It hands pointers to the hands, presses and keys to
  the game, the scene a picture and the page its words each frame, and turns
  events into sound. There is no game logic here.
- `src/page.ts` is the buttons, the name, the line of words and the list of
  levels, over the markup and style in `index.html`. It is given what to show
  and tells what was pressed, holds no rule of the game, and writes only what
  has changed. `src/words.ts` is what the line says, in its order, and the
  Roman figures; every line it can give is made at load. What a new player
  needs told is a level's own (`tells`), said while its plate is bare.
- `src/level.ts` is what a level is, and the reader that refuses a bad one by
  name. `src/train.ts` is the rules of a gear train: what fits, what turns and
  how fast, and whether that solves the level. Every rule about wheels and
  chains is in those two, and the solver and the game ask them. Speeds are
  exact fractions, never floats. What is on a plate is a `Piece`, a wheel
  (`Part`) or a `Chain` round the wheels in two holes of one tier; `wheelsOf`
  and `chainsOf` tell them apart. What is spent, par, the cap and a record are
  of wheels alone. A wheel that is taken off takes its chain (`without`).
  The spring and every dial have a wheel of their own, which is the level's: it
  is not in `placed`, is never lifted, and nothing goes on its hole. `fixed`
  gives those, and `allWheels` those and the player's, which is what anything
  that asks what is on the plate reads. What is in one hole is on one axle and turns as
  one, always, and every stack is read by that: a dial whose two wheels turned apart
  was built, could not be made clear, and was taken out. A record can be 0, on a level its chain
  solves alone.
  A wheel that is rusted on (`Level.rusted`) is the level's too, and no dial's: it is in `fixed`, it is never lifted
  and never counted. The player's may go over one on its shaft, and never under it. A level's one loop is a chain, or a
  belt that crosses itself (`Level.crossed`), and never both, so that there is one thing to call it in the tray, the hand
  and the save. A belt is a `Chain` to everything: only what may lie between its wheels, and which way it turns them, differ.
  A stepper (`Part.ticks`, `Level.steps`) is the wheel that ticks: a 2 with half its teeth gone, that goes only on top of another
  wheel and turns with it, as everything on one axle does. What is in its teeth is turned for a quarter of its turn and stands
  for the next, so that wheel and all beyond it go by jumps: a speed has a `beat`, so many jumps to a turn of the spring, and a dial may
  want one (`Dial.beat`), and is right when both are. It has one wheel in its teeth and no chain round it, nothing turns it by them, and a
  level has one at most, but for those with two that take turns. It is counted by itself, as a chain is: `whole` gives the wheels without it.
- Two wheels that tick may be on one plate (`Level.steps` is 2, `plans/shifting.md`), only on the levels of _Taking turns_ and only for two dials that want one beat.
  Each has a wheel of its own in its teeth, and `Turning.by` is which of the two a wheel goes by. A wheel in the teeth of both is refused, and one whose axle the other turns is a lock.
  Which half of the beat one goes in is `Part.faces`, counted from the spring's own angle, so that it is the same whenever the wheel was put on, and is by its hole's number until it is
  turned (`facesOf`). A tap turns it a quarter round (`Game.face`), which is one thing to undo. Right is two questions: `allRight` is every dial right, which the solver and the gold ask, and `solved` is that and the two
  taking turns; right and at once is `Game.atOnce`, which the line says and a hint's last step (`turn`) puts right. To tell by looking: each has its teeth in its neighbour, or has not. In the
  picture it goes up off its axle, round and down (`facing.ts`), and to the game it is there at once.
- `src/levels.ts` is the levels by the three parts the list shows (`PARTS`), the toys, the drawings and those that stop and start, each numbered
  from one by itself (`placeOf`). There were seventy-two of each (`plans/full.md`), and the machines were too often the same: there are
  sixty, fifty-eight and forty-four now (`plans/fewer.md`, six more by `plans/pair.md`, and fourteen for fourteen by `plans/chapters.md`), where a toy or a machine of the first part is on two levels, six apart at the least, and one that has to stop is on three.
  They are in chapters, each a file of data in `src/chapters`, written in the
  words of `making.ts`. A chapter brings in one thing, is easy where it begins and is not where it ends, which
  `test/levels.test.ts` holds. The part that stops and starts is the wheel that ticks, from few pieces to
  many. It is in three shifts, _early_, _day_ and _late_, and each has every one of the twelve machines once: a picture show, a theatre, a hen, a milk round,
  a sewing room, a bread knife, a stamp, a big wheel, a station, a lift, a duck crossing and a heron. Five of the stamp's levels were played by Chris, who had them put in, and two of those are there still. All of the drawings but the first and the gardens bring in nothing: they are the made levels that
  Chris liked, in steps by how long each took (`plans/liked.md`), and are asked the rest and not that. In _Two at once_, after the toys that teach, there are two wheels to bring right on each
  plate, a blue one and a yellow, and a machine with a part for each (`plans/pair.md`). In _There and back_ the spring's wheel changes over, and somebody runs out and home by it: a dog, a mole and a bear, on two levels each and three apart (`plans/chapters.md`). In _Taking turns_, after the shifts, there are two wheels that tick, and two rows of goats, waiters, robins or penguins that take turns by them, on two levels each and four apart. The last two chapters of the toys are about the tray (`plans/makedo.md`).
  In _As you like_ any wheels may be had, and in _Make do_ the one that would be reached for is missing (`Tray.lost`): the tray has an empty place for it, which is its
  outline and a cup that is never filled, and nothing but the tray, the hands and the line knows of it, for it is not in `sizes`. Most of the drawings were toys: each kept its
  id, its tray and its speed, so that what was solved is solved, and some have a roomier plate for the same puzzle. No two levels draw the same
  thing, and there are never more than three of a sort running. `src/solve.ts` finds every answer
  to a level, and `src/hint.ts` the way from any plate to one. The levels
  gate works them through, and refuses one that has no answer, that is solved or
  has a dial turning with nothing on it, that has a hole nothing can go in or one partly under a wheel nobody can lift, or
  whose own wheels do not fit, or that sets nothing working or has too little room for it;
  with `--update` it writes `src/answers.json`. Of a level that waits it asks more (`unfair`): every way there is of reaching the
  blue wheel (`scripts/ways.ts`) turns it at the wanted speed one way or the other, one is right and is the one answer, there are
  five or more, and a quarter at most are right. Of a tray that has lost a wheel (`hollow`): there is one answer, and with the wheel back there is one that uses it and
  takes two wheels fewer or better, so a plate that is slid for its toy may not put that way off the edge. Of a budget (`narrow`): ten ways or more, two at most with the
  fewest wheels, and par one over that, since the line says of any other way that fewer would do it.
  The unit tests have plates of their own in `test/plates.ts`, so that a level
  can be changed without them.
- A level may wait (`Level.waits`, `plans/waits.md`), and only one with a single dial: the spring is held until `Game.run`, which is
  _Let go_. Held, nothing on the plate or round it turns (`Motion.held`), and nothing is solved, locked or gold. Let go, a plate that
  is right goes on for ever, and any other stops by itself after `RUNS_FOR`; anything done to the plate or taken hold of stops it at
  once (`halt`). The save knows none of it, so that a level always opens waiting and a right plate is given away by nothing. Only the
  spring's wheel and the blue one have arrows, both bright until it is solved, and the line says which way the blue one went and never
  what to do about it.
- The spring's wheel may change over (`Dial.back`, `plans/shifting.md`), on the levels of _There and back_ and no other: it is on the lower tier as a level
  opens, and goes to the upper and back while it is played, so that the same plate has to do two things. A level that has it is two, itself and itself turned
  over (`Level.over`), and whatever asks how a plate goes asks one of them: `Game.half` is the one that is on. `solved` asks both. Its place is kept clear
  on both tiers, and no chain goes round it. `shuttle.ts` is where the dog is that it is changed over by, which is the game's and not the picture's: the last wheel
  runs him out and home, and he pushes it over as he comes to an end. One who is only pressed against an end changes nothing until the plate is right. A tap
  changes it over too, so that the way home can be looked at before there is a way out. While it is between the tiers it alone turns, as far as its teeth need to come down
  into the gaps of the next (`Motion.turnOver`), and all else stands. The save knows none of it. No more than thirteen plates that are properly different were found for it, so it is a chapter at the most.
- `src/motion.ts` is how far round everything is: the wheels in their teeth,
  the dials' hands and frames, the shudder. `phase.ts` says where teeth stand,
  and `chain.ts` how a chain lies round two wheels, where each link is, and
  where its teeth put the second of them. `arrival.ts` is when the light that
  runs through a train that has come right is on each wheel and dial of it.
  What a stepper turns goes by `jumped`, which is an angle that goes steadily made to go in jumps, and `gripped` is how far round
  a stepper is as the wheel in its teeth has it. The teeth have to meet again after every wait, for good: a stretch has hold for eight
  teeth, and only five are there, or the last of them would be in the next wheel as that one stopped. One that nothing turns is
  pushed round to its gap by a wheel that is turning in its teeth, and stands. A toy goes by jumps because its dial's hand does.
- `src/clue.ts` is what says how a wheel should go before there is anything to turn it: an arrow round each wheel that has
  to come right, going as `DialMotion.frame` does, and a red one round the spring's to tell it by, with a tail as long as
  the wheel is fast. They are bright as a level opens, then a quarter as bright, which is as the user asked, and out once
  the wheel is right. Bright, they are over everything; faint, they lie on the plate with the wheels over them, which is
  all the renderer needs to make them look seen through. `words.ts` says the same of the only wheel, in words and never
  in figures, for as long as it stands still: a new speed asked for on a level needs its words in `PACES`, and a new beat in `JUMPS`.
  A wheel joined to one of those, and that nothing turns, has an arrow as well: how it would have to go for the other to come
  right (`wanted` in `train.ts`, which is `speeds` begun at the other end). So a train is built from either end, and what is
  left to find is the gap. It is there because on nearly every level nothing that has to come right moves until the last wheel
  goes on. Once the spring turns them they are asked nothing; two dials that ask two things of what joins them, or a ring that
  would lock by itself, ask nothing either, and the line says so.
- `src/gold.ts` is what of a plate is right (`learnt`), and it is told to a player who asks and to nobody else. It is what Hint
  says first (`Game.ask`): where anything is on the plate that nothing has been said of (`untold`), what is right turns gold, and
  the next press, or the first where there is nothing to tell, shows the next step (`Game.hint`). It came by itself at every
  dead end until 2026-12-30, and Chris had it put behind the button: it came too often, and spoiled a puzzle for one who was
  working it out. What is put on where a hint showed it is known to be right with no asking, so that one who plays by them
  has a step for each press. The game keeps what is `known`, and what was said to be `wrong`,
  for as long as the level is open and not in the save, and what of the first is on the plate is `gold`: it is always part of one
  answer, so that nothing is gold and then not, and a hint goes to an answer that has it, so that none is ever to come off.
  A level that waits has none, for that would give a right plate away. `gilding.ts` is how bright each is: bright as it is asked, and
  then steady. The line is outside the teeth and heavy, for one on the metal could not be told from brass on a phone.
- The plate is drawn by `src/picture.ts`, handed a `Picture` of the game each
  frame. `cogs.ts` has the shapes, `finishes.ts` what they are made of,
  `lighting.ts` the lamps, and `teeth.ts` the outline of a wheel and where its
  parts begin, which its shape and the lathe's marks on it both go by. `view.ts` is
  the eye, how high things stand, and what a point of the screen is on the
  plate; `tray.ts` is where things lie in the tray. The finger is read by those two and the picture drawn
  by them, so the two cannot disagree. Where the buttons stand over and under
  the plate (a screen narrower than 4:5), the eye is told how much of the
  screen to keep clear, and stands back only where it must.
- The machine round the puzzle is a picture and no part of the game: nothing in it
  is pressed, and nothing asks it anything. `dress.ts` says what a level's plate is
  dressed with and where, by the level's name, where it has no rig, and never where a wheel could be put,
  right or wrong, so that it is worked out from what fits and not from the answers. The first plates are plain and they grow richer, over the first 69
  and no more, so that levels put in after those take nothing from the ones before.
  `works.ts` is what the machine is doing: it wakes as the dials come right, stops
  with a lock, and the needle is in the red for a lock and nothing else. `steam.ts` is
  the steam and the dust, placed by the clock and not by the renderer, so that a
  moment is always the same picture. `dressing.ts` draws the machine out of the
  shapes in `ornaments.ts`, as `picture.ts` does the plate, with the pools in
  `pool.ts`. What is played with stays the brightest and the cleanest thing there is,
  and what is not lies lower than the lowest wheel. No gem is red and no gauge is blue.
  A clear coat on a thing this small is never as fine as the ruby's: the lamp in it is
  one pixel, and the bloom smears that. `plans/rough/sparks.mjs` looks for them.
- A level has a rig (`Level.rig`) or a toy (`Level.toy`), and never both. What draws is in the drawings and nowhere else, and
  always on an easel; a toy or a machine is in the other. The toys go as the rigs come: `plans/machines.md`.
- A toy is what a level's dials set working: a bell, a train, an
  owl. It goes just as they go, slow or backwards or not at all, and its lamps are lit and it is heard
  only when every one is right. `toy.ts` is what it is doing. Each is a file of its own in `src/toybox`, carved in the round as
  the machines are and held to the same five points, and `box.ts` there is what they are put in with, and what they share: the
  shafts seen in the well, how a thing is lit more or less than it is painted, and a sky. `toys.ts` is the round
  window, the well under it and the shafts over the plate: a toy is made by the measure of its window, which is ten from the middle
  to the edge and as deep (`well.ts`), and `test/toybox.test.ts` holds each to its own well. `stand.ts` says where it is let in
  and how the shafts run to it, and `room.ts` how much
  of a plate is bare whatever is put on it, which `dress.ts` goes by too: the toy has its room first.
  What has a front faces the way its dial should turn. Two dials drive two things in it, never one
  between them. A level is slid or turned on its plate for the room, which is the same puzzle only
  where the same wheels still fit: the edge of the plate refuses some. `plans/rough/toy-room.ts` tries every way of it,
  and `plans/rough/larger-search.ts` looks for another plate of the same tray and speeds, where none of them does.
- A rig is what is solved, where a level has one, and there is no dial to be seen: the spring runs half of it from the
  start, and the player's last wheel, with a blue stone on it, has to run the other half in step. To the rules that wheel
  is a dial's, as any is, so `train.ts`, the solver, the hints and the save know nothing of rigs. `level.ts` has what a
  rig is (`RigPlan`): how large, and the run of chains and teeth to each half, with the level's `want` refused unless it
  is the speed that brings the two together (`rigWants`). `rig.ts` is what it is doing: a belt of cakes under hands with
  cherries, two trains whose rings cross, or a stage (`stage.ts`) with a player to each half: two smiths, a cuckoo and its
  doors, a frog and its rope, two seals and a ball, two bears and a saw, a sea serpent, a rowing boat, a mouse on a cheese, a sorter
  of sweets, a horse in two halves. A stage's two are worked by rods that come up through its floor,
  lifted (`lift`) so many beats to a turn of what is under it; or, for the five in `TURNED`, by shafts that turn, once to a beat and
  no other way, so that whatever is on one goes as it does. What each two do is a file of its own in
  `src/acts`, which knows nothing of the others, and `stage.ts` is when: it gives them their beats, brings them into step, and
  where they are wrong brings them to the worst of it. The second is out of step at every speed and either
  way round but the one. The trains never touch, whatever the wheels do and whenever: one that is in
  a crossing goes on out of it. Once the plate is right the blue one catches up, and is never stopped after.
  Everything on the plate is the player's, and everything of the machine's is under it (`well.ts`), so that nobody has to
  ask which is which. The thing itself is seen through one window cut close round it (`window.ts`). What drives it is not
  to be looked at: a chain to each half, from the spring's axle and the last wheel's, of which a link or two is seen in one
  short slot, never round, or it would be taken for a hole. Nothing else is let into the plate of a level that has a rig.
  `seat.ts` says where all of it stands, and `amiss` what is wrong with that, which the levels gate refuses: some of each
  chain is seen whatever wheels are on. `rigs.ts` draws the window, the well under it and the slots, and lets down what is
  in the well, which is written as if it stood on the plate. A link that its own slot does not show is not drawn.
  A well has two lamps of its own under the lip of its window (`lighting.ts`), which light nothing on the plate.
- Whoever runs out and home (`fetch.ts`) is the rig of a level whose spring's wheel changes over, and of no other: a dog for a stick, a mole for a carrot, or a bear for honey, by one word in its plan (`FetchPlan.who`, one of `RUNNERS`). What is said of the dog is so of all three, for
  they differ in the picture alone and in what is heard: `machines/errand.ts` has the band, the gate and its rod, and `machines/fetch.ts`, `mole.ts` and `bear.ts` each of them with what they are out for, which goes by the four states of the dog's stick. One who is pressed against an end is `stuck`, and earth
  comes down on the mole for it and the bees are round the bear; one whom nothing takes along sits down. The spring runs no half of it: there is one chain,
  from the last wheel, which takes along the band he runs on, and a rod from the gate that he pushes to the spring's wheel, seen in a slot as a chain is (`rodOf` in `seat.ts`).
  It is told where he is, and how high that wheel stands, and is asked nothing. The band has no end, so it goes on under him where he can go no further. Its window is as wide as the
  plate and always at its foot, so a plate with one has no scrolls there (`isPlain` in `room.ts`), and its holes are all over that.
- Those who take turns (`TURNERS` in `level.ts`) are the rig of a level with two wheels that tick, and of no other: two rows of them, where there is room for one. They are goats at a bridge, waiters at a swing door, robins at a nest and penguins at a hole in the ice. `bridge.ts` is when each goes and who has met whom, the same for all four, and what is said here of the goats is so of the rest, for
  they differ in the picture alone and in what is heard: `machines/taken.ts` has the bars, their wheels and the rods that come up from them, and `machines/bridge.ts`, `door.ts`, `nest.ts` and `icehole.ts` each a pair with what they meet at and who is watching. The spring runs no half of
  it, as with a slate that has two cranks: each last wheel has a chain, to a wheel in the teeth of the bar that its own row stands on, blue or yellow as its stone is. A jump is one goat over (`HERD.turn`), which the
  reader asks of the teeth on each chain, and where a wheel waits its row stands on the banks. Two that meet are both in the water, and are gone from their rows. A row that is wrong is brought to where that is
  seen, and one that is right to where it waits, with nobody to fall in for it. There is never more than one on it once the two are in step (`amiss`, asked by the invariants). It stands on an easel, and both rows go either way
  (`barsOf` has which bar is where). The levels gate asks that a train of whole wheels can turn each of the two the way it should go (`unshown`), so that one that never waits can be tried on either, and seen not to do; and, on all but the first, that one can have both going at once (`unmet`), so that they are seen to meet.
- What has to stop (`HALTS` in `level.ts`) is the only other sort of rig that a wheel which ticks may turn, and one of the two it has to have, and `src/halts.ts` is what it is
  doing, whichever it is. A stamp was the first: a sifter of sugar that the spring lets down on a belt of biscuits, which the last wheel takes along, and which has to stand while the sifter is down. It is there because on the first levels
  with that wheel a whole one would have done as well. So a whole one fits there, turns the belt, and smears every star, and the levels gate refuses
  a level where no train of whole ones reaches the belt (`needless`). It is boxed as a stage is (`isBoxed`: a window, a seat, a chain to each half,
  a mirror's picture where it goes the other way) and is not one, for a stage's two halves both go steadily. A stroke is a jump: the dial's `beat` has to be
  the strokes to a turn, with a biscuit to each (`ROUND`). `Rig.watch` tells it how far the last wheel has really turned, and how far through a beat it is
  (`Motion.beat`, where 0 is the middle of a wait), since a speed says nothing of jumps. A smear is as long as the belt went while the sifter was down,
  and is never painted on; a train that is wrong is brought round to where that is seen, and one that is right to the middle of a wait, with the
  sifter held up meanwhile, so that nothing is spoilt after it comes right. What was spoilt before rides off, and is not mended. The line says
  how fast and which way, and nothing of stopping until something has gone by.
- The others that have to stop stand on a board beside the plate, as an easel does, for a window in it left too few puzzles that were not the same
  one: a picture show, whose light is let on a film; a theatre, whose curtain goes up on a scene; a hen over a box of eggs; a tap over bottles; a needle over cloth; a knife over a loaf; a big wheel,
  a train and a lift, which have to stop for anybody to get on; ducks over a road, which have to stop for each cart; and fish, for a heron to have one. `WAYS` in `halts.ts` is where they differ: when
  the stroke is down, how far a thing may have gone and still be under it, how wide the box is. Their rows have no end, so that there is something to
  spoil whichever way they go. Each is drawn by a file of its own in `src/machines`, with what they share in `shafts.ts`: the shafts under the bench, the
  cam and what rides on it, and a row that is put together out of short pieces (`along`), or the last of it is seen past the edge of the board. The films are flat shapes in
  `films.ts`, four pictures to each, drawn on the screen and on the page's button from the same lines; a smear is a dozen of a picture, thin, each cut off at the edge
  of the screen as it is made. The plays are puppets in `machines/plays.ts`, four scenes to each, on a belt behind the front wall, and `machines/theatre.ts` is the rest of the
  house. Both are a story in four parts, whose third is a fright and whose last is a joke, and `story.ts` says what whoever is watching makes of it (`moodOf`): glad,
  startled, laughing, or sorry where it cannot be made out. A film or a play is on one level and no more, and three are all there are of each.
  What stands on a board is drawn with no more than 40,000 triangles, which `test/beside.test.ts` holds of every film and play: `trimmed` takes off what has its back to us. The button (`latest.ts`) has the last thing made, as it should be or spoilt.
  A lift is `hoist` there, for `lift` is what is heard of a wheel that comes off.
  Of the ducks (`crosses`) a thing is the space before one of them, which a cart goes through, so that she is hit (`isHit`) where the space had gone on; a row that
  waits too often is met in the middle of a jump, or all of them would be over the road between two carts with a wheel that is wrong.
  Where somebody gets on, or is taken off a stalk (`boards` in `WAYS`) nothing is done to what is under the stroke: `Thing.who` is who is on it, by their place in the line, which has no end,
  and `NOBODY` while it is empty. Whoever is first steps on as it stands, and they alone are gone from the line; what goes by is left empty, and is no worse for
  being stood at twice, so what is right is asked of `Halt.good` and never of the marks. `machines/folk.ts` has the animals, eight of them, so that nobody gets off as
  their double gets on.
- Three who keep time (`TRIOS` in `level.ts`) are the rig of a level with two last wheels, always on a board beside the plate: a band, a cook with a row of
  pans, and three on swings, with two shows of each (`BILLS`). The spring works one of them, the blue wheel another and the yellow the third, once each to a beat.
  `src/trio.ts` is when: each of the two comes into time with the spring's by itself as its own wheel is right (`Told.well`), whatever the other is doing, and one
  that is wrong is brought to where every beat of it is as far off as it can be. What the three do is in `src/acts`, with what they share in `attending.ts`: one of them looks round at
  whoever was wrong, and they are heard once. What each of the two does has to be seen to be right or wrong whatever the other does, which is why the cakes are in the pans from the
  first and the blue wheel tosses them: poured by one and tossed by the other, there would be nothing to toss where the first was wrong. The levels gate asks
  that of the plates too (`lopsided`): on each of them either wheel can be right while the other is going, and wrong, and what makes one right by itself is mostly part of the answer, or it
  would be no use to have been told that it is. The button has the last thing that each of the two did (`drawKept`). `machines/troupe.ts` is
  whoever has arms that a machine moves.
- Each machine is a file of its own in `src/machines`, and knows nothing of the others: `boards.ts` is what they are put on
  with, and `bakery.ts` the oven that two of them have. They are carved in the round (`carve.ts`) and painted by the vertex, so that a figure in all its colours is one
  thing to draw, and are held to the five points in `plans/carved.md`: every thing has a form, what moves is seen to be
  moved by something, it is read at a glance on a phone, what is wrong is seen to be, and none of it is taken for the
  player's. A stage (`stages.ts`) has a raked floor, so that it is seen, and `floorAt` says how high it is.
- A rig that draws (`isDrawn`) is one of two sorts. One that is cranked (`isCranked`) is a slate or a cloth that the spring
  takes along under a crank for each last wheel, so it is the one rig that can have two. `drawing.ts` is what it is doing: what the right speed would draw is painted there, laid
  under the chalk again whenever the train changes, so that a right wheel keeps to it from wherever it began and a wrong one
  leaves it. The marks are a ring of so many, and never more. `machines/drawing.ts` draws it, over what `machines/cranked.ts` has for both. A slate is turned by
  the teeth round its rim, by one wheel or by that and another out of sight (`Hold`), so that it goes either way: what is
  said of it by `gone` is how far, and by `at` how far clockwise. No speed there is to be had on a level's plate may make more
  than 70% of its drawing (`likeness`), or a wheel that is wrong looks right: the levels gate asks the solver which there are.
  The chalk is as fine as a hair and the paint hardly there, by the user's word: neither is made bolder to be sure it is seen.
- What is cranked may be a bed of sand and not a slate, by one word in its plan (`made: 'sand'`), and is then raked: every level that is
  has its chalks written too (`pens`, beside `rakes`), so that it goes back by the same word: the first of them only, for what has been made since has rakes alone. `machines/sand.ts` draws it. Stones stand in
  it (`garden`) where the right rake leaves room, and the levels gate refuses one that it would touch (`inTheWay` in `seat.ts`), so that a
  pattern that is right goes round every stone and a wrong one is lifted over them (`up`) and leaves nothing there. What is pressed in the
  sand cannot be brought round to the rake, for the stones stand in it: the rake is lifted, and its crank comes round to that (`slip`). A rake
  is `wide`, hangs by a pin, and is drawn round after it (`ways`); a newer pass covers an older one, so the marks go down in their order. The
  stones of a long bed come round again every other loop. A bed is made with `round` or `long` in `making.ts`. What draws a picture is chalk: a cat was tried in sand, and could not be made out. A garden
  says what its player has to go by (`guide`): `pressed`, its pattern with the arrows and the words, as it is where nothing is
  written; `arrows`, those and no pattern; or `stones`, and nothing else at all. The stones that a wrong rake has been all the way up
  on since the train changed are marked, for the line and the button. The levels gate refuses a garden with no pattern that has
  something in its middle, more than three wrong speeds, or one that can go a whole turn of the bed round every stone (`missed`).
- The other that draws is the draughtsman: a chalk where two rods cross, the red one put across by the spring's cam and the
  blue one up and down by the last wheel's, so that it draws a picture, a cat or a teapot, in one turn of the two. `pictures.ts` is
  the lines, as places the chalk goes through, and the pace it goes at, which is what makes a wheel that turns backwards
  draw something else. `draughtsman.ts` cuts a cam to each half of a line (`camOf`) and is what the machine is doing: a felt
  goes over the slate at the end of each turn until the plate is right, and the blue cam comes round to its place while it does,
  for a line cannot be turned to meet the chalk as a slate's painting is. A cam pushes a roller on a lever (`leverOf`), whose pin may be
  under the slate or off it. All that is seen of a cam is where it meets its roller, through a small opening (`Seat.eyes`).
  What a picture may share with a wrong one is `resembles`, over every moment the turn might begin at, held to the same 70%.
  `machines/draughtsman.ts` draws it, and `machines/chalk.ts` has what the two sorts share.
- The eye can be turned a little way round the plate, for a look into a machine: a finger that has hold of nothing turns it, or two
  anywhere, and it swings back when they are off, so that a puzzle is always played from where it was laid out to be seen from.
  `orbit.ts` is how far round it is, `drag.ts` says what the fingers have turned (`turn`), and `leaned` in `view.ts` puts the eye
  there: `pointAt` and `seenAt` take whatever eye they are given, so a press lands where it is seen to while it goes back. The lamps
  go the other way as it goes (`lighting.ts`), or their reflections meet it and the steel is a white glare. What is under the
  plate was made to be seen from one place, and is now seen from any of these: every edge that is cut in the plate has a
  lining as deep as the plate is thick (`PLATE_THICK`). `plans/rough/leans.mjs` pictures every level from as far round as it goes.
- What draws may be on an easel (`easel: true` in its plan, `onEasel`), a board as large as the plate and to the right of it, and
  then nothing of it is let into the plate: no window and no slot, and what is on the plate is only the player's. The puzzle has
  the whole of its plate, and is laid out over it (`test/levels.test.ts`). `view.ts` has
  where it is (`EASEL`) and how both are looked at (`eyesFor`): together, where the eye need stand hardly further back for it, or
  one at a time. `gaze.ts` is which of them, and the way between: the page's button turns it, it goes over by itself once when
  the plate comes right, and whatever is done to the plate (undo, clear, a hint) brings that back. It says how far over it is, and
  `main.ts` moves the eye and the lamps. While it is not at the plate nothing there is taken hold of, and it does not go off with
  a wheel in the hand. The button is a small live slate (`little.ts`), since a wrong wheel has to be seen to draw something
  wrong from the plate. `seat.ts` asks of an easel what it asks of a plate. A slate there is about 1.3 of its size, and the well
  under it deeper (`deep`). `plans/rough/easel-place.ts` looks for where a drawing's chains and levers can go.
- `src/rungs.ts` is what a slower machine gives up, and when: only where frames
  are shown late and the GPU is slow over them too. A phone saving its battery
  halves the frames whatever they cost, and one's word that a frame is done waits for
  its screen, so neither is believed alone: by the second, the first phone the game
  was seen on went down to a smear. What made nothing quicker is taken back. The
  sharpness is the last thing given up, and never to one pixel a point.
- There is a puzzle for each day (`plans/days.md`), over the levels in the list and not among them. `src/days.ts` says which day a date is, by the
  calendar where the player is and from Monday 28 December 2026, and which plate that day has; it keeps no clock, and `main.ts` alone reads one, as the
  game is made, as the list is opened and as a hidden page is seen again. The plates are `src/days/days.json`, whole weeks from a Monday, with their
  names and their answers beside them, and go round again when they are done. More are added at its end and by whole weeks, and before it has gone round, or
  every day after moves to another plate. Each weekday has its sort (`SORTS` in `scripts/levels.ts`): wheels alone, a chain, a crossed belt, a drawing, a
  machine that has to stop, a wheel lost or a budget, and a spring that waits, which no level of the list does. The levels gate asks of a day all that it asks of a level,
  and of all of them (`almanac`) that each is its weekday's sort, that no toy, machine or drawing is there twice in the twenty-eight that are shown, that a name is
  no other's, and that none is three quarters the same as another or as a level.
  A day is known by its number (`day-12`) and not by its plate, so that one come round again is not solved. `Game.setDays` puts in those of
  another date, and the one that is open stays open, whatever the date. What is kept of a day goes with it, four weeks on, and never that of a day still to
  come, which a clock put back would lose. It has no _Next_, counts nothing and says nothing of a day that was missed. It is dressed as the last level of a part is, and is
  numbered by the day of the month. The smoke tests are all on 13 January 2027 (`TEST_DATE`), or the pictures of the list would change by the day.
- Nothing is being tried now. What was tried was at `?trial`, the dog and the goats the last of it (`trial-shift.json`), and those pages are closed: the addresses open the game, and a tally that is in a player's storage is left there. The plates of
  every set are kept as `scripts/trial-*.json`, which `tried.ts` there reads, and `scripts/felt.ts` reads the tallies that were sent (`tally.ts` has their shape), which are in `sessions/` as they came: it sets
  the pretend player's rating beside each and says of every thing that `plans/trial.md`, `twenty.md`, `gold.md`, `waits.md`, `stepper.md` and `stamp.md` asked whether it
  holds. Two of the five with a stamp are still in the game, which `test/levels.test.ts` holds to be the same plates; `fuzz -- --stop` and
  `smoke/halts.spec.ts` hold them, with the others that stop. All of the dog's five and four of the goats' are in it too, some with somebody else on them (`fuzz -- --back` and `-- --turns`, `smoke/errands.spec.ts` and `smoke/turns.spec.ts`). In `plans/rough`, `waits-search.ts` found the plates whose spring waits, `stamp-search.ts` those that stop, `stamp-place.ts`
  put the stamp in the five, and `beside-choose.ts` chose the rest.
- The page is an app as well. `src/install.ts` asks for the service worker and keeps
  the browser's offer to install, which _Install_ in the list takes: the game never
  asks. `src/offline.ts` is what the worker decides, and `src/sw.ts` the worker, which
  has no decision in it. `scripts/worker.ts` builds it beside the page, named by what is
  in the files kept, so that a page changed with its name the same is still a new one. A
  page is the network's first and the kept one with none; what is kept is the one build,
  added to by nothing. The dev server has no worker. `public/` is the manifest and the icons, which
  `scripts/make-icons.mjs` takes of the game, by hand. Other games are served from the same
  place: no path begins at the root, and no cache not named `clockwork-` is touched.
- `scripts/shaders.ts` takes the notes out of the renderer's shaders as the game is built, which was a twentieth of the download, and takes out nothing else: the renderer makes some of its
  shaders by finding lines of others. The dev server has them whole, so the smoke tests say nothing of it but for `smoke/install.spec.ts`, which holds that a graphics card is given the same from both.
- `src/debug.ts` is `window.game`, the test API. `src/invariants.ts` lists
  the rules that must always hold. `src/autopilot.ts` plays the answers, for
  the gates. The save lives in `progress.ts`.
- A package's version is moved with `npm install github:onion2k/<package>#<tag>`.
  Editing the tag in `package.json` and running `npm install` leaves the lock,
  and so the code, on the old commit, with every check green on it. A change a
  package needs goes in that repo.
- `src/sound.ts` is the game's side of artshape-sound, and the only file
  that imports it, behind `GameSound`. The page holds a `LazySound`: the
  sound is made on the first key or click (or the API's `wake()`), and until
  then it keeps the save's mute and volume and is silent. The page makes the
  `AudioContext` when it wakes it, and works the mute (`m` and the list's
  button). The sounds are the game's own patches, held in level to each other
  by `test/sound.test.ts`; there is no music, and the spring turns in silence: it ticked,
  and the user had it taken out.

## Skills

In `.claude/skills`, and they come with every game copied from here:
`/feature`, `/bug`, `/gate-moved` and `/commit`.

## Model features

What to copy the shape of, when building something new:

- **For a finger:** the wheel in the hand. The game keeps it (`held`), the
  hands say what the finger does (`drag.ts`), the fuzzer has a finger.
- **On the plate:** a wheel. Its rules are `train.ts`, `game.ts` places it,
  `motion.ts` turns it, `picture.ts` draws it, `invariants.ts` holds it,
  `debug.ts` reads it, and `smoke/look.spec.ts` pictures it.
- **Making levels:** `scripts/maker.ts` lists every train a job could have by arithmetic, and lays each _idea_, what is joined
  to what and which way each step goes, out on a plate once: plates are easily had, and nearly all of them are one puzzle
  again. `playing` there is the pretend player, whose `takeBacks` is how hard a level is said to be. `scripts/pool.ts` works
  through ideas on every core, the same from the same seed, `scripts/steps.ts` chooses and orders sixty of them, and says each
  rule it could not keep, `scripts/trial.ts` writes them, and `scripts/felt.ts` reads how they went. What `takeBacks` said of the sixty was
  not so. A level is now given a kind (`scripts/grade.ts`), from what was slow when they were played: something rusted on was thought a clue,
  and a chain or belt from the spring's own wheel hard. `scripts/twenty.ts` chose ten of each to try that, which did not hold, and then
  twenty that all have a chain or belt and nothing rusted, to try the gold on (`plans/gold.md`): it is told which set to choose (`Sought`),
  and for both `scripts/alike.ts` keeps out two that look the same when they are done, and of the last
  twenty none may nearly be another, or one that was played, however it is turned or mirrored. The sets played are kept as `scripts/trial-first.json`
  and `trial-second.json`, so that their tallies can still be read.
- **Tools:** the fuzzer (`scripts/fuzzer.ts`), the levels gate
  (`scripts/levels.ts`), and the bench (`scripts/bench.ts`, its arithmetic in
  `scripts/benching.ts`). Each has unit tests of its
  own working parts. The bench passed a frame made thirty times slower
  until it was made to fail one on purpose: a gate is trusted once it has
  been seen to fail what it is for.

## Rules for the code

- **No tight coupling.** A module takes what it needs as arguments or
  options. It does not import game state, and lower modules do not import
  content. `main.ts` is the only place that wires everything together.
- **Nothing is left to chance.** The game takes no `random`, and nothing in
  `src/` calls `Math.random`; the autopilot is handed a source of its own.
- **Nothing is made each frame.** Pools are sized once and written into;
  the renderer's groups are fixed and `move` writes them. A per-frame
  allocation is a frame-time bug and a garbage-collection stutter.
- **Nothing is kept for ever.** A list, map or cache that is added to has to
  be emptied somewhere, and its ceiling named in `scripts/leaks.ts`.
- **Loading is the first frame's business.** Everything the first frame
  needs is built before `ready`; everything else after it. A dependency is
  weighed against the download budget before it is added.
- **Every kind of thing is handled everywhere.** A new kind of part, event,
  save field or scene has to work in every path it can reach.
- **Save compatibility.** A new save field needs a default in `progress.ts`
  and a save in the new shape in `test/saves/`; the corpus test fails until
  it is there. The save is `at` (the level open), `solved` (the fewest wheels,
  by level), `plates` (by level, `[hole, tier, size]` for a wheel and
  `['chain', tier, from, to]` for a chain and `['step', hole]` for a stepper, after its wheels, or `['step', hole, faces]` where there are two), where a day's is by its number (`day-12`), `muted` (false) and
  `volume` (1, from 0 to 1). What is the wrong shape takes its default, and a
  level the game does not know is left alone.
- **Match the style.** Comments are full sentences in the house voice,
  saying why and not what. Prettier decides the formatting.

## Definition of done

The house's nine points, in `~/.claude/CLAUDE.md`. Here, they mean: unit
tests in `test/`, a stage in `smoke/progress.spec.ts`, an action in
`scripts/fuzzer.ts` and a rule in `src/invariants.ts`, a size in
`scripts/leaks.ts` for anything kept, the perf figures before and after in
the report and within budget, `measureFrame` in any other scene touched, and
a picture in `smoke/look.spec.ts`. New tests mutation-checked by hand:
the line each is for is broken, the test seen to fail, and the line put
back. `npm run check` green, and `npm run fuzz -- --seeds 1-24` clean.

## Edge-case checklist

For anything new on the plate, check what it does:

- **the spring and the dials:** never covered, on either tier; nothing put on
  their holes, above or below; their own wheels not lifted, and pressed, saying
  so; two dials at once, one right and one wrong
- **the other tier:** under a wheel, over one, and alone on its axle; read
  and reached when something covers it; said before a wheel is let go, and
  offered after only where a tap would do it
- **a locked train:** placed into one, lifted out of one, and what is said
- **a chain:** round the spring's wheel, a dial's, or the one and the other with
  nothing else on; on either tier, and two wheels with
  another two over them; its wheel lifted, moved, undone, put back and taken
  by a hint; cleared where it is all there is; a wheel put where it is, or in the teeth of one it is on; two
  lanes near each other under one finger, or crossing, with a
  hint for one; a level that has none
- **a belt:** all that a chain is asked, and a wheel where its two sides cross; in the hand, where the way
  it would lie is shown crossed; the tray's own picture of it; the words, which call it a belt
- **a wheel that ticks:** on a bare hole, on the lower tier, and over a rusted wheel; two wheels for its teeth, and a chain round it; the wheel
  under it lifted, moved, undone or taken by a hint, which takes it too; dragged, armed, tapped where it is, and looked under; beside a
  plain 2 in the tray, and never counted as one; put beside a wheel that turns, one that stands, and one in the middle of a jump; standing
  while the wheel in its teeth turns; in a train that locks; a dial that should tick and does not, and the other way about; a jump
  that goes on through a chain, a belt and a stack; its arrows, which jump; loaded again in the middle of a jump
- **a stamp:** a train of whole wheels, too fast, too slow and at the very speed; the wheel that ticks, too often and too seldom; the belt going back,
  and coming on again; the wheel that ticks, or the one under it, lifted while the sifter is down and in the middle of a jump; a belt that stands, where the
  star gets no larger; a lock, which stops the sifter too; right to wrong and back, where what was spoilt rides off; found solved, clean at once and never
  heard; a biscuit in the air as the train stops; a slow frame; the mirror's picture; the eye turned as far as it goes
- **a machine that has to stop, on its board:** all that a stamp is asked, and the row going back, which has things on it from the far side; a stroke that falls between
  two things; its button before anything has been made, after something spoilt, and as another level opens; the first thing made on a bare plate, which is
  as it should be, and the next on the same one, which is not; nothing past the edge of the board at any moment; a film with two pictures that could be taken for each other;
  who is watching, who start at the third part and at no other, and are sorry for as long as nothing can be made out; a curtain that comes down on a scene that has gone on
- **one that somebody gets on:** a seat that stands for two strokes, where nobody else does; the gate that comes down as it goes by; the line, which goes up by one for
  each that got on and by none for the rest; the train changed with somebody half on; found solved, with all on already; the wheel going back, whose riders got on at the far side
- **what is crossed by a stroke, and not worked on:** ducks who wait twice as often as they should, and three times to two, from wherever the train before left them; who
  stand and go nowhere; who walk back; a cart that is still in the road as they set out; the one that was bumped, who is gone from the row and is not to be seen twice
- **a spring's wheel that changes over:** tapped on a bare plate, in the middle of a run, while it is on its way, with a wheel in the hand or one ready in the tray, and once the
  plate is right; a wheel put where it would come up, or a chain round it, both refused; a lock on one half only; the arrows and the line, which are of the half that is on, and the gold, which is of both;
  undo, clear, a hint and another level while it is up; a slow frame as he comes to an end
- **the dog:** a plate changed in the middle of a run and with the stick in his mouth; one that takes him only out, or only presses him against an end, where he runs on the spot;
  opened solved, at home; turned about half way by a tap, before he has the stick and after; less motion asked for
- **the mole and the bear:** all that the dog is asked; stuck out there, and then sat down; the carrot and the pot in the hand as another train is put on; less motion asked for, where no earth falls and no bee flies
- **two that tick:** turned in the middle of a jump, when nothing turns them, and with only one of them on; either of them put on first; the wheel under one lifted, or both; one moved to a hole of the other sort; undo after one is turned;
  a hint where that is all there is left; two in the tray, one in the hand and one on the plate; a wheel put in the teeth of both; a save with one, and one from before there were two
- **the goats:** one wheel right and the other bare; one that never waits, beside one that does; both going back; both in the water as the plate comes right; one half way over as the train changes, or as it locks; the
  button before anybody has been over; opened solved, in step at once and not heard for it; less motion asked for, where a wheel that is turned is there at once
- **the waiters, the robins and the penguins:** all that the goats are asked; two that met, and the next of each coming on behind them; what each had in hand or bill as they meet, which is lost; whoever is watching, who is glad of one, sorry for two and neither before anybody has been; the picture a mirror's, where blue goes back
- **a wheel that is rusted on:** pressed, dragged and tapped, saying so; on either tier, with nothing to be put
  under it; a stack over one, held to be looked into, then dragged; a chain round it; in a train that locks;
  cleared, undone and hinted round; the last thing on a plate that is otherwise bare
- **a loop:** one through a 3-4-5, where the speeds agree and the teeth do
  not; a ring through two stacks, where one stacked wheel has to give
- **the tray:** an empty one, with only the chain; an exact one; a budget at par
  and at its cap; one with parts to spare; nothing lost or doubled when a drag is
  broken off
- **a wheel that is missing:** of a size the tray has none of, and of one it has, before those are used and after; pressed, tapped and dragged from, with a wheel armed
  and without; a tray of four sizes and a chain at 270 across; what a hint, an undo and a clear leave of it, which is all of it
- **a budget:** solved at par, over it, under it and at its cap; the long way and then the short, and back; a record from a plate that has changed
- **hints:** asked for from an empty plate, a wrong one, a locked one and a
  solved one; the first press where there is something to tell, and the second; a wheel put in by hand where an `add` shows lands on its tier;
  the answers written again when a rule or a level changes
- **the arrows:** a level opened solved, which has none; two wheels with one of them right; a wheel right and then not, whose
  arrow comes back faint; a lock, where the spring's stands with it; a wheel put where a faint one lies; another level opened
  while they are bright; those of the wheels joined to one: a stack, a chain, a belt, one that is rusted on and there from the start,
  one lifted while its arrow is there, two dials that agree and two that do not
- **the gold:** asked for with one, some, none and all of what is on right; asked again, and after something is put on, taken off, turned or
  put where a hint showed; never there without asking, wrong, jammed or opened as it was left; with a wheel in the hand, which goes back; two dials with one right; a budget at its cap; a
  level with more answers than one, played on till another is nearer; a gold one lifted, put back, moved, undone, cleared and
  looked under; a chain that goes with its wheel; a stack with only its lower wheel right, of one size; asked for while the spring's wheel is on its way;
  a level that waits, which has none; two that tick at once, all of it gold; solved, where there is none

- **the page:** what the line says of it, and in which order; pressed in the
  middle of a drag; pressed from the keyboard, and not while the list is open;
  nothing under 44 px, off the screen or over the plate or the tray at
  270x600 (a phone whose owner has everything made larger), 320x568, 390x844, 844x390, 768x1024 and 1280x800; the list with each of its chapters open, all solved and none
- **a pointer:** a finger covers what it is on, comes with a second one,
  leaves the screen; is put on the hole by some, and by others has the wheel
  put there; slips as it lets go; a mouse whose window loses the focus,
  whose button comes up unseen, or whose up comes after its capture has gone; a target under 44 px
- **the eye turned:** by one finger on nothing and by two on anything, with a wheel in the hand, which goes back; a wheel that is
  ready in the tray, which stays so; a press while it is still going back; a slip off a wheel, which never turns it; the easel;
  a screen that shows both; less motion asked for; what is seen into a well, a slot or under a wheel from the four furthest turns
- **a wheel in the hand:** reload, hidden page, undo, hint or another level;
  the save and the undo list wait for it to be let go
- **the save:** a level half done, a level that has gone or changed, a field
  missing or of the wrong kind, no storage at all
- **sound:** before the first gesture (no context made; what is told is
  silent, nothing queued; a mute made then is kept), a plate left alone (silent until it is solved), muted
  (`m`, the list's button or `mute()`, kept in the save); many at once (one of
  each sound to a frame)
- **motion:** reduced motion asked for (no shudder, no easing, the light
  of a solved train there at once and not run, and the machine round it still)
- **the machine round the puzzle:** a level opened solved or locked, which lets out
  no steam; a lock, and one freed; a chain or a wheel lifted aside over what the
  plate is dressed with; the level's name over the tank on a phone held sideways
- **a level's toy:** its dial still, slow, the wrong way and right; two dials with one of them right;
  a lock; a level opened solved, where it is lit at once and not heard for it; a wheel or a chain
  over it, right or wrong; less motion asked for, where it stands and its lamps say it all; muted
- **a level's rig:** its kind on two levels, or three where it has to stop, and never on two running; nothing on the plate; its last wheel slow, fast, the wrong way and right; a lock, which stops the
  spring's half too; a wheel lifted with a train in the middle of a crossing, one that was put in step there with it; a
  level opened solved, in step at once and not heard for it; a chain over its ports, and no wheel ever; the biggest wheel there could be beside its window; less motion asked for,
  where it goes, being the game, and nothing flies or puffs; a stage the other way about, with the spring's player on
  the right, whose picture is a mirror's
- **a spring that waits:** let go bare, right, wrong, jammed and reaching nothing; a wheel or a chain picked up, armed, put back,
  undone, cleared, moved or hinted while it runs, and after it is solved; _Let go_ with a wheel in the hand; a right plate loaded again
  before it is let go, and after; another level opened while it runs, one that waits and one that does not; muted or the list opened
  while it runs; less motion asked for
- **three who keep time:** both wrong, each way of one right, and both; right and then not, where only the one that was changed goes out of time; one that stands
  while the other goes, and one going backwards; a lock, which stops all three; a wheel lifted with a cake in the air; found solved, in time at once and never heard; less motion asked
  for, where nothing flies; a hint, which never undoes one that is gold, and does take off one that is right by a way no answer has; the button before anything was made, and after something was spoilt; the line at 270 across with something wrong of both
- **a garden with no pattern:** a right wheel, and a wrong one before and after it has run over a stone; the train changed,
  locked, or made right after that; a wheel that is lifted, whose crank stands while the bed goes under it; a long bed, whose
  stones come round again; with the arrows and without; a phone, where the button is what marks the stone
- **an easel:** gone over to with nothing on the plate, with a wheel in the hand, and as the plate comes right; pressed, dragged on
  and tapped while it is looked at; Next, a hint, undo and clear from it; Next pressed on the way over; the screen turned to one
  that shows both, and back; a level with none after one with; opened solved, where it stays at the plate; less motion asked for
- **a bed of sand:** a rake over a stone as the train stops, and as it is made right there; changed to another speed while its crank is still
  coming round; two rakes with one of them right; a lock with the rake up; opened solved, raked already; the small one on the button
- **the day's puzzle:** midnight with the list open, with a wheel in the hand and with the day half done; the page hidden for a week, or a year;
  the clock put back, and on again, which loses nothing; before the first day; the clocks changing, New Year and 29 February; the first week,
  with few days before it or none; the twenty-ninth day, which has the first plate and is not solved; a day that has gone while it is open, and is
  loaded again; a Sunday that is right, and loaded again; a budget day under its par; no network; an old address, `?trial`
- **the page as an app:** opened with no network, or with one that has a newer build;
  the worker refused; the offer to install made before the game is ready, while the list is
  open, or never (Safari); installed from the browser's own menu
- **phone:** narrow screen, and a slower GPU: which rung it steps down to

## Test API

`window.game`, in `src/debug.ts`, and its types are shared with the smoke
tests, so a call that is not there does not compile. A test sets a scene
with `pause`, `open`, `place`, `lift`, `move`, `undo`, `restart`, `hint` (the step)
and `ask` (the button, which tells what is right first), plays it with `step(frames)`, and reads it back with `state`, `levels`,
`days`, `answers`, `events`, `invariants`, `save` and `where(hole)`, which gives the
middle of a chain's lane as well. `unchain` and `moveChain` are the chain's own
`lift` and `move`, and `onChain` a point of the run it is taken by. `mute` and `wake`
(the first gesture) work the sound. `measureFrame` and `bootMs` are the perf
gate's; `slow(ms)` tells the ladder of a late, slow frame, and `rung` says where it
stands. `machine` is what the machine round the puzzle says, `toy` and `rig` what the level's toy or rig is doing and
`toyBox` the box it fills on the screen, `gaze` how far over to an easel the eye is, `turned` how far round the plate and `turnTo` what puts it there, `clues` how bright the arrows are and what each asks, `gold` what is known to be right and how bright each of it is, and `app` where the worker has got to and
whether there is an offer to install. `day(n)` puts the page at the day of that number, as if the clock had gone to it. `run` lets the spring of a level that waits go, and `state().waiting` says it is held. `swap` changes the spring's wheel over as a tap does, `state().up` and `changing` say which tier it is on and whether it is on its way, and `state().dog` how far out he is. `face(hole)` turns a wheel that ticks as a tap does, where there are two. `state().stepLeft` is how many of those the tray still has. `hand`, `inTray`
and `extent` (the boxes the plate and tray fill on the screen) are for tests
that press and measure the real page, and `state().shown` is the step a hint is showing. Unit
tests get a game without a page from `newGame()` in `test/helpers.ts`, and
`memoryStore` in `src/progress.ts` stands in for a save. A new rule or kind of thing gains its reading here before a test
reaches into the game's insides.

A complaint about how it plays is best answered from a recording. `npm run
record` puts `scripts/recorder.ts` on the page, which reads the game through
this API, and `scripts/sessions.ts` writes what it sends to
`sessions/<when>.jsonl`: each pointer event, key and press, the focus and the
frames that came late, with what was in the hand, over which hole, and on the
plate. It stays on this machine: git leaves it out, and the page that is built
has none of it.

Seen or measured, it is in headless Playwright (`start()` in
`smoke/game.ts`), never the in-app pane, which pauses when hidden. Time is
the API's, never a timeout. A test save goes in through `start(page, { save
})`, never over the player's.

## What is not held

Said so that a green `npm run check` is not read as more than it holds.

- **A phone, or any other GPU.** Every figure is this machine's, headless,
  at 1280×800. The rungs a slower one steps down (`src/rungs.ts`) are each
  seen to draw, and nothing says which a given phone ends on; `look`'s
  phone-width picture is drawn on this Mac. `plans/rough/phone.mjs` acts like a phone
  whose GPU gives its word late, which is not the same as being one.
- **Moving pictures.** `look` is still scenes; motion is seen by a person.
- **The sounds.** Nobody has listened to them. Their peaks and rms are held
  to each other, and that each is asked for at its moment; not how they sound.
- **Playing by keyboard.** Every button can be worked from it, and the plate
  cannot: a wheel is moved by a pointer alone.
- **The game installed.** Chromium says it can be, makes the offer, and opens it with
  no network, as `smoke/install.spec.ts` builds it. Nothing presses the browser's own window, and
  nobody has seen it on an iPhone.
- **A notch.** Safe-area insets are taken into the layout, and no gate has a
  screen with one.
- **Structure and dependencies.** Nothing reads the imports for coupling,
  and nothing audits what is pinned or its licence; `package-lock.json` and
  a person do.
- **Secrets, security headers, code scanning.** Nothing; the game holds no
  secret and has no server.
- **The commit message's shape.** Only a `pre-commit` hook, no `commit-msg`
  hook; `/commit` is what holds it.
- **Another browser.** Chromium only, on a real WebGPU.

## How a change lands

Commit only when asked, through `/commit`: a sentence summary in the house
voice, a body saying what changed and why, two commits when a refactor and
a feature land together. The pre-commit hook runs `check:quick`. The
remote is `github.com/onion2k/clockwork`, which is public. A push to `main`
runs `check:quick` there and puts the game on GitHub Pages, at
https://onion2k.github.io/clockwork/ (`.github/workflows/pages.yml`); the
gates that need a GPU are run here first, since nothing there runs them. The
commits carry GitHub's private address, set in this repository's own git
config: a new clone sets it again before it commits. There is no release notes
file and no tag yet.

- **Merge style:** a merge commit.
- **Where a change is made:** read from the remote each time, never
  assumed to be `main`.
- **An agent may, unasked:** nothing. Push, PR, merge and tag each wait for
  the user's word. No grant has been given.
- **Stale after:** 30 days.
- **Worktrees** under `.claude/worktrees` are sessions' own: a session
  leaves another's alone.

Merge style, what an agent may do and stale-after came with the template,
where the user settled them on 2026-10-18. So did the headings Gates, Test
API, What is not held and How a change lands, written that day to the
guardrails kit's v0.8.0 list.
