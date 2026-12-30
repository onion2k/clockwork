# Clockwork

A puzzle game about gear trains, for phones first and desktops too. A spring
turns at a steady rate, and somewhere on the plate is a dial that has to
turn at a rate of its own, one way or the other. Each has a wheel of its own
that stays where it is, and you fit wheels into the holes between them until
the dial turns as it should.

A wheel's size is both how far it reaches and how it changes the speed, so
the wheel that gives the right speed is often not the one that fits. Two
wheels on one axle turn together, on two tiers, and that is where most of
the answers are. Later on there is a chain, which joins two wheels however far
apart and turns them the same way, where teeth can only reach the next wheel
and turn it the other way. After it come wheels that are rusted on, which are in
the way and will not come off, and can be driven all the same; and a belt that
crosses over itself between its two wheels, and turns them opposite ways. In a part of
their own are the levels with a wheel that has half its teeth gone, which goes on top of
another and turns the next by jumps.

The last two chapters of the toys are about the tray. In one any wheels may be had, and there are ten ways
or more to solve each, one or two of them clever. In the other the wheel you would reach for is not there,
and an empty place in the tray says so: there is one way round without it.

On more than half of the toys there is no dial, and a machine on the plate is what is solved.
The spring runs half of it from the start, and your wheels run the other half, by
the wheel with the blue stone, which has to keep step. There are twelve: a hand to
put a cherry on each cake as it goes by, a blue train that crosses a red one's
track and never has to stop for it, a smith to strike between another's blows, a
cuckoo to come out as its doors open, a frog to jump a rope, a seal to send
back a ball, a bear at the other end of a saw, half the back of a sea serpent, an
oar of a rowing boat, a mouse to run as fast as the cheese under it, a spout that
lets sweets down each with its own colour, and the front half of a horse.

On the rest the dial drives something let into the plate: a bell, a train on its
track, an owl. It goes as the dial goes, so it runs slow, or backwards, or stands
still, until the level is solved, and then its lamps are lit.

In the second part of the game the machine draws. The spring turns a bed of sand, or
takes a long one along, under a rake that your last wheel swings round; the pattern
is pressed in the sand already, hardly to be seen, and stones stand where it leaves
room for them. The right speed rakes a flower round every one of them, and any other
runs into them and has to be lifted over. On the others it draws a picture in chalk, all
in one line, a cat or a teapot or a giraffe: the spring takes the chalk from side to
side, and your wheel up and down. No two levels draw the same thing.

The last three of those are gardens with nothing pressed in the sand. There is no arrow on the
plate, and nothing is said of how fast or which way: there are only the stones, and
the right wheel is the one that rakes a way round them.

Six levels of the first part have two wheels to bring right, a blue one and a yellow, and a
machine with something for each of them to do. The spring beats time for a band, and your
two wheels play in it; or it takes a row of pans past a cook, and one tosses the pancakes
and the other pours the honey; or it is somebody on a swing, and one takes their hand at
each end. Each of the two is right or wrong by itself, so that you can see which to keep.

In the third part your half of the machine has to stand still while the spring's half does its
work, and go on again after, and only the wheel with half its teeth gone turns it so. A film
has to stop for the light to be on each picture, a play for the curtain to go up on each scene, a box for a hen to lay an egg in each cup,
bottles for a tap to fill them, cloth for each stitch, a loaf for each slice, and biscuits
for a star of sugar to come down on them. A big wheel, a train and a lift have to stop for
anybody to get on, ducks for a cart to go by, and fish for a heron to have one. A whole wheel
turns all of these as well, and blurs the picture, throws the puppets over, breaks the eggs, spills the milk, tangles
the thread, tears the bread, smears the star, goes by with nobody on it, bumps the ducks, and
leaves the heron with nothing.

On six of the levels the red wheel changes over at each end of a run, so that the same wheels
have to take a dog out for a stick and home with it, or a mole for a carrot, or a bear for honey.

On eight there are two wheels that tick, and two rows of somebody that meet where there is room for one:
goats at a bridge, waiters at a swing door, robins at a nest and penguins at a hole in the ice. Each wheel
has to wait while the other goes, and a tap turns one to do it.

There are a hundred and sixty-two levels in three parts, sixty with a toy or a
machine, fifty-eight that draw, and forty-four that stop and start, each part in
chapters and all of it open from the start. Beside those there is a puzzle for each day,
the same one for everybody, and each day of the week has its own sort. Play them at
https://onion2k.github.io/clockwork/, on a phone or a desktop with WebGPU, or
with `npm run dev`:

