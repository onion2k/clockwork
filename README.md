# Clockwork

A puzzle game about gear trains, for phones first and desktops too. A spring
turns at a steady rate, and somewhere on the plate is a dial that has to
turn at a rate of its own, one way or the other. You fit wheels into the
holes between them until it does.

A wheel's size is both how far it reaches and how it changes the speed, so
the wheel that gives the right speed is often not the one that fits. Two
wheels on one axle turn together, on two tiers, and that is where most of
the answers are.

`npm run dev` shows the plate, drawn as it was agreed: brass below, steel
above, a ruby on the spring, enamel dials, the tray under it, and whatever
train was left on it, turning. It is played by touch or mouse: drag a wheel
from the tray to a hole, or tap a size and then a hole. A tap moves a wheel on
the plate to the other tier, holding a stack lifts the upper wheel to show
what is under it, and dragging a wheel to the tray takes it off. There are no
buttons or words yet: levels are opened, and hint and undo asked for, through
`window.game` in the console: `game.open('four-holes')`, `game.hint()`,
`game.undo()`. The level list, the buttons and words, and the game's own
sounds are the plan's part 7.

The plan is in `plans/clockwork.md`: its parts are ticked as they land.
`plans/look/` is the approved look, as a page that was rendered, and
`plans/rough/` the solver the ten levels were first checked with. Both are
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
    src/train.ts       the rules of a train of wheels
    src/level.ts       what a level is; levels.ts has the ten
    src/solve.ts       every answer to a level, written to answers.json
    src/hint.ts        the way from any plate to an answer
    src/motion.ts      how far round everything is
    src/drag.ts        the hands: what a finger or a mouse does
    src/main.ts        the page: the pointers, the picture each frame, the sound
    src/picture.ts     the plate as it is drawn (cogs, finishes, lighting, view, tray)
    src/debug.ts       window.game, the test API
    src/invariants.ts  what must always hold
    src/autopilot.ts   the answers played by themselves, for the gates
    src/progress.ts    the save, and where it is kept
    src/sound.ts       the game's side of artshape-sound
    scripts/           the gates, each with its baseline beside it
    test/              unit tests, and a corpus of every save shape
    smoke/             Playwright: boots, plays through, looks right
