# Clockwork: any wheels you like, and the part that is missing

State: agreed by Chris, 2026-12-29. Built on `build/makedo`; what was built, and where it is not what was agreed, is at the end.

## Context

Two of Chris's first ideas are not really in the game yet:

- **"Give you a budget for whatever you want with free reign to solve the puzzle in any way that works."** Three levels have a budget, and I
  counted their answers for this: **one, two and four**. So "any wheels you like" is not true of them.
- **"End game levels give you a mixed bag of parts that have something missing so you need to go beyond the obvious solution."** Four levels happen
  to be like that, and nothing tells you so.

Chris chose how they go in: **swapped for _Small jobs_ and _Long evenings_**, so the game stays at 156 levels.

## What you will get

| Chapter                       | Levels | What it is                                                                            |
| ----------------------------- | ------ | ------------------------------------------------------------------------------------- |
| **_As you like_**             | 7      | Any wheels, up to a limit. Ten ways or more to solve each, and one or two clever ones |
| **_Make do_** (the last)      | 10     | The wheel you would reach for is not in the tray, so you go another way round         |
| _Small jobs_, _Long evenings_ | −17    | Go. Their machines pass to the new levels, so each toy and machine is still on two    |

- **The three budget levels there are now** get a plate with a real choice, or become ordinary levels if I cannot find one.
- **Your solved marks** stay on every level that stays. Those of the 17 go with them.

## What the player will see

**_Make do_: the missing wheel has an empty place in the tray.** You said you fit things until they work, so a level that was only harder would feel like
more guessing. Here the tray has the outline of a wheel, with an empty cup under it, so you can see which way is closed before you start.

- The first level says _One wheel is missing. Find another way_. The others say nothing.
- Pressing the empty place says there is none.
- One wheel in the tray is no use, there is one answer, and it takes two wheels more than the obvious way.

**_As you like_: easy to solve, harder to solve well.** Most ways take four or five wheels, and the best takes two.

- When you solve it the long way the line says _Solved, but fewer would do it_. The clever way says _Solved, under par_, as now.
- Nothing stops you moving on: a long answer counts as solved.

Hints, and the gold at a dead end, work on both as they do everywhere.

## What I found by searching

| Question                              | Found                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| Are there ten with one wheel missing? | Yes: 23 properly different, from under a minute's search. At least 16 have room for a toy     |
| Is it always the same wheel?          | No: a small one in 8, a middle one in 8, a large one in 7                                     |
| Are there seven with a real choice?   | Nearly: 11 different, with 10 to 24 ways each. Only 6 have room for a toy, so I search longer |
| Are they unlike what is in the game?  | Yes. None is three quarters the same as a level there is, which is the rule we have now       |

All of the 23 and the 11 have a chain or a belt. None with wheels alone was different enough.

## The order of work

1. **The empty place in the tray,** and the new line for a long answer.
2. **The search,** run for longer, and the 17 levels chosen, ordered from few pieces to many, and given their machines.
3. **The checks,** all of them, and each new level played by touch at your phone's width.
4. **I send you a picture of the empty place and ask before anything goes live.**

**I stop and come back to you** if the empty place cannot be made out at your phone's width, or if I cannot find 17 that are good enough.

## The risks

- **How it feels is a guess until you play it.** If _Make do_ feels like something was taken away, and not like finding another way, the chapter comes out.
- **You liked the 17 that go.** They stay in the repo's history, and any you miss can come back.
- **Two of the machines may not fit the new plates.** Then they change places with a toy on another level.

**Out of scope:** new machines, two parts missing, a missing chain, the daily puzzle, and the trial pages.

## How it is built

- **What is missing** is `lost?: Size` on a tray of parts (`Tray` and `readTray` in `src/level.ts`), written `lacking(parts(…), size)` in
  `src/chapters/making.ts`. It is not in `sizes`, so the solver, the hints, the gold and the save need no change.
