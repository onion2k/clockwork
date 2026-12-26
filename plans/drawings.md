# Clockwork: every level a drawing

State: agreed by Chris, 2026-12-26, for parts 1 and 2. Both are built, and go live by Chris's word of the same day. The
draughtsman was a moving sketch first, `plans/rough/draughtsman.html` ("Build it"), and has not been played yet. `plans/chalk.md`
is the trial that all of this follows.

## Why

Six machines over fifty-four levels come round too often, and fifteen older levels have a toy that has little to do with
the puzzle. A drawing is the player's own speed made visible, and there can be a different one for every level.
Chris asked for the five trial levels, and then for the rest to be planned around drawings.

**Out of scope:** the endgame, a daily puzzle, the stepper, a drawing the player makes freely, speeds in figures.

## What there will be

Seventy-four levels, in the five chapters there are now:

| Levels | What they are                                                                               |
| ------ | ------------------------------------------------------------------------------------------- |
| 41     | today's puzzle, just as it is solved now, with a drawing in place of its machine            |
| 16     | a new puzzle with a drawing, where today's has no room for one: the 15 toys and one railway |
| 12     | today's puzzle with its machine kept: each of the six machines twice, spread out            |
| 5      | the trial levels, moved into the chapters whose parts they use                              |

- **The chapters keep their order and what each brings in.** First flower opens the game, Widdershins and Garland go
  to The chain, Full bloom and Snowflake to The crossing. The Chalk chapter goes.
- **The toys go,** and their code with them.
- **What a player has solved is kept** on the 53 puzzles that stay.

## Three machines that draw

1. **The slate,** as in the trial: most of the levels.
2. **The rolling cloth,** as in Garland: about ten.
3. **The draughtsman,** new: about fifteen. Two cams under the plate each push an arm. The spring's cam moves the chalk
   from side to side, and the player's moves it up and down. Only together do they draw a picture in one line: a fish, a boat,
   a cat, a key. When the player's stands still, the chalk draws a straight line.

Two arms holding one chalk were tried and dropped: right and wrong are both a scribble.

## What keeps them from being all alike

- No two levels have the same drawing.
- Never more than three levels running on the same drawing machine.
- One of the twelve kept machines about every six levels.
- Two chalks, and two last wheels, come in later chapters.

## A wrong wheel has to look wrong

This was measured on 24 slate drawings, 8 line pictures and the trial's own, as the share of a wrong drawing that lies on the
right one, and of the right that lies under the wrong, whichever is less.

- **Line pictures are clear, where they are not the same over and under their middle.** From one place to begin, the mistake
  that looks most like the right one covers 25% to 58%. But a wheel is put on at any moment, and from the worst of those a
  backwards one makes 94% of a fish lying level and 83% of a key. Tilted they come to 70% and 68%; the boat and the cat are
  73%. Those two are changed a little more, or go where no wheel can turn backwards.
- **Open flowers are clear,** at 30% to 60%.
- **Thick rosettes are not,** at 80% to 92%. Full bloom (86%) and Snowflake's yellow chalk (85%) were two of these.

So the levels gate gets a rule: for every speed a player can make on that plate, a wrong drawing covers no more than 70%.
Full bloom and Snowflake have more open drawings for it: 64% is the most a wrong wheel makes of any of
the five.

## Room on the plate

- With the spring's chain going to the middle of the slate, as in the trial, 20 of the 69 puzzles can have one. **With a small
  cog turning the slate by its rim, 47 can.** So the slate gets teeth round its edge and is driven there.
- The smallest slate in the trial is 46% of the plate across. 18 of the 47 have room only for less, down to 41%. Those get
  the simplest drawings, and are looked at on a phone's width before they are kept.

## The list

A solved level shows its finished drawing in the list, and one not solved an empty slate. So the list fills up with what the
player has drawn. The pictures are made from the same sums as the chalk, and add next to nothing to the download.

## Parts

Each is built on a branch, checked, and playable on this Mac before the next begins. Nothing is pushed until Chris says so.

- [x] **0. Chris plays the five.** The flower was "fantastic". The chalk "could be more refined and delicate, and the light brown
      hint at what's expected could be much less obvious": both done with part 1. Four were played and solved; Garland was not.
- [x] **1. The slate driven by its rim, and the rule for wrong drawings.** The gaps the mutation gate finds in `drawing.ts` and
      `seat.ts` are closed first. _Check:_ the five still play; Full bloom as it is now is refused by the rule.
- [x] **2. The draughtsman.** A moving sketch first, for Chris to see. Then the machine, and one level with it: Curiosity, a
      cat, the 74th. _Check:_ its picture comes out right, and a wrong speed fails the rule above, on the real plate.
- [ ] **3. Wheels.** The first chapter remade, with the new puzzles it needs. _Check:_ Chris plays it. This is where the look
      of the whole is settled, before four more chapters are made the same way.
- [ ] **4. The other four chapters,** one at a time: The chain, Rusted on, The crossing, All together.
- [ ] **5. The list,** with the finished drawings in it.
- [ ] **6. The toys taken out,** `CLAUDE.md` and the README put right, and every gate run.

New puzzles are found by search, as the trial's were, and held to what they replace: the same parts brought in, about as many
wrong turns, and an answer count the levels gate writes down.

## What it costs

- **Download:** about 100 bytes a drawing, so 6 KB for them all, and the draughtsman's code on top. It is 227 KB now, against a
  budget of 400.
- **Drawing:** the trial's levels take 1.1 to 1.2 ms a frame, against a budget of 8.

## What is not known

- Whether a drawing on nearly every level is a pleasure or becomes the same fault again. Part 3 is there to find out.
- Whether the draughtsman fits more than a few of the levels' own plates. It fits one that was found for it. It wants a slate
  nearly four and a half of the smallest wheel's radius across, two openings over its rollers and a slot for each chain, all clear of every wheel there might be.
  `plans/rough/picture-place.ts` looks for where it goes on a plate, and `chalk-search.mjs` for plates with the room.
- Whether a slate that is 41% of the plate is large enough on a phone in the hand. It reads there in a picture; nobody has held it.

## What building the draughtsman showed

- **A picture drawn at an even pace is nearly itself backwards.** The blue wheel turning the wrong way made up to 73% of one.
  The chalk goes faster in some places than in others, by the picture's own figures, and none makes more than 60% now.
- **The levers are longer than the plate has room for beside the slate,** so a pin may be under the slate, and its lever come
  back out from there.
- **A cam cannot be shown whole.** What is seen is where it meets its roller, which is where the push is.
- **It takes 8.4 seconds to draw,** as the sketch did, and 1.1 to wipe.

## Edge cases

- A level solved before it was remade: opened solved, with its drawing whole at once.
- A save with a plate half done on one of the 16 that go: left alone, as any level the game does not know.
- Two last wheels, one right and one wrong: one drawing is whole and the other strays.
- A lock, with the chalk halfway: it stops where it is and goes on from there.
- A line picture whose wheel comes right in the middle of it: the paint cannot be turned to meet the chalk, as a slate's is. The
  chalk lifts, a felt goes over, the blue cam comes round to its place meanwhile, and it begins again on the line.
- Less motion asked for: the drawing goes, being the game, and nothing else does.
