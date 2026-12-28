# Clockwork: a wheel that ticks

State: a draft, written on the night of 2026-12-27 and not read by Chris yet. The rule (part 1) is begun on `build/ticks`, since Chris said to carry on
with the next part; nothing of it goes to `main` before Chris has read this. It takes the place of _The stepper_ in
`plans/belts.md`, whose rules and figures it rests on.

## Context

Chris saw the stepper move on 2026-12-25 and said "I like the new stepper a lot", and that it "opens up possibilities for puzzles that require
cogs to be oriented in specific directions". It is the one mechanism Chris has asked for that is not in the game.

Two things have been learnt since. Chris fits cogs until they work and does not look at a picture, so a stepper has to be seen on the plate
itself and not in what it drives. And differentials were built as eight levels before anyone knew whether they could be read, and were taken
out. So this is five levels first, on a page of their own.

## What the player will see

- **A wheel with half its teeth gone,** in two stretches with a gap between. What it meshes with turns only while teeth go by: a jump, a wait,
  a jump.
- **It always sits on top of another wheel, which turns it.** It is let go over a wheel and goes there. So its gaps are always in view, and it
  is never the piece underneath.
- **A dial that wants to tick has an arrow that jumps,** just as the dial would. The line says so in words: _Dial: the same way, the same
  speed, in two jumps_. No figures.
- **Wrong is seen at once:** a steady hand against a jumping arrow, or one that jumps twice for its once.

## What was measured for this

| Question                              | Found                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| Are there plates for it?              | Yes: 1,122 good ones with a chain in the tray and 1,092 with a belt, in 70 seconds each    |
| Without a chain or belt?              | Hardly: 7                                                                                  |
| And if it may only sit on top?        | Still 476 and 390                                                                          |
| Is the ticking something to work out? | On 850 of those 866 another train goes at the right speed and ticks wrongly, or not at all |
| How often does a dial jump?           | Mostly twice to a turn of the spring, and sometimes once                                   |

_Good_ is three wheels or more, one answer, and four wrong ways or more to try. This was asked again tonight with `plans/rough/mech-search.mjs`.

**It settles what turns a stepper round,** which `plans/belts.md` left open: a tap moves any other wheel to the other tier, and a stepper has
only the one, so a tap is free to turn it.

## The rules

1. Only its axle turns it: the wheel under it. Nothing in its teeth can, for the teeth run out.
2. What it turns goes half as far as a whole wheel would take it, in two jumps to a turn of the stepper. Everything after that keeps the beat.
3. No chain or belt goes round it. A wheel that it turns and something else turns as well is a lock.
4. One to a level, and never fewer than one jump to a turn of the spring, which is seven seconds: longer than that is waiting.
5. A dial is right when its speed and its beat both are.
6. It drives a toy and never a machine that runs in step. A toy goes just as its dial goes, so the bell, the pump and the owl will jump.
7. One wheel in its teeth and no more. A second is refused, whichever of the three goes on last. With two at a corner a real one would swing them
   to and fro, which is a puzzle for another day, and nothing on the plate may be shown to do what it would not.
8. It is not counted in what is spent, as a chain is not. Taking off the wheel under it takes it too, as a wheel takes its chain.
9. A wheel in its teeth that something else turns, while the stepper's own axle stands, pushes it round to its gap and then turns freely. So it is
   shown standing with its gap to that wheel, and nothing is locked. The day its own axle turns as well, that is a lock (rule 2).

## The parts

1. **The rule:** a beat beside the speed in `src/train.ts`, and the same in `wanted`, `src/solve.ts` and `src/hint.ts`. The save has a new kind
   of piece, `['step', hole]`, and every old save reads as before.
2. **What is seen:** its shape in `cogs.ts`, its place in the tray, the jump in `motion.ts`, the arrow, the words.
3. **Five levels** at `?trial=step`, with one new thing each: put it on; twice or once; before a chain; after one; with a belt. Counted by the
   tally that is there.
4. **Which way round it goes,** only if the five are liked, in a plan of its own: two steppers that swing one dial, or two dials that take
   turns, each turned a quarter by a tap. Those are the two sketches Chris called "the basis of good puzzles".

## What will count as working

- **At least 4 of the 5 are tapped _Good_.**
- **After the first one Chris can say what the wheel does,** without having been told.
- **Chris's own word counts for more than either.**

If it does not work it is taken out, as differentials were, and no third form of it is tried.

## Order

After the levels that Chris liked (`plans/liked.md`), and after the five where the spring waits have been played: if that one stays, whether a
stepper's level waits as well is worth a thought first.

**Out of scope:** two steppers; turning one round; a stepper that drives a machine; a figure that waves; new toys.