- **Put a wheel on:** drag it from the tray to a hole, or tap its size and then
  a hole. It goes to the tier where it meets the most wheels; while it is over a
  hole those are lit, and the line says whether it goes on top or underneath.
  Dragging a wheel off the plate takes it off. A tap on a wheel moves it to the
  other tier, and holding a stack lifts the upper wheel to show what is under
  it.
- **Put a chain on:** drag it from the tray to between two wheels, or tap it and
  then between them, or on one and then the other. It shows which two it would
  go round. Drag it off by either run, and tap a run to move it to the other
  tier. It comes off with a wheel it is on. A belt is put on as a chain is.
- **Look round it:** drag the bare plate, or drag with two fingers anywhere, and the
  whole of it turns a little way under your finger. Let go and it swings back.
- **Above the plate:** the list of levels, the level's number and name, and a
  hint, which says what is right, and then shows one thing to put on or take off.
- **Round the wheels:** an arrow that goes the way a wheel should, and as fast, with a
  longer tail for a faster one. It is bright as a level opens, and then faint. A
  wheel joined to one that has to come right has one too, so that a train can be
  built from either end.
- **Under it:** a line that says what is wrong with each dial, that the train
  is locked, which tier a wheel goes to and that a tap would move it, why a
  thing would not go on, or that it is solved; _Next_ once it is; undo, and
  clear the plate. Where any wheels may be had, a long way round is solved as well, and it says that fewer would do.
- **For the day:** the first thing in the list is today's puzzle, and under it are those of the
  last four weeks, for any that were missed. Nothing counts them, and nothing is lost by a day
  not played. They need no network.
- **In the list:** the three parts, _Toys_, _Drawings_ and _Stop and start_, one shown at a time and each numbered from I; its chapters, one of them open at a time, and how many of the
  levels in each are solved; in the one that is open, a gold mark for a level solved, a ruby for one solved with
  fewer wheels than its par, the sound, on or off, and _Install_ where the
  browser offers it.
- **Hint:** pressed once, a gold line lights round each thing on the plate that is right, and stays
  till that is taken off. Pressed again, it shows the next thing to do. On a bare plate it does that at once. Nothing is
  said to be right that is not asked about.
- **Keys:** Ctrl or Cmd and Z undoes, `h` asks for a hint, `m` mutes, Escape
  puts back what is being dragged. Every button can be reached and pressed
  from the keyboard; wheels are moved by touch or mouse only.

It can be installed, from _Install_ in the list or from the browser's own menu
(on an iPhone, Share and then Add to Home Screen). It then has an icon and a
window of its own, and keeps the levels solved so far. Once it has been opened
with a network it opens without one, installed or not, and a new version is
played the next time it is opened with one.

`npm run record` is the same game with the session written down as it is
played, to a file in `sessions/`: what the pointer did, and what the game made
of it. It is for finding out why something felt wrong, and stays on the machine
it is played on.

The plans are `plans/clockwork.md`, for the game, `plans/chains.md`, for the
chain, `plans/dials.md`, for the wheel each dial has, `plans/mechanisms.md`,
for what each dial sets working, `plans/machines.md`, for the machines that take
the dial's place, `plans/more.md`, for the rusted wheels, the belt, four more
machines and the levels as they are now, `plans/under.md`, for how the machines
went under the plate, `plans/carved.md`, for how they are to look,
`plans/chalk.md` and `plans/drawings.md`, for the machines that draw,
`plans/liked.md`, for the levels that a script made and were kept, `plans/days.md`,
for the puzzle for each day, `plans/pair.md`, for the levels with two wheels to bring right, `plans/shifting.md`, for a red wheel that changes over and two wheels that take turns,
and `plans/chapters.md`, for the chapter there is of each: their parts are ticked as they land.
`plans/look/` is the approved look, as a page that was rendered, and
`plans/rough/` the solvers and the search the levels were found with. Both are
kept to be read, and neither is built or linted.

