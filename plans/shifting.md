# Clockwork: a red cog that changes over, and cogs that take turns

State: agreed by Chris on 2026-12-30. Both are built, and were live at `?trial=shift`. Chris asked for more of both the same day, and each has a chapter of the game now (`plans/chapters.md`), so the page is closed and its ten levels are kept as `scripts/trial-shift.json`.

## Context

You asked whether more mechanics would give the puzzles more variety and complexity. Nearly every level (151 of 156) asks one question: join red to one
blue cog. I sketched two mechanics that ask a different one, a dog that has to come back and two goats that share a bridge, and you said to take
both further.

This is five trial levels of each, on a page of their own, to find out whether you want more of either.

## What you will play

### The dog: one plate that has to work twice

- **A dog runs out for a stick and brings it home,** in a wide window at the foot of the plate. Your blue cog runs him, one way and then the other.
- **At each end he pushes a red bar, and the red cog goes up or down** to the other layer. So the same cogs have to send him out, and then
  bring him home.
- **The arrow round the blue cog turns over** when the red one does, so you can see which way he has to go next.
- **You can tap the red cog to change it over yourself.** This is new since the sketch. Without it you could not look at the way home until you had
  built the way out.

| What you put on                  | What you see                                                        |
| -------------------------------- | ------------------------------------------------------------------- |
| Cogs that only work the way out  | He gets there, picks up the stick, and sits down with it            |
| Cogs that turn blue one way only | He gets there and runs on the spot against the fence                |
| Cogs that jam once red goes up   | He gets there and everything stops, as any jam does                 |
| The right cogs                   | Out, the stick, home, a wag, and out again for as long as you watch |

### The goats: two partial cogs, one bridge

- **Two goats want to cross a bridge that holds one.** Each has a blue cog, and each needs a partial cog, so that it waits while the other crosses.
- **A tap turns a partial cog a quarter round,** so that it goes in the other half of the time.
- **The bridge stands beside the plate,** as the picture show and the ducks do. These plates are too full for a window. On your phone you see the goats
  on the button, and the view goes over to them when the plate comes right.

| What you put on                             | What you see                                         |
| ------------------------------------------- | ---------------------------------------------------- |
| A full cog for either goat                  | It never waits, meets the other, and both fall in    |
| Two partial cogs that go at the same moment | They meet in the middle every time, and both fall in |
| One that goes too often, or too seldom      | Some crossings are clean, and on some they meet      |
| The right cogs, taking turns                | One over, then the other, and never both             |

## What I found by searching

I searched for about a minute on each of 19 runs, and kept a plate only if it has one answer and at least four wrong ways to run.

| Question                               | The dog                                                   | The goats                         |
| -------------------------------------- | --------------------------------------------------------- | --------------------------------- |
| Different by their cogs and their goal | 27                                                        | 87                                |
| Properly different to look at          | **13, and only 8 leave room for the window**              | 37                                |
| With a chain or a belt?                | Yes. I told you a chain did nothing here, and I was wrong | Yes, and they are the harder ones |

**So the dog can only ever be one short chapter,** of about eight levels. The goats could be more than that.

## The ten levels

Two of the ten, the dog's third and the goats' third, were changed on the day, for two of their holes were nearer together than the game allows. Each has exactly one answer. A second program checked that by playing each plate at random about a million times or more. None is three quarters the
same as a level you have. The two plates I sketched are not among them, since you have seen those solved. I have kept the answers out of this.

| Dog | New in it                                     | Pieces | Wrong ways to run |
| --- | --------------------------------------------- | ------ | ----------------- |
| 1   | The red cog changes over; out fast, home slow | 4      | 4                 |
| 2   | Out and home at the same speed                | 5      | 6                 |
| 3   | A crossed belt                                | 7      | 8                 |
| 4   | A chain                                       | 7      | 6                 |
| 5   | A chain, and the most cogs                    | 8      | 5                 |

