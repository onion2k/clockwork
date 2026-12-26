# Clockwork: every level a drawing

State: agreed by Chris, 2026-12-26, for parts 1 and 2. Both are built and live. The draughtsman was a moving sketch first,
`plans/rough/draughtsman.html` ("Build it"), and has not been played yet. `plans/chalk.md` is the trial that all of this
follows. **The easel, below, is Chris's idea of the same day and changes what follows it:** a trial of it is part 3, and the
rest waits until that has been played.

## Why

Six machines over fifty-four levels come round too often, and fifteen older levels have a toy that has little to do with
the puzzle. A drawing is the player's own speed made visible, and there can be a different one for every level.
Chris asked for the five trial levels, and then for the rest to be planned around drawings.

**Out of scope:** the endgame, a daily puzzle, the stepper, a drawing the player makes freely, speeds in figures.

## The easel

"I think the space issue can be solved for all puzzles by making the picture area something the player can scroll to using a
button." So the picture has a place of its own, to the right of the plate, as large as the plate is.

- **Every puzzle stays,** those with two dials too, and what a player has solved is kept on all of them. None has to be found again.
- **Every drawing is full size:** four fifths of the board across, where on the plate they were between 41% and 60% of it.
- **The plate is only the player's.** There is no window in it and no slot. The red stone and the blue one are on its wheels as
  before, and a chain from each goes off under it, across the gap, and under the easel.
- **A wrong wheel still has to be seen to draw something wrong, from the plate.** So the button is a small slate itself, and the
  drawing is made on it as it is made on the easel.
- **It goes there by itself once,** when the plate comes right and the light has run through it, so that the drawing is seen to
  be finished. Whatever is done to the plate brings the plate back: undo, clear and a hint.
- **A wide screen shows the two side by side,** and has no such button.

## What there will be

Every level there is now, with its puzzle just as it is, and:

- **a drawing in place of the toy or the machine** on all but the few whose machines are kept, spread out;
- **the six of the Chalk chapter** moved to the easel, and into the chapters whose parts they use, and that chapter gone;
- **the toys gone,** and their code with them.

How many machines are kept, and which, is for after the trial: they have their windows in the plate, and may want an easel as well.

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

This is what the easel does away with. With a slate let into the plate, 47 of the 69 puzzles had room for one, 18 of those only for
one smaller than any in the trial, and the draughtsman fitted 9 of 30 plates that were looked for. Sixteen puzzles were to go for it.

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
- [ ] **3. The easel, on a few levels.** Six of the first chapter: one wheel, a stack, an up-and-over, and two dials. _Check:_ Chris
      plays it, on a phone and on a wide screen. This is where the look of the whole is settled. _Built,_ on The gap, Round about,
      Odd and even (a snail, by the draughtsman), Piggyback, Up and over and Opposite ways; not played yet.
- [ ] **4. The chapters,** one at a time, Wheels first, with the Chalk levels put among them.
- [ ] **5. The list,** with the finished drawings in it.
- [ ] **6. The toys taken out,** `CLAUDE.md` and the README put right, and every gate run.

## What it costs

- **Download:** about 100 bytes a drawing, so 6 KB for them all, and the draughtsman's code on top. It is 227 KB now, against a
  budget of 400.
- **Drawing:** the trial's levels take 1.1 to 1.2 ms a frame, against a budget of 8.

## What is not known

- Whether a drawing on nearly every level is a pleasure or becomes the same fault again. Part 3 is there to find out.
- Whether a player on a phone looks at the small slate while the plate is in front of them, or only solves for the stones.

## What building the draughtsman showed

- **A picture drawn at an even pace is nearly itself backwards.** The blue wheel turning the wrong way made up to 73% of one.
  The chalk goes faster in some places than in others, by the picture's own figures, and none makes more than 60% now.
- **The levers are longer than the plate has room for beside the slate,** so a pin may be under the slate, and its lever come
  back out from there.
- **A cam cannot be shown whole.** What is seen is where it meets its roller, which is where the push is.
- **It takes 8.4 seconds to draw,** as the sketch did, and 1.1 to wipe.

## Edge cases

- A level solved before it was remade: opened solved, with its drawing whole at once.
- The easel on the screen when the plate is pressed, or a wheel is in the hand as the button is: a drag is given up, and nothing
  behind the easel is ever taken hold of. A key does what its button does.
- The screen turned while the easel is looked at: to one with room for both, and back.
- A level with no drawing, after one with: there is no button, and the plate is what is seen.
- A level opened solved, which stays at its plate, and one solved with less motion asked for, which is at its easel at once.
- The button at 320 pixels across, with _Next_ beside it.
- Two last wheels, one right and one wrong: one drawing is whole and the other strays.
- A lock, with the chalk halfway: it stops where it is and goes on from there.
- A line picture whose wheel comes right in the middle of it: the paint cannot be turned to meet the chalk, as a slate's is. The
  chalk lifts, a felt goes over, the blue cam comes round to its place meanwhile, and it begins again on the line.
- Less motion asked for: the drawing goes, being the game, and nothing else does.
