# Clockwork: a puzzle for each day

State: agreed by Chris, 2026-12-30. Being built on `build/days`.

## Context

With _Make do_ live, everything in Chris's first design is in the game. Two of Chris's ideas are left:

- **"I rather like the idea of this being a 'daily puzzle' type of game."** It was parked with "Let's get the game working brilliantly first."
- **"Hundreds or even thousands of levels."** Two things have stood in its way: the machines come round too often, and no script can say how hard
  a level is.

**One a day gets past both.** There are 24 toys and machines and 12 that stop and start, so four weeks go by with none seen twice. And one puzzle on
its own needs no place in an order of difficulty.

**What Chris finds while playing comes first.** Anything wrong in the 156 levels is put right before this is begun. If the game is not there yet,
this waits.

## What you will see

- **A _Today_ button at the top of the list,** with the day in Roman figures and the puzzle's name. I sent a mock-up at your phone's width.
- **_Days before_ under it.** Any of the last four weeks can still be played. After that they go.
- **When you solve it** the line says _Solved. Another tomorrow_, and _Next_ opens the list.
- **Nothing to lose.** No streak, no countdown, no message. A missed day is only one you have not played.
- **It works with no network,** as the rest does, and everybody has the same puzzle on the same date. There is no server.

Each day of the week has its own sort, so you know what is coming:

| Day       | What it is                              | Where the first four come from |
| --------- | --------------------------------------- | ------------------------------ |
| Monday    | Wheels alone                            | New                            |
| Tuesday   | A chain                                 | Made already, at `?trial`      |
| Wednesday | A crossed belt                          | Made already, at `?trial`      |
| Thursday  | A drawing                               | New                            |
| Friday    | A machine that has to stop              | New                            |
| Saturday  | A wheel missing, or any wheels you like | New                            |
| Sunday    | The spring waits until you let it go    | Made already, `?trial=spring`  |

## The two trial pages close

You have not sent a tally for either, and playing 25 levels to fill one in is a chore. So their puzzles become days instead, and the old addresses
open the game.

**Sundays are the test of the waiting spring.** Nothing turns until you press _Let go_, so you work it out by looking. If you do not like it, it
comes out, code and all, and Sunday becomes something else.

## What I found

| Question                            | Found                                                                                                           |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Are there enough different puzzles? | Yes. One search of under two minutes gave 827, none more than three fifths the same as another or as any played |
| And ones that stop and start?       | Yes: 12 from a search of 40 seconds. Four are needed                                                            |
| How many are made already?          | 12 of the first 28, with 12 more for the weeks after                                                            |
| Does it fit in the download?        | Yes. A year is about 17 kB, and there are 35 kB left. Four weeks come to about what the trial pages give back   |
| Does the button fit your phone?     | Yes, at 270 across, with nothing cut off                                                                        |

## The order of work

1. **Whatever your play turns up.**
2. **The day, the button and the list,** tests first.
3. **The 16 new puzzles** chosen and given their machines, and all 28 named and put in their order.
4. **The checks,** all of them, and the 28 played by touch at your phone's width.
5. **I send you pictures and ask before anything goes live.**

**It has worked** if you open it on 10 of the first 14 days. You tell me, since the game sends nothing. If it has not, it comes out and the best of its
puzzles go in the list.

**After that,** I make four more weeks whenever you ask, and the days you liked best can join the main list. That is a way to hundreds of levels, each
one played first. If no more are made, the days go round again.

## The risks

- **The sorts are not a promise about how hard a day is.** Two rules for that have failed, and I am not trying a third.
- **A bad puzzle is all there is that day.** That is why each one is played through and looked at before it goes in.
- **A phone with the wrong date has the wrong day.** Nothing is lost by it.

**Out of scope:** a server, sharing a result, streaks, reminders, puzzles made on the phone, new machines, and playing by keyboard.

## How it is built

- **The day** is `src/days.ts`: from a local date to a day's number (`Date.UTC` of its year, month and date, so that clocks going forward change nothing), and
  from that to a plate, by the remainder of 28, counted from a Monday, so that a sort never slips off its weekday. It takes the date as an argument.
  `main.ts` alone reads the clock: at boot, as the list is opened, and as a hidden page comes back. A day that is open stays open past midnight.