| Goats | New in it                                            | Pieces | Wrong ways to run |
| ----- | ---------------------------------------------------- | ------ | ----------------- |
| 1     | Two partial cogs, and the quarter turn               | 4      | 4                 |
| 2     | A crossed belt, and goats at different speeds        | 7      | 17                |
| 3     | The belt somewhere else, with more small cogs        | 8      | 15                |
| 4     | A chain in place of the belt                         | 8      | 14                |
| 5     | Small cogs under the partial ones, so twice as quick | 9      | 13                |

On some of the goats' levels the two cogs take turns as soon as they are on, and on others you have to turn one. So it has to be looked at.

## Where you play them

At `?trial=shift`, with a save of its own. **It asks you for nothing:** no ratings, no tally, no file to send. You play, and tell me here what you think. The
main game, the daily puzzle and your solved marks are not touched.

## The order of work

1. **The dog:** its rules, then the machine, then the five levels.
2. **I send you pictures of it right and wrong, and ask before it goes live.** You can play the dog while I build the goats.
3. **The goats,** in the same order, with the same question before they go live.

**I stop and come back to you** if any of these happens:

- The dog, his stick or the red cog changing over cannot be made out at your phone's width, about 270 across.
- You cannot tell by looking which half of the time a partial cog goes in.
- The two together add more than 20 KB to the download. There is 36 KB left of the 400 it may be, and each of the last machines took three to five.

## What will count as working

**After each five I ask one thing: do you want more of this in the game?** If not, it is taken out, as differentials were. If so, I come back with a plan
for a chapter, and what it replaces.

## The risks

- **The dog's level looks unfinished until you see him come home.** The first level says it in words: _Blue goes one way, then back. Tap the red cog to
  change it over_.
- **The quarter turn may be a habit and not a puzzle.** There are only two ways round, so the thinking has to come from getting both goats to the same
  beat. If the tap turns out to be a chore, the cogs can take turns by themselves.
- **You see the goats beside the plate and not with it.** That is the weaker of the two on a phone, and it is why the dog comes first.
- **This changes the rules of the game underneath,** more than any new machine has. The random player and every check run over all the old levels too.

**Agreeing to this lets me** build on branches of their own and commit there. I ask you before anything is merged, pushed or live.

**Out of scope:** the main game, the daily puzzle, more than ten levels, two blue cogs on one plate without turns, two partial cogs that drive one cog, and
sounds beyond the one a machine makes when it comes right.

## How it is built

**The plates** are in `plans/rough/shifting-plates.json`, found by `plans/rough/shifting-search.ts`. Neither is committed yet, and nor is the sketch,
`plans/rough/shifting.html`, which has the motion of both. This plan goes in as `plans/shifting.md`.

**The dog's rules** (`build/shift`)

- **What a level says:** a dial has `back`, the speed it should have with the red cog up, beside `want` (`Dial`, `readDials` in `src/level.ts`). The reader refuses it
  with two dials, a stepper, or a spring that waits.
- **The rules:** `speeds`, `solved` and `wanted` in `src/train.ts` are told which tier the red cog is on, and `solved` asks both. `among` keeps its place clear on both tiers,
  and no chain goes round it. A level without `back` takes the path it takes now.
- **Judged by exact speed, as everything is.** No other train on these five goes the right way both times at any speed, so nothing that looks right is refused. The gate holds that.
- **Where the dog is** is the game's and not the picture's, since it moves the red cog: `src/shuttle.ts`, told how far blue has turned, and telling the game when to change over.
  `Game.swap()` is the tap, refused once the plate is right. The red cog always starts down, and the save knows nothing of it.
- **The teeth:** the red cog goes on turning while it is between the tiers, and drops in as its teeth come round, with everything else standing (`src/motion.ts`).
- **What asks again at each change:** the readings, a lock, the arrows (`src/clue.ts`), the gold (`src/gold.ts`) and the line (`src/words.ts`). Each speaks only of the half that is on.
- **The solver and the hints** (`src/solve.ts`, `src/hint.ts`) go outward from what turns in either half, and drop a train that locks in either.
- **The machine:** `fetch`, boxed as a stage is (`Boxed`, `isBoxed`, `seat.ts`), in `src/machines/fetch.ts`, geared so that a run is three to twelve seconds.

