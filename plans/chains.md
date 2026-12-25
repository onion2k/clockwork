# Clockwork: more levels, and chains

State: being built, on `build/chains`. Chris asked for more levels and more
mechanics on 2026-12-24, while the first ten are still to be played on a
phone (`clockwork.md`, parts 8 and 9). What that playing finds goes in
before what is here is merged.

## What it is

Twelve more levels: four with wheels alone, and eight with a chain, which is
the first new mechanic agreed in `clockwork.md`. The first ten are not
touched, nor their order.

**Out of scope:** differentials, more than one chain to a level, a chain round
three wheels, a level with three dials (the line of words tells two apart),
music, and unlocking.

## The rules of a chain

`src/train.ts` holds all of this, with the rules of wheels.

- **A chain joins two wheels** on one tier, in two holes, however far apart.
  The spring's wheel may be one.
- **They turn the same way.** The speed is multiplied by driver size over
  driven size, as with teeth, and is not reversed.
- **A chained wheel cannot also mesh,** since the chain is on its teeth: a
  chain does not go on a wheel in another's teeth, and a wheel does not go
  where it would be in a chained one's. A wheel has one chain at most.
- **It needs a clear lane.** Its two straight runs are the outer tangents of
  the two wheels. Neither may come within 0.25 of a wheel on its tier, or of
  an axle that reaches its tier. A wheel may stand between the runs.
- **Lifting a chained wheel takes the chain off,** back to the tray, and one
  undo puts back both. So does moving one to the other tier.
- **It is not counted** in what is spent: par and the cap are of wheels.

## How it is handled

One drag, as for a wheel, and no half-made state to be stuck in:

- The chain has a cell of its own in the tray. Dragged over the plate, it
  shows itself round the two wheels whose lane is nearest the finger, of
  those it fits; let go, it goes there. What is seen is what is done, and the
  same keeping as a wheel has holds it there through a slip.
- Tapped in the tray it is armed, and a tap by a lane puts it on; so does a tap
  on a wheel, at once where only one other would have it with that one, and
  else once the other is tapped.
- On the plate, a tap on a run moves it to the other tier where both holes
  have wheels there, and a drag takes it off.
- Let go where it fits nothing, it goes back, and the line says why: _A chain
  goes round two wheels_, _A chained wheel can touch no other_, _The chain needs
  a clear way_.

## The levels

These were made again when a dial was given its own wheel: `dials.md`.

Found by search (_What the figures rest on_). The tray is of parts; from 15
on each has one chain too. Holes are the spring's, the dials', the rest.

| #   | Name             | Holes                           | Dials     | Tray        | Middle  |
| --- | ---------------- | ------------------------------- | --------- | ----------- | ------- |
| 11  | Twice the speed  | 0,3 / 1,7 / 4,7 2,3 6,6 4,3     | 2         | 1 1 1 2 2 3 | 3,5     |
| 12  | The long way     | 1,7 / 4,7 / 1,3 4,3 1,5 0,1     | 1/2       | 1 1 2 2 2 3 | 2,4     |
| 13  | Crossing         | 0,5 / 4,2 4,8 / 2,5 0,8 0,2 4,5 | -1/2, 1/2 | 1 1 1 2 2 2 | 2,5     |
| 14  | Three quarters   | 0,2 / 4,2 4,6 / 1,4 6,2 2,2 1,6 | 1, 3/4    | 111 22 33   | 3,4     |
| 15  | A long reach     | 0,0 / 0,5                       | 1         | 1           | 0,2.5   |
| 16  | Out of reach     | 2,1 / 5,6 / 2,3 5,3             | -2        | 1 1 2       | 3.5,3.5 |
| 17  | Upstairs         | 1,2 / 1,8 / 1,5 4,2             | -1/4      | 1 2 2       | 2.5,5   |
| 18  | Two ways at once | 0,7 / 0,4 3,4 / 3,7 0,1         | -1, 1     | 1 1 2 2     | 1.5,4   |
| 19  | Round the dial   | 4,4 / 1,1 1,4 / 4,1 1,7         | 1/2, -1/2 | 1 1 2 2     | 2.5,4   |
| 20  | Down and back    | 1,7 / 2,2 5,2 / 5,7 7,7 3,8     | -1/2, 1   | 1 2 2 2 3 3 | 4,5     |
| 21  | Three for one    | 7,2 / 3,7 / 1,1 6,7 5,2 3,2     | 2         | 1 1 2 2 3 3 | 4,4     |
| 22  | Three times      | 0,4 / 4,0 / 1,0 0,2 4,4 6,4     | 3         | 1 1 2 2 3   | 3,2     |