- **The tray:** `planTray` in `src/tray.ts` gives it a cell where that size has none, and one more cup that is never filled. `src/picture.ts` draws the outline
  from the wheel's own (`src/teeth.ts`). `src/drag.ts` refuses it, and `src/words.ts` says why. The two lines are made at load, as all are.
- **The levels gate** (`faults` in `scripts/levels.ts`) refuses a level with something missing unless it has one answer, and the shortest way with that wheel
  back takes two fewer; and a budget with under ten ways, with more than two at the fewest, or whose par is not one over the best.
- **The search** is `plans/rough/makedo-search.ts`, from the one I wrote for this: it lists trains by the job they do and puts a short and a long one on a
  plate. It reuses `answers` (`src/solve.ts`), `alike` and `finished` (`scripts/alike.ts`), `faults`, and `stand` (`src/stand.ts`) for the toy's room.
- **The chapters** are `src/chapters/liking.ts` and `src/chapters/makedo.ts`, in place of `small.ts` and `evenings.ts`, in `PARTS` (`src/levels.ts`).
- **Written again on purpose:** `src/answers.json`, the levels baseline, the download's figure, and the pictures of levels that change.
- **Who builds:** the tray and the gate's rules go to the `builder` agent, tests first. I choose the levels, read, check and commit, on a branch of its own.

## Edge cases

- The missing size as one the tray has some of, and as one it has none of; a tray with four sizes and a chain, at 270 across.
- The empty place pressed, dragged from and tapped, with a wheel in the hand and without; the tray after an undo, a clear and a hint.
- A budget solved at par, over it, under it, and at its limit; solved long, then changed to the short way, and back.
- A save left on a level that goes, one half done on a budget level whose plate is new, and a record from the old plate.

## Verification

- **Tests seen to fail first,** each checked by breaking the line it is for: `test/level.test.ts`, `tray.test.ts`, `drag.test.ts`, `words.test.ts`, `levels.test.ts`.
  The fuzzer presses the empty place, and a rule in `src/invariants.ts` holds that nothing of a missing size is ever on the plate beyond what the tray had.
- **A stage in `smoke/progress.spec.ts`,** and two pictures in `smoke/look.spec.ts`: the empty place, and the line after a long answer.
- **`npm run check` green,** `npm run fuzz -- --seeds 1-24` clean, and the boot, frame and download figures before and after.
- **All 17 played by touch** at 270 and 390 across, here first, and on the live page once Chris has said yes.

## What was built

- **The empty place** is the outline of the wheel in steel, engraved on the felt. Where the tray has others of that size it lies behind them, up and toward the
  middle, and all of it is seen once they are used. It can be made out at 270 across.
- **The seven** have from 10 to 30 ways each. The easiest is first, where nearly two tries in three at random solve it, and the hardest is last.
- **The ten** lose a small wheel twice, a middling one three times and a large one five times. **They take two wheels more than the obvious way on six of them, three
  on two and four on two**, where two was what was agreed: those with a longer way round are the ones least like each other, and the gate asks for two or more.
- **The gate caught a mistake of the search's.** Five plates had been slid to make room for a toy, and the obvious way then went off the edge, so there was nothing
  to miss. Each now stands where that way still goes on.
- **All of the machines are kept,** each on two levels six apart or more, and no level that stays has another. The horse and the sweets are a little smaller on the new
  plates. It was tried the other way first, with the horse on _Stuck fast_, and there it could never be seen going wrong.
- **The browser caught another.** The sweets had been geared to go twice as fast as they can slide, so that the last of each run went on the floor with the plate
  right. A machine keeps the pace it was made for, and `test/stage.test.ts` now runs every level's own, and not only plates of its own.
- **_Anything goes_** has a new plate with ten ways, from wheels alone. **_Opposite ways_ and _Any old how_** are ordinary levels: no plate of two dials, or with
  rusted wheels, was looked for, and each has the wheels its answer takes, or one more.
- **The bench's hint** is asked for on _As the crow flies_, which small wheels fill to its cap and do not solve, and which has 24 ways to look through. _Anything goes_
  has less to it than it had.
