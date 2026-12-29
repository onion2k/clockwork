# Clockwork: a full set, 72 of each

State: agreed by Chris and built, 2026-12-28. What each stage came to is under _What was built_.

## Context

The five stamp levels are live in the main game. Chris then asked for "a full set for the game", and settled its shape:

- **"Equal number of each type.** That can be made by switching some of the toy levels to drawings. Then expand on the partial cog levels to
  make them up to match the others."
- **New levels go straight in,** and Chris says which to take out.

## What you will get

| Type           | Now | After   | How                                              |
| -------------- | --- | ------- | ------------------------------------------------ |
| Toys           | 132 | **72**  | 60 of them become drawings                       |
| Drawings       | 9   | **72**  | those 60, and three new ones                     |
| Stop and start | 5   | **72**  | 67 new partial cog levels, with ten new machines |
| The game       | 146 | **216** | three parts in the list, each numbered from I    |

- **No toy or machine is lost.** Each stays on two to four levels, where most are on six now, so they repeat about half as often.
- **What you have solved stays solved,** on the levels that are switched too.

## What I found by counting

| Question                                                   | Found                                                                              |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Can the toy levels take a drawing?                         | Yes. The board fitted all eight one-dial levels I tried. Two-dial levels stay toys |
| Do their puzzles fill the plate, as you asked of drawings? | 35 do. The other 25 need a roomier plate for the same puzzle                       |
| Are there 63 more drawings that look different?            | Not of one sort: only about 30 round patterns do at your phone's size              |
| Are there 67 more partial cog puzzles?                     | Yes: 89 properly different, but only with the machine **beside** the plate         |
| And with it in a window, like the stamp?                   | Too few: 45, and 40 of those begin with the same move                              |
| Could the partial cog do drawings instead?                 | **No.** A full cog draws nearly the same picture, so it would have no reason again |

## Drawings: 63 more

- **About 28 round beds of sand and 12 long ones,** each with a pattern of its own.
- **About 23 chalk line pictures,** like the cat: five are drawn already and unused (boat, fish, key, snail, bird), and 18 are new.
- **Never more than three running** on the same sort. All keep their arrows and their pattern: no more zen gardens.
- **Which toys switch:** none from _Wheels_, the first chapter, and most from the five chapters of made levels.

## Stop and start: 67 more

Each machine does something that needs your half to stand still, and a full cog visibly spoils it.

| Machine           | The spring works        | Your cog moves  | With a full cog                 |
| ----------------- | ----------------------- | --------------- | ------------------------------- |
| The stamp (there) | the sugar sifter        | biscuits        | smeared stars                   |
| **Picture show**  | the lamp's shutter      | a strip of film | the picture is a blur           |
| Hen and egg box   | a hen, laying           | the egg box     | broken eggs                     |
| Milk bottles      | the tap                 | the bottles     | milk all over the belt          |
| Sewing machine    | the needle              | the cloth       | puckered, crooked stitches      |
| Bread knife       | the knife               | the loaf        | torn, slanted slices            |
| Big wheel         | a gate for the riders   | the wheel       | riders left behind, seats empty |
| Station           | the platform gate       | the train       | it goes by, and nobody gets on  |
| Lift              | the doors on each floor | the lift        | doors open on an empty shaft    |
| Ducks crossing    | carts going by          | the ducks       | ducks bumped back to the kerb   |
| Heron             | the heron's beak        | fish going by   | it comes up with nothing        |

- **Picture show gets 12 levels, with a different little film on each.** The rest get six at most, as now.
- **They stand on a board beside the plate,** as the drawings do. On your phone the button shows the last thing made, spoilt or not, so you can
  see it from the plate.
- **It gets an easy beginning,** which it lacks now: there are puzzles of two and three pieces to open with.
- **The line under the plate** hints as it does for the stamp. No figures, and no ticking noise.

## The order of work

