# Clockwork: a chapter of each, "There and back" and "Taking turns"

State: agreed by Chris, 2026-12-30. The room in the download is made, and _There and back_ is live, with the six chalk drawings out. _Taking turns_ is built, with the eight sand drawings out and the trial page closed, and is not live until Chris says so. _Nanny and Billy_ has penguins on it and is _Thin ice_.

## Context

The dog and the goats are live at `?trial=shift`, five levels each. Asked which you want more of, you said **"More of both"**. This is a chapter of each in the
main game, and what goes to make room for them.

Two things you have said before shape it. Machines that repeat too much put you off, so neither chapter is one machine over and over. And you like more
proper machines better than simpler ones, so there are five new ones.

## What you will get

| Chapter            | Where                                  | Levels | Machines, each on two levels                     | Puzzles you have not seen |
| ------------------ | -------------------------------------- | ------ | ------------------------------------------------ | ------------------------- |
| **There and back** | Toys, after _Two at once_              | 6      | the dog, **a mole**, **a bear**                  | 1                         |
| **Taking turns**   | Stop and start, after _The late shift_ | 8      | the goats, **waiters**, **robins**, **penguins** | 4                         |

**14 levels come in and 14 drawings go, so the game stays at 162.** The same machine is never on two levels running.

**There and back can never be longer than this.** I searched again with new seeds and got the same 27 plates. Only six are different enough from each
other and still leave room for the window, and you have played five of them. The goats have plates to spare if you want more later.

### There and back: he goes out, and the same cogs have to bring him home

All three run in the window at the foot of the plate, and push the same red bar at each end.

| Who          | When it is right                                            | When blue only goes one way                      |
| ------------ | ----------------------------------------------------------- | ------------------------------------------------ |
| **The dog**  | As now                                                      | As now                                           |
| **The mole** | Along his tunnel, pulls a carrot down by its root, and home | He digs on the spot, and earth lands on his head |
| **The bear** | Tiptoes to a hive, and is chased home with the honey        | He is stuck at the hive as the bees come out     |

### Taking turns: two partial cogs, and one place that holds one

All four stand beside the plate, as the goats do.

| Who              | When it is right                                                    | When both go at once                                                 |
| ---------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **The goats**    | As now                                                              | As now                                                               |
| **The waiters**  | One comes out of a swing door with dinner, one goes in with empties | The door hits them both, and a hungry diner watches the plates go up |
| **The robins**   | Each flies in and feeds the chick in turn                           | They bump heads, the worm falls, and the chick shouts                |
| **The penguins** | One dives into a hole in the ice, one pops out with a fish          | They stick in the hole, nose to nose                                 |

If you would swap any of these, say so when you answer. Two spare ideas are two cats at one saucer, and the little man and woman of a weather house.

### Which goat plates

Only nine of the plates let both goats run on full cogs, and that is when you see them meet and know why they have to wait. So the chapter is _After you_, which
teaches it, and seven of those nine: _Nanny and Billy_, _No room for two_, _The high pass_ and four new ones. **_Never on a Sunday_ is left out,** because one goat
always stands still in it until you use a partial cog.

## What goes: 14 drawings

Drawings are 72 of the 162 levels, more than any other part. These 14 are among the 21 that I have no _Good_ from you for, leaving out the ones that teach and
the gardens. They are six of the chalk ones, since you like sand better, and the eight sand ones most like another level or simplest.

- **Chalk:** _Cross purposes_, _Short cut_, _Full tilt_, _Round the houses_, _Second thoughts_, _Odd one out_
- **Sand:** _In the way_, _Low road_, _Twist_, _Change of heart_, _Three of a kind_, _Crooked mile_, _Far and wide_, _Night shift_

_Doodles_ and _Clean slate_ become one chapter of 12. **If one of these is a favourite, tell me and I will take another.** Levels you have solved stay solved, though the
numbers of some will change.

## Making room in the download

There are 8 KB left of the 400 KB the game may be, and five machines need 15 to 25.

**The shaders are sent with all the notes written in them, and taking those out saves about 21 KB.** Nothing you see or play changes. That leaves about 29 KB, so
the limit stays where it is. I will hold every picture to the pixel before and after to prove it.

## The order of work

1. **The room in the download,** by itself.
2. **There and back:** the mole, the bear, the six levels, and six of the drawings out.
3. **I send you pictures of each machine, right and wrong, and ask before it goes live.** You can play it while I build the rest.
4. **Taking turns:** the waiters, the robins, the penguins, the eight levels, and the other eight drawings out. The same pictures and the same question.
5. **The trial page closes** when the second is live, and its address opens the game. It has a save of its own, so the levels you solved there will be unsolved in the game.

**I stop and come back to you** if a machine cannot be made out at your phone's width, about 270 across; if the download would pass 400 KB; or if the sixth
plate of _There and back_ is not as good as the five, when the chapter would be five.

## The risks

- **You will know most of the puzzles in _There and back_.** Five of its six are the trial's, three of them with a new machine.
- **Four machines share one idea.** If the waiters and the penguins feel like goats in other clothes, more machines have not cured the repeating. You will see that from the
  first new one, so I build the waiters first and send you that picture before the other two.
