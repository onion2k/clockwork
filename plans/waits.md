# Clockwork: five levels where the spring waits

State: agreed by Chris, 2026-12-27; built, and at `?trial=spring`, and waiting to be played.

## Context

After playing the zen gardens Chris said: "I don't look at the pattern at all. I just fit the cogs and chains until they work." And of a garden
where every pattern counts: "I'm not sure I want to lean into the guesswork like that."

The game invites guessing. The spring always runs, so trying costs nothing, and speed is hard to judge without numbers. Direction can be
worked out by eye: teeth turn the next wheel the other way, a chain keeps the way, and a crossed belt turns it round. So here are five small
levels where the only question is **which way will the blue wheel turn**, and nothing moves until the player lets the spring go.

**Chris chose, 2026-12-27:** they have a page of their own, which counts first tries. The 20 gold levels and their tally stay as they are.

## What the player will see

- **Everything is still.** A red arrow shows which way the spring will turn its wheel, and a blue one which way the blue wheel should go. Both
  stay bright for as long as the spring waits. The wheels in between have no arrows here, since those would do the working out.
- **The line** says _Turn the blue wheel the way its arrow points_.
- **A _Let go_ button** is in the middle under the tray, where _Next_ comes later. It is grey while the plate is bare.
- **Right:** _Solved_. The machine starts, and _Next_ appears, as now.
- **Wrong:** the blue wheel turns the wrong way for 3 seconds and the line says so. Then the spring stops by itself, with everything still on
  the plate. If nothing reaches the blue wheel the line says that, and a jam says _Locked_.
- **Touching anything** stops the spring at once.
- **Hint, Undo and Clear** work as now, and tries are not limited. There is no gold on these five: a wrong go says what was wrong.
- A plate that is right is not solved, and nothing gives it away, until the spring is let go.

## What was measured for this

| Question                                       | Found                                                                                               |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Are there plates where only direction matters? | Yes: about 6,000 in 25 seconds on four cores                                                        |
| Can a guess be made to fail?                   | Yes: on about 2,000 of those, at most one way in four of reaching the blue wheel is right           |
| Is there a trick to learn instead of looking?  | With the blue wheel on the lower tier, yes: the chain straight to it was wrong on all 718 looked at |
| And with it on the upper tier?                 | No: chains and belts both come both ways round, and on 28 of 401 the shortest way is right          |
| Do the machines fit?                           | Six kinds do: the smiths, the cakes, the boat, the sweets, the horse and the bears                  |

Nearly all of them need a chain or a belt. With teeth alone a plate mostly turns the blue wheel one way, whatever is done.

## The five

| #   | Loop         | The blue wheel should go | The shortest way there |
| --- | ------------ | ------------------------ | ---------------------- |
| 1   | chain        | the other way            | wrong                  |
| 2   | crossed belt | the same way             | wrong                  |
| 3   | chain        | the same way             | wrong                  |
| 4   | crossed belt | the same way             | right                  |
| 5   | crossed belt | the other way            | wrong                  |

- "The same way" is the way the spring's wheel goes. The mix is there so that no habit gets a player through: not "the obvious one is wrong",
  and not "a belt means the other way".
- Each has exactly one right way, at least five ways in all, and takes three to five pieces. The first is the smallest.
- Each has a different machine, from those there are.

## The parts

1. **The rule.** `waits` on `Level` in `src/level.ts`, and false where it is not written, so that every level there is stays as it was. In
   `src/game.ts`: `run()` lets the spring go, `step` stops it after 3 seconds unless the plate is right, and anything that changes the plate
   stops it. Until it runs nothing is solved, locked, gold or recorded. The save has no new field: a level always opens with its spring waiting.
2. **What is shown.** The lines in `src/words.ts`; the two arrows in `src/clue.ts`; the button in `index.html` and `src/page.ts`; wired in
   `src/main.ts`; `run` and whether it waits in `src/debug.ts`. The fuzzer and the autopilot learn to let go.
3. **The levels gate** (`scripts/levels.ts`): on a level that waits, every way of reaching the blue wheel gives the right speed one way or
   the other; one way is right; there are at least five; and at most a quarter of them are right. The search I measured with becomes
   `scripts/ways.ts`, with tests.
4. **The levels.** Made by `npm run make -- --spring` into `src/trial/spring.json`, with machines put on by `carriers` in `scripts/maker.ts`,
   and none like another or like any level played (`scripts/alike.ts`).
5. **The page and the count.** `?trial=spring` opens them, with a save and a tally of their own; `?trial` is untouched. `src/tally.ts` counts
   how often the spring was let go, up to the first time the level is solved, and `scripts/felt.ts` reads it.