1. **The switch.** Three parts in the list, 60 toys made drawings, three new ones. This goes live by itself.
2. **Sketches, while that is built.** All ten machines moving, right beside wrong. **I wait for your yes before I build any.** Drop or swap what
   you like.
3. **Picture show, hen and bottles,** with 19 levels: _Stop and start_ has 24. Live.
4. **Four more machines,** and six more films: 54. Live.
5. **The last three:** 72. Live.

**Agreeing to this also lets me** merge each of those four stages and push it live once every check passes. The plan, the pictures and the
search scripts become public with them.

**I stop and come back to you** if a machine cannot be read at 270 across, if fewer than 72 drawings look different, or if the download would
pass its limit.

## The risks

- **The download is tight.** It is 333 kB of 410 now, and this adds 50 to 60, going by what the stamp cost.
- **How hard each is remains a guess.** Two formulas failed, so chapters go from few pieces to many, and wheels alone before chains and belts.
- **You have said you do not look at the pattern** while you play. A third of the game will now be drawings. Say so if that is too many once
  the first stage is live, and I put back as many toys as you like: how each level was is kept in the repo's history.

**Out of scope:** new pieces; the chapter with the obvious part missing; a daily puzzle; hundreds more. `?trial` and `?trial=spring` stay until
you have played them. `?trial=step` and `?trial=stamp` will open the game itself.

## How it is built

- **The list:** a third part in `PARTS` (`src/levels.ts`), its button in `index.html` and `src/page.ts` at 270 across. `placing`, _Next_ and the
  save go by id and need no change. The five made chapters fold together as they empty.
- **The switch:** the level's `toy` or `rig` is replaced by a `slate`, `roll` or `draughtsman` with `easel: true` and `guide` pressed, by
  `plans/rough/easel-place.ts`. Roomier plates come from `plans/rough/larger-search.ts`, with the same tray and speeds. New pictures are lines in
  `src/pictures.ts` and `PICTURES` in `src/level.ts`. `misdrawn` and `inTheWay` already hold them.
- **The machines:** the timing in `src/stamp.ts` (what stands, what is spoilt, how it comes right) is made common to all that stop and start, and
  each is its own file in `src/machines`, put on with `boards.ts`. `Boxed` in `src/level.ts` gains `easel`, and `onEasel`, `seat.ts`, `rigs.ts` and
  `src/little.ts` learn that a box may be on one.
- **The levels:** from `plans/rough/stamp-search.ts` with no window asked for, no two alike by more than half (`scripts/alike.ts`). `needless` in
  `scripts/levels.ts` is asked of every such machine: a train of full cogs must run it, and spoil it.
- **Who builds:** the well-specified parts go to the `builder` agent, tests first; I read, check and commit.
- **The checks first:** it was thought that tests in `test/` which walk every level would have to move to the levels gate. They have not: the unit
  tests are quicker than they were at 141 levels, and the site's own check has time to spare.

## What was built

**Stage 1, the switch.** Sixty toys became drawings, and three levels are new: _Blank page_, _Second thoughts_ and _Idle hands_. There are 72 toys, 72
drawings and five that stop and start.

- 28 round beds, 12 long ones and 23 chalk pictures. A swan was drawn and left out, since it could be taken for the duck.
- The drawings are in chapters of their own: _Doodles_, _Clean slate_, _Steady hand_, _Flourishes_, _Fine lines_ and _Finishing touches_, between the
  first drawings and the gardens. _Steady_, _Fiddly_ and _Midnight_ are gone from the toys, and what was left of them is in _Small jobs_ and
  _Long evenings_.
- A picture is kept in whole hundredths, one after another, so that eighteen more of them are a small thing to download.
- Drawing by hand found six pictures that a wheel turned backwards drew nearly right. Each begins elsewhere along its line now, or goes at another pace.
- A lantern in the middle of a bed stood up through the face of the board where it was wide. It is never wider than 3.6 now.

**Stage 2, the sketches.** All ten were sketched moving, right beside wrong, and Chris had all ten: "All ten."