- **I do not know what bothered you in the ten.** If the quarter turn is a chore, or it was not clear that you can tap the red cog, tell me now: every new
  machine would copy it.

**Agreeing to this lets me** build on branches of their own and commit there. I ask you before anything is merged, pushed or live.

**Out of scope:** more than 14 levels, the daily puzzle, any other change to the levels that stay, a new limit for the download, and the grass and drifting dust in the drawing engine. Clockwork uses
neither, and taking them out would save another 13 KB, but other games share that engine.

## How it is built

This plan goes in as `plans/chapters.md`. Machines are drawn by me; the parts that are rules and data go to the `builder` agent, tests first.

**1. Room** (`build/room`)

- A plugin in `scripts/shaders.ts`, used by `vite.config.ts` for a build only. It finds template literals that are WGSL by the bundler's own parser, never by a pattern over the code, and takes out line
  notes, block notes and indents. `test/shaders.test.ts` holds that code, strings and `${}` are untouched.
- Measured on the live build: 400,995 bytes to about 379,300. The baseline is written again through `/gate-moved`.

**2. There and back** (`build/there-and-back`)

- **Who runs is a word in the plan,** as a trio's bill is: `FetchPlan.who`, one of `RUNNERS = ['dog', 'mole', 'bear']` in `src/level.ts`, read by `readFetch`. `src/shuttle.ts` and every rule of the
  wheel that changes over stay as they are.
- `src/machines/fetch.ts` is split: the window, the band, the gate and its rod go to `src/machines/errand.ts`, and `fetch.ts`, `mole.ts` and `bear.ts` each draw one of them. `src/rigs.ts` chooses by a
  table, as `HALTING` and `KEEPING` do. `src/fetch.ts` keeps the stick; the carrot, and the honey with its bees, get the same few states beside it.
- **The levels** are a new `src/chapters/errands.ts`, written with a word for it in `making.ts`. The order is dog, mole, bear, dog, mole, bear, from four pieces to eight. The sixth plate is one of four that the
  search found and `seat` accepts, in 38 to 49 places each.

**3. Taking turns** (`build/taking-turns`)

- `TURNERS = ['bridge', 'door', 'nest', 'icehole']` in `src/level.ts`, with `isTurner` in place of each `plan.kind === 'bridge'` (`seat.ts`, `rigs.ts`, `rig.ts`, `level.ts`). `src/bridge.ts` stays as when each
  goes, who meets whom and how they come into step, with what differs in a table, as `WAYS` is in `src/halts.ts`.
- One file each: `src/machines/door.ts`, `nest.ts`, `icehole.ts`, held to the five points in `plans/carved.md`, to 40,000 triangles, and to a small picture for the button in `src/latest.ts`, beside `crossing()`.
- **The levels** are a new `src/chapters/turns.ts`. The order is goats, waiters, robins, penguins, and the same again. The levels gate gains the rule the plates are chosen by: whole wheels alone can have both going at
  once, on every level but the first.

**4. The cuts and the page**

- The 14 leave `src/chapters/doodles.ts`, `clean.ts`, `flourishes.ts` and `fine.ts`. Only the table of names in `test/levels.test.ts` has them. Toys go from 54 to 60, drawings from 72 to 58, and Stop and start from 36 to 44.
- `src/trial` goes with step 5, and its plates are kept as `scripts/trial-shift.json`, as those before it were. The ten keep their ids. `CLAUDE.md`, the README and `plans/shifting.md` are brought up to date.

## Edge cases

- **For each new runner,** all that `CLAUDE.md` asks of the dog: a plate changed in the middle of a run and with the carrot or the honey in hand; pressed against an end; opened solved, at home; turned about
  half way by a tap; less motion asked for, where no bee flies.
- **For each new pair,** all that it asks of the goats: one right and the other bare; both going back; both stuck as the plate comes right; one half way as the train changes or locks; the button before anybody has gone.
- **The saves:** one that is open at a drawing that has gone; one with a gone drawing solved; one in the new shape in `test/saves/`.
- **The list** at 270 across with the new chapters open, and the last numbers of each part.

## Verification

- **Tests seen to fail first,** and each checked by breaking the line it is for.
- **`npm run check` green,** with its slow parts run side by side where they do not disturb each other; `npm run fuzz -- --seeds 1-24` and `-- --stop` clean, with `-- --shift` until the trial closes and the same rules held in the main game after.
- **One gate is red already on this machine:** `bench` reads the fullest level 18 to 23% slower on the old code too. I will compare old and new side by side and leave its baseline alone.
- **Room:** the picture tests run on the development page, which this change does not touch, so they would prove nothing. I run the same scenes on the built page, with the notes in and with them out,
  and every one has to be the same to the pixel before any machine is added.
- **Seen headless:** each machine right and wrong in `smoke/look.spec.ts`, and all 14 levels played by touch at 270 and 390 across.
- **The figures** for boot, frame and download before and after each step. No answer or odds of a level that stays may move.
- **What will count as working:** after each chapter goes live, I ask whether it still feels like one machine over and over.