## What will count as working

Said now, before anything is played. **At least 4 of the 5 are right the first time the spring is let go, with no hint.**

| If the player...                                  | It would pass  |
| ------------------------------------------------- | -------------- |
| guesses                                           | 2 times in 100 |
| does as well as Chris did on the trial (21 of 38) | 1 time in 4    |
| looks, and is right 4 times in 5                  | 3 times in 4   |

Five levels are few, so **your word counts for more**: did you look at the arrow before you let go, and did you like it?

- **It passes and you like it:** I plan the next step, where speed comes back in as something to work out.
- **It fails:** the waiting spring is taken out. I stop trying to make you look, and treat the fitting as the game.
- **You miss seeing the cogs move as you place them:** it is taken out, whatever the count says.

## Order, and what agreeing this allows

1. Parts 1 to 3 and 5, tests first, by the `builder` agent on a branch. I read it, run the checks and commit it.
2. I make the five, and look at each at the phone's size: bare, wrong, jammed and right.
3. You are sent pictures. I carry on without waiting, unless you say here that you want to see them first.
4. **When every check passes, it is merged and pushed. That puts the five live at `?trial=spring`, and nowhere in the main game.** The site and
   the code are public. That is the only thing this lets me publish.
5. You play the five and send the tally with the button in the list, as before.

**Out of scope:** speed as part of the question; two blue wheels; a waiting spring on any level of the main game or the gold trial; a lever
drawn on the plate; new sounds; new machines; any change to the zen gardens.

## Verification

- Tests first, seen failing: `waits` read, refused and defaulted; let go with the plate bare, right, wrong, jammed and not reaching; the 3
  seconds; a wheel picked up, put back, undone, cleared or hinted while it runs; a right plate reloaded before it is let go, and after; the
  record made only then; every line; the two arrows and no others; the button; the tally's count, and the old tallies read as before.
- In `src/invariants.ts` for the fuzzer: on such a level nothing turns, is solved, locked or gold while the spring waits.
- The gate seen to refuse a level with too few ways, with too many right, with two speeds, and with two answers.
- `npm run check`, with fuzz seeds 1-24 on the game and on both trials, and the mutation gate on each file touched.
- New pictures of one level waiting, wrong and right, on a phone and wide. None of the old ones may move.
- The download will grow a little, and is written again through `/gate-moved` with by how much. Boot and frame should not move.
- All five solved by touch at 270x600, a wrong go first, and again by script on the live site. Nobody will have played them on a real phone
  until you do.

## What building it settled

- **The five as they are.** "Luck" is how often fitting pieces at random, until something reaches the blue wheel, has it right the first
  time. By luck alone four of the five come right less than once in a thousand plays, where the plan reckoned on two in a hundred.

| #   | Machine    | Loop         | The way there                             | Ways | Pieces | Luck      |
| --- | ---------- | ------------ | ----------------------------------------- | ---- | ------ | --------- |
| 1   | the trains | chain        | teeth, then up its shaft, then the chain  | 11   | 3      | 7 in 100  |
| 2   | the cakes  | crossed belt | teeth all the way, and the belt left over | 6    | 3      | 16 in 100 |
| 3   | the smiths | chain        | teeth twice, up the shaft, the chain      | 12   | 4      | 3 in 100  |
| 4   | the sweets | crossed belt | the belt, up its shaft, then teeth        | 5    | 3      | 39 in 100 |
| 5   | the boat   | crossed belt | the belt, up its shaft, then teeth twice  | 6    | 4      | 6 in 100  |

- **The fourth is the one luck is good at,** because there the shortest way is the right one, which is what it is there for. There
  is one with the smiths that luck has 22 times in 100, and to use it the third would have had to be a worse one.
- **The blue wheel is on the upper tier but for the second,** for the reason that was measured: on the lower one the loop straight to it is
  always wrong. The second gets by with its belt left in the tray.
- **The search is `plans/rough/waits-search.ts`,** and not `npm run make -- --spring` as was planned. It goes by the clock and not only by a
  seed, and it is for five levels that may yet be taken out. If they stay, and more are wanted, it is to be made part of `make`.
- **What does not stop the spring:** something that is refused, the list opened, and the mute. What does is anything that is taken hold of,
  in the tray too, for that is a player who has seen enough.
- **The arrows stand still while the spring waits.** Elsewhere they are always going round, and here nothing is to.
- **One lying the wrong way is offered the other tier, as anywhere,** by _Tap it to move it up_, whether or not the plate is right: it is
  said of what would fit, and gives nothing away.
