# Clockwork: machines carved in the round

Played, the machines were liked for how they move and not for how they look:
"They're all a bit flat". And some did not make sense as machines: "the cherry
cake machine is logically inconsistent with how the machine actually works".

## Why they were flat

- All of it was sawn from sheets that face the player, so each piece was one
  colour with one light on it, however good its outline.
- The wells were five deep and squashed to fit, so nothing had a side to it.
- Behind it all was one flat board.

## What was put right for all of them

- A well is fourteen deep and nothing is flattened (`src/well.ts`). It has a
  side that is seen, and two small lamps of its own under the lip of the window
  (`src/lighting.ts`), which come up when the machine is put right.
- `src/carve.ts` has shapes with a form to them, and paints them a vertex at a
  time, so that a whole figure in all its colours is one thing to draw.
- A stage's floor is raked, so that it is seen, and has footlights with shells.
- Each machine is a file of its own in `src/machines`.

## What a machine is to look like

A penny-arcade automaton, made by one good hand about 1890: turned and carved
wood under satin varnish, brass and blackened iron where it works, painted
scenery behind. Old, cared for, and solid.

1. **Every thing has a form.** Nothing that is looked at is a flat sheet facing
   the player. Heads, bodies, drums and wheels are round; planks and plates have
   thickness and an edge that catches the light. Things overlap in depth, and
   throw shadows on what is behind them.
2. **It works.** Whatever moves is moved by something that is seen to touch it.
   Follow each push from the red rod or chain, or the blue, to what it does. A
   thing comes from somewhere and goes somewhere. Where a part turns, there is an
   axle; where it swings, a pin.
3. **It is read at a glance on a phone,** where it is 140 to 250 pixels wide:
   a few large shapes, the players lighter and warmer than what is behind them,
   one thing to look at. Detail is for the second look and never in the way of the
   first. Backdrops are darker, duller and softer than what is before them.
4. **What is wrong is seen to be wrong,** and what is right is a pleasure.
5. **It is not taken for the player's.** No bright brass cogs with teeth like
   theirs, no loose round holes, no red or blue gem. The spring's half is red and
   the last wheel's is blue, on whatever each of them moves.