**Stage 3, the picture show, the hen and the milk bottles.** _Stop and start_ has 24 levels, in four chapters: _The picture show_ with wheels alone and a
film to each level (a flower, a balloon, a snowman, a horse, a rocket and a frog), _The hen_ with chains, _The milk round_ with belts, and _The stamp_, which has one
more, _Sugar rush_. It begins with a puzzle of two pieces now.

- 95 puzzles were found that are usable and no two of them more than half alike, and these are 18 of them.
- What the row stood on ran out past the edge of the board, so that blue was seen in the dark beside it. A row is put together out of short pieces now, and
  a thing is let go of as its last side goes behind the box.
- A smear came out over the curtains, where a film had many shapes to a picture. The walls beside the screen are over all of it now.
- The first two pictures of the frog were all but the same. It crouches in the second.
- The download is 350,763 bytes, 14,391 more, of 409,600.

**Stage 4, a sewing room, a bread knife, a big wheel and a station, and six more films.** _Stop and start_ has 54 levels, in nine chapters. The new ones are _The
sewing room_ with a chain, _The bread knife_ with a belt, _The big wheel_ with wheels alone, _The late show_ (a rabbit, a fish, a butterfly, a penguin, a whale
and a castle) and _The station_ with all three.

- On the wheel and the train nothing is made: somebody gets on, or nobody does. Who waits, and who is on, is counted by the rules of the machine and not by its picture.
- Three of the thirty that were chosen could be turned by whole wheels only the wrong way, so that a player would have put them right for that and never seen why
  the row should stop. The levels gate had asked only that whole wheels move it. It asks that they move it the way it should go now, and the three were changed.
- The five chapters behind the stamp bring in a machine and no piece, so they are not as easy to begin with as those before it. Each goes from few pieces to more.
- Six cups for one size of wheel stood closer in the tray than they may, on _Sliced bread_. They stand a little to the side now.
- The same rabbit got off the big wheel as it waited to get on. There are eight sorts of animal now, where there were six.
- A whole wheel that goes as fast as the right one left a sliver of a stitch on the next, as short as a clean one. The needle and the knife come down a little sooner on
  a row that never waits, so that a stroke is all on one thing.
- The download is 363,826 bytes, 13,063 more, of 409,600.

**Stage 5, a lift, a duck crossing and a heron.** _Stop and start_ has 72 levels, in twelve chapters, and there are 72 of each. _The lift_ is wheels alone until its
last, _The duck crossing_ has belts, and _The heron_ has both belts and chains, with seven pieces to each of its last four.

- Ducks who waited twice as often as they should were all over the road between two carts, so that a wheel which was wrong looked right. A cart comes while they are
  part of the way over now, wherever the train before that left them, and one is bumped.
- The lift was called that in the code too, and so was what is heard of a wheel that comes off: one was heard for the other. It is a hoist there.
- Its gate drew back by less than whoever went through it. The crank is where it draws all of it.
- The download is 371,501 bytes, 7,675 more, of 409,600. It was 333,138 before the first of the stages.

## Edge cases

- A save with a switched level open, half done, or solved; a plate from before in a level that has a roomier one.
- _Next_ from the last of one part to the first of the next. The list at 270 with three parts, all solved and none.
- Each machine: what `CLAUDE.md` asks of a stamp (a lock, a lift in the middle of a jump, right to wrong and back, found solved, less motion).
- The button's small picture before anything has been made, and as another level is opened.

## Verification

- **Tests seen to fail first,** each checked by breaking the line it is for: the parts are equal; each toy on two to four levels; no drawing used
  twice; each machine spoilt by every full train and clean for ten turns once right.
- **Looked at by me at 270 and 390 across:** every drawing finished, and every machine right and wrong. You are sent a sheet of them, with no plate shown.
- **Played by touch in the browser:** every new or changed level of the stage, first here and then on the live page.
- **`npm run check` green** and `npm run fuzz -- --seeds 1-24` clean at each stage, with the download, boot and frame figures before and after.