**The goats' rules** (`build/turns`)

- **Two partial cogs to a level** (`Level.steps` may be 2), each with one wheel in its teeth. A wheel in the teeth of both is refused, and one on an axle that the other turns is a lock.
- **Which half it goes in** is `Part.faces`, 0 or 1. It is counted from the spring's own angle, so that it is the same whenever the cog was put on. It starts as its hole's number has it,
  odd or even. `Game.face(hole)` turns it, as one thing to undo.
- **Right is two questions:** every dial right, which the solver and the gold ask, and the two taking turns, which `solved` asks as well. A hint has a new last step, `turn`.
- **The save:** `['step', hole, faces]`. The old `['step', hole]` reads as it did, and `test/saves/` gets one in the new shape.
- **`src/motion.ts` keeps one stepper's count now** (`stepping`, `align`, `stand`), and has to keep two. This is the part most likely to go wrong, so it is first, and alone.
- **The machine:** `bridge`, on an easel, worked by the two last wheels and no half of the spring's, as a drawing with two cranks is. `src/machines/bridge.ts`, with its small picture in
  `src/latest.ts`. Each goat has the colour of its own cog's stone.

**The page:** `src/trial/`, fetched only at its address, as the last one was (`git show 5f7db47:src/trial/index.ts`), without the tally and the asking. Any other `?trial` still opens the game.

**The levels gate** (`scripts/levels.ts`) reads the ten as well. It refuses a dog's level that has a second train going the right way both times, and a goats' level where a whole cog could do for either.
_As built:_ a whole cog can never do for a goat, since a goat's dial asks for the wait as well as the speed. What the gate asks is the other way about: that a whole cog can be tried on each, so that it is seen not to do. On the
second level and the fourth it meets the other goat; on the rest there are too few cogs for both to be going, and its goat goes over and over while the other stands.

**Who builds:** the rules of each go to the `builder` agent, tests first. I draw the machines, read the work, check it and commit it.

## Edge cases

- **The red cog:** tapped with nothing on, in the middle of a run, while it is changing over, with a wheel in the hand or one ready in the tray, and once it is right; a wheel put where it
  would come up; a chain tried round it.
- **The dog:** a plate changed in the middle of a run, and with the stick in his mouth; a lock with red up only, and one with it down only; blue standing in one half; undo, clear, a hint and
  another level while red is up; opened again when solved; less motion asked for; a slow frame at an end.
- **The partial cogs:** turned in the middle of a jump, when nothing turns them, and when only one is on; the wheel under one lifted; both lifted and put back; one moved to a hole of the
  other sort; undo after a turn; a hint when only the turn is left; two in the tray, one in the hand, one on the plate; a save with one of them.
- **The goats:** one wheel right and one bare; both in the water as it comes right; one half way over as the train changes; the button before anything has crossed.

## Verification

- **Tests seen to fail first,** each checked by breaking the line it is for: `test/level`, `train`, `solve`, `hint`, `gold`, `motion`, `clue`, `drag`, `words`, `progress`, and one each for the
  shuttle and the bridge.
- **The random player** gets the tap on the red cog and the quarter turn, and `npm run fuzz -- --shift` plays the ten. New rules in `src/invariants.ts`: teeth meet after every change-over, and at most one
  goat is on the bridge when the plate is right.
- **Seen headless:** a stage each in `smoke/progress.spec.ts`; pictures of each machine right and wrong in `smoke/look.spec.ts`; all ten played by touch at 270 and 390 across.
- **`npm run check` green,** `npm run fuzz -- --seeds 1-24` clean, and the boot, frame and download figures before and after each half. No old level's answers or odds may move.