Started from
[artshape-game-template](https://github.com/onion2k/artshape-game-template)
at c084192, in December 2026.

## What is here

Five decisions, made before there was a game to hold them to:

- **The game runs without the page.** `src/game.ts` knows nothing of the
  renderer or the DOM, so it is stepped headless in Vitest and in every
  script. `src/main.ts` presents it.
- **Nothing is left to chance.** The same things done give the same game,
  and the scripts that play it at random do so from a seed, which is what the
  fuzzer's replays, the determinism check and every baseline rest on.
- **Time is stepped.** A fixed step, and `pause()` and `step(n)` on the
  test API, so no test waits on a clock.
- **A test API on `window.game`**, typed, that the smoke tests compile
  against. Everything a test needs to set a scene and read it back.
- **A file of always-true rules**, `src/invariants.ts`, checked by the
  fuzzer after everything it does.

And every gate at n=1, the three properties among them:

    npm run check:quick    formatting, types, lint, unit tests (the pre-commit hook)
    npm run fuzz           a monkey plays it, and the rules are checked
    npm run determinism    the same seed played twice, hashed
    npm run leaks          a long game, watching what must stay bounded
    npm run levels         every level solved, its answers and the odds of luck held exactly
    npm run bench          what a frame and a hint cost, held to a baseline
    npm run perf           boot time, a frame's cost and the download, held to a budget and a baseline
    npm run smoke          the real thing in headless Chromium on the GPU
    npm run look           what it looks like, held to a picture
    npm run check          all of it

A monkey's actions, invariants, watched sizes, bench scenarios, a saved shape
in `test/saves/`, pictures, a stage in the play-through, and a perf figure
each for boot, frame and download. Each is a model for the next.

The line every change goes down is in `CLAUDE.md`: a spec agreed, tests
seen failing, the change built, every gate run, the result looked at, a
report with evidence, then a commit. A red gate stops the line until it is
fixed, and no baseline is moved to make it green.

## What comes with it

Four skills in `.claude/skills`, so the practice travels with the repo:
`/feature` to build one, spec and tests first; `/bug` to fix one,
reproduction first; `/gate-moved` for when a baseline moves; `/commit` for
the house style. `CLAUDE.md` says how the code is laid out, what the
gates hold, and the edge cases a new thing has to meet. `.claude/settings.json` lets the repo's own checks run without asking.

## Layout

    src/game.ts        the game without the picture
    src/train.ts       the rules of a train of wheels and chains
    src/level.ts       what a level is
    src/levels.ts      all of them, by part and chapter; src/chapters/ has each, and the words they are written in
    src/days.ts        which day a date is, and which puzzle it has; src/days/days.json has them, with their answers

    src/solve.ts       every answer to a level, written to answers.json
    src/hint.ts        the way from any plate to an answer
    src/motion.ts      how far round everything is
    src/arrival.ts     when the light of a solved train is on each wheel and dial
    src/chain.ts       how a chain lies round two wheels, and where each link is
    src/drag.ts        the hands: what a finger or a mouse does
    src/main.ts        the wiring: pointers, presses, keys, the picture each frame, the sound
    src/picture.ts     the plate as it is drawn (cogs, finishes, lighting, view, tray)
    src/dress.ts       what a level's plate is dressed with, and where
    src/toy.ts         what a level's toy is doing: the thing its dials drive
    src/stand.ts       where on the plate it stands, and how the shafts run to it
    src/room.ts        how much of a plate is bare, whatever is put on it
    src/toys.ts        how it is let into the plate: its window, its well and its shafts
    src/toybox/        the twelve kinds, a file to each
    src/rig.ts         what a level's rig is doing: the machine that is solved, where there is no dial
    src/stage.ts       the same for those of its kinds that are two players on a stage
    src/drawing.ts     the same for a bed of sand that is raked under a crank, or a slate that is chalked on, and how like the right one a wrong one is
    src/fetch.ts       the same for a dog, a mole or a bear who runs out for something and home; src/shuttle.ts is where he is, for he moves the spring's wheel
    src/bridge.ts      the same for two rows that take turns, goats, waiters, robins or penguins, where there is room for one of them; src/facing.ts is how a wheel that ticks is seen to be turned
    src/draughtsman.ts the same for a chalk between two cams; src/pictures.ts has what it draws
    src/seat.ts        where all of it is under the plate, and what is cut for it to be seen: well and window have how
    src/rigs.ts        the window, the well under it and the chains, as they are drawn; stages.ts has the stages
    src/halts.ts       the same for the twelve that have to stop; story.ts has what whoever is watching makes of a film or a play
    src/machines/      the machines themselves, a file to each, and what they are put on with
    src/carve.ts       the shapes and the paints they are made of
    src/works.ts       what the machine round the puzzle is doing
    src/steam.ts       the steam and the dust in the air
    src/dressing.ts    the machine as it is drawn (ornaments, pool)
    src/debug.ts       window.game, the test API
    src/invariants.ts  what must always hold
    src/autopilot.ts   the answers played by themselves, for the gates
    src/progress.ts    the save, and where it is kept
    src/page.ts        the buttons, the words' line and the list of levels
    src/gaze.ts        what is looked at, where a level's drawing is on an easel beside its plate
    src/orbit.ts       the eye turned a little way round by a finger on nothing, and back
    src/little.ts      that drawing, very small, on the button that goes over to it
    src/words.ts       what the line says
    src/sound.ts       the game's side of artshape-sound, and its sounds
    scripts/           the gates, each with its baseline beside it, what makes levels, and the session recorder
    test/              unit tests, and a corpus of every save shape
    smoke/             Playwright: boots, plays through, looks right