- **11 to 14** have one answer each, and placing at random finds it less than
  once in a hundred tries. In 12 a shorter train would do it, from wheels the
  tray has not got.
- **15 to 19** are exact, and bring in one thing each: the chain; that it
  turns the wheel it reaches the same way, with a hole beside the spring that
  is no use; a chain on the upper tier; two dials with one of them chained; a
  chain whose runs pass either side of a dial.
- **20 to 22** have parts to spare. In 20 and 21 the easy train wants wheels
  the tray has not got.

## Parts

- [x] **1. Four more with wheels alone.** 11 to 14 in `src/levels.ts`, with
      their answers and random figures written. The list of levels scrolls to the
      one being played. What counts ten counts the levels. _Check:_ each has the
      one answer; the list at 320x568; `smoke/page.spec.ts` plays all fourteen by
      hints.
- [x] **2. The rules.** `Level.chains` (0 or 1, 0 where it is not said).
      `Chain` is a tier and two holes, the lower first, and a `Piece` is a wheel
      or a chain: `fits`, `speeds` and `solved` take pieces, so the compiler finds
      every place that has to know of both. The runs of a chain are worked out in
      `train.ts` and nowhere else. The solver, `luck` and the levels gate know
      chains. _Check:_ a test to each rule above that fails without it; the
      solver's answers for 15 to 22 are the search's; the first fourteen levels'
      figures do not move.
- [x] **3. The game.** `placed` is of pieces. The chain in the hand, lifted
      with its wheel, undone, saved (`["chain", tier, from, to]` among a plate's
      parts, and a save in `test/saves/`) and restored. A hint adds or lifts one.
      `Motion` puts chained wheels where the links meet their teeth. The rules
      that must always hold, the fuzzer, the autopilot and the leak watch each
      know it. _Check:_ from any plate the fuzzer reaches, hints solve the level;
      `fuzz` over 1-24.
- [x] **4. The picture.** `src/chain.ts`: the path of a loop, and where each
      link is on it. Links are two fixed pools, inner and outer, copper with gold
      pins, so that they are told from the wheels of either tier, a pitch to a
      tooth; the pitch is stretched by the hair that closes the loop. A cell in the tray with a coil in it, a hint's lit loop, and one
      in the hand. _Check:_ links seen in the teeth of both wheels at the middle
      of each arc; `look` at 390x844; the frame within budget; Chris sees it.
- [x] **5. The hands and the words.** As in _How it is handled_, with the
      sounds and `npm run record`. _Check:_ level 19 solved by touch alone at
      390x844 and by mouse at 1280x800; a slip as it is let go, focus lost and a
      second finger, as for a wheel.
- [x] **6. The eight levels,** which go in last, so that no build has a level
      that cannot be played. _Check:_ all twenty-two by hints in the page, and
      `npm run check` green.
- [ ] **7. Chris plays them,** after the first ten.

Each part is a commit on `build/chains`. Nothing is merged or pushed without
Chris's word.

## Edge cases

- A chain with one wheel on the plate, or none, or two that mesh, or two on
  different tiers.
- The wheel under a chain lifted, moved, undone, or taken by a hint.
- Two pairs whose lanes cross, or lie along each other: the nearer to the
  finger, and it changes as the finger moves.
- A stack chained to a stack: either tier.
- A chain that closes a ring: locked, or not, as with teeth.
- A plate saved with a chain in a level that has since lost it, or whose lane
  is now blocked: the chain is left out and the wheels stay.
- A screen 320 wide, with four sizes and a chain in the tray: 44 px each.

## What the figures rest on

- **A chain makes puzzles easier to come by, and smaller.** In the same fifty
  seconds the search kept 522 different plates with three free holes and a
  chain, answered in at most four parts, and about 80 at most with wheels
  alone in six. A chain was only counted where nothing else would do.
- The search is a rough one, held to `src/solve.ts` on the first ten levels:
  the same answers on all ten, and on the eight with a chain, once part 2 was
  there to ask.
- **Found is not fun.** Only part 7 says that.