- **The puzzles** are `src/days/days.json`, in the form of `src/trial/levels.json` with a name to each, read by what `contentOf`
  (`src/trial/content.ts`) does now. They are only ever added to at the end.
- **In the game** they are levels like any other, with an id by the day's number (`day-12`), so that hints, gold and undo need nothing. `Game`
  (`src/game.ts`) is told which there are, `next()` stops at the end of the main levels and on any day, and `main.ts` already opens the list where it does.
- **The save** has no new field: `solved` and `plates` are by id. `Progress` lets go of a `day-` that is over four weeks old, so that the save has its
  ceiling (`scripts/leaks.ts`). A save open on a day that has gone opens where any does whose level has gone.
- **The page:** the button and _Days before_ in `Page.list` (`src/page.ts`) and `index.html`, from the tiles there are; the figure over the plate is the day of
  the month, by `roman`; the new line in `src/words.ts`. `src/debug.ts` gains `day`, to read it and to set it.
- **The search** is `scripts/pool.ts` for Mondays, `plans/rough/stamp-search.ts` for Fridays and `makedo-search.ts` for Saturdays. `carriers`
  (`scripts/maker.ts`) and `stand` give each its machine, and `plans/rough/full-place.ts` places the drawings.
- **The levels gate** asks of a day what it asks of a level of its sort, and besides: the right sort for its weekday, no machine or drawing twice in any 28
  running, going round the end too, and none more than three quarters the same as another or as a level there is (`alike`).
- **What goes:** `src/trial`, `src/tally.ts`, and their tests and smoke tests, with both names added to `SETTLED` in `main.ts`. The plates and `scripts/felt.ts` are kept
  under `scripts/`, so that the tallies you did send can still be read.
- **The smoke tests** are given a fixed date in `start` (`smoke/game.ts`), or the pictures of the list would change every day.
- **Who builds:** the day, the page and the gate go to the `builder` agent. I choose, dress, name, read, check and commit, on a branch of its own.

## Edge cases

- Midnight with the list open, with a wheel in the hand, and with the day half done; the page hidden for a week.
- The clock put back, put forward by a year, and before the first day; clocks changing; New Year; 29 February.
- The first week, with few days before it or none; the 29th day, which has the first plate again and is not solved.
- A day solved, then changed; a budget day under par; a waiting Sunday, right and loaded again; _Next_ on a day, and on the last main level.
- An old save; one from before this with a trial's address; no network; the list at 270 across with all solved and none.

## Verification

- **Tests seen to fail first,** each checked by breaking its line: `test/days.test.ts` (dates, the round, the sorts), and `game`, `progress`, `words`, `levels` and `leaks`.
  The fuzzer plays days and crosses midnight, and a save with days in it goes into `test/saves/`.
- **A stage in `smoke/progress.spec.ts`** that solves today's, moves the clock on a day and finds another; and pictures of the list and of a day at phone width.
- **`npm run check` green,** `npm run fuzz -- --seeds 1-24` clean, and the boot, frame and download figures before and after.
- **All 28 played by touch** at 270 and 390 across, here first, and on the live page once Chris has said yes.

## What was built

- **Three of the first choices were changed.** The carousel's shaft came out past its window on the plate it was first given, which a test that every level is asked now
  asks of the days as well, so it and the music box changed plates. The horse, on a tray that has lost a wheel, had pushed the obvious way off the edge of the plate, and
  the fish has that day. One name was a level's already.
- **A clock put back loses nothing.** At first what was kept of any day not shown was let go, so that a phone with its date wrong for one evening would have lost the newer
  ones. Only the days before those shown go.
- **What a toy, a machine or a drawing is asked** was written in the tests of the main levels alone. It is in `test/held.ts` now, and both are asked it.
- **What the trial pages kept** on a phone is left there and read by nothing.
- **A chain that was alone on a plate could not be cleared,** on any level, since the button for it counted wheels alone. A Sunday's test came upon it, and it is put right.
- **The tools of the trials are under `scripts/`:** `tried.ts` reads the plates and `tally.ts` the tallies. The ones Chris sent read word for word as they did.
