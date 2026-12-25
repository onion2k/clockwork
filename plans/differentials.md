# Clockwork: a dial with two wheels

State: built and played, and its look made again on `build/plain-differentials`. Chris asked for
the next mechanic on 2026-12-25, while playing the twenty-four levels there were. It is
the second agreed in `clockwork.md`.

## What it is

A differential: a dial with two wheels of its own, one on each tier, that turn
apart. Its hand goes at the middle of their two speeds. Eight more levels, 25
to 32, and the first twenty-four are not touched.

It is the level's, as every dial's wheel is (`dials.md`). So there is no new
part in the tray, nothing new to do with a finger, and nothing new in a save.

**Out of scope:** a differential the player places, one that drives anything
on, two on a level, ratchets and steppers, a daily puzzle.

## The rules

`src/train.ts` holds all of this, with the rest.

- **Its two wheels are on one hole and turn apart.** What turns the lower does
  not turn the upper. Everywhere else two wheels on a hole are on one axle.
- **The hand goes at half the sum of their speeds,** each with its way round.
- **One that stands still counts as nothing,** so the hand goes at half the
  other's speed. That is what is seen: a wheel that does not turn adds nothing.
- **Two that go equal and opposite ways leave the hand still.** It reads
  _Still_, though both its wheels turn.
- **The hand drives nothing.** Turning comes in by its wheels and stops there,
  but for what each of its wheels is itself in the teeth of, or chained to.
- **It locks nothing.** Any two speeds have a middle. A train is locked only as
  before, where two ways to one wheel disagree.
- Everything else of a dial holds: its wheels are never lifted, nothing goes on
  its hole, and a chain may go round either.

What an answer is does not change: every dial at its speed, and nothing in it
that could be left out. That is still settled by taking pieces out one at a
time. Taking one out only ever stops wheels, and a hand that is right with one
of its two wheels stopped was not right with both turning.

## How it is seen

- Both wheels are drawn, brass below and steel above, each at its own speed.
  They are never of one size, or the lower would be hidden.
- **Its middle is open, and that is what tells it from two wheels on an axle.** A
  brass core turns with the lower wheel and a steel ring with the upper, with
  nothing between them but balls, and the balls carry the hand. It is a ball
  bearing, in which what runs between goes at half the sum, as the hand does. It is
  not a set of small wheels: a player of this game would count their teeth, and in
  one plane those would give another speed than half.
- The first level that has one opens with the spring already turning the lower of its
  two, and the upper still. No other plate has anything turning before a wheel is put
  on, and the levels gate lets only one of a dial's two, and never at the right speed.
- Held, its upper wheel is lifted aside as any stack's is, to see the lower.
- The first three that have one each say one thing of it, on the line under the plate.
- The light through a solved train comes to such a dial with the later of its
  two wheels.

## The levels

Found by `plans/rough/split-search.mjs`, whose answers `src/solve.ts` has to
find again. The dial's own column is its lower wheel and its upper, and _Wrong_
is how many other speeds the tray can give it.

| #   | Holes: spring / dials / the rest    | Own     | Dial      | Its two   | Tray             | Wrong |
| --- | ----------------------------------- | ------- | --------- | --------- | ---------------- | ----- |
| 25  | 0,4 / 4,4 / 4,0 0,2                 | 3 2     | -2/3      | -1/3, -1  | 1 2              | 1     |
| 26  | 2,2 / 0,4 / 0,0 2,0 0,2             | 1 2     | -1/2      | still, -1 | 1 1 2            | 2     |
| 27  | 2,8 / 2,2 / 0,4 2,6 0,0 2,4         | 1 3     | -1/3      | -1, 1/3   | 1 1 1            | 2     |
| 28  | 0,3 / 4,0 / 2,3 0,0                 | 2 1     | -1/4      | 1/2, -1   | 1 1 2, chain     | 3     |
| 29  | 0,0 / 2,4 / 5,4 2,0 5,0 6,2 2,2     | 1 3     | 1/3       | 1, -1/3   | 1 1 1 2 2 2      | 7     |
| 30  | 6,0 / 3,6 6,4 / 3,0 0,4 6,2 3,3 6,6 | 2 1 / 1 | -5/4 / -1 | -1/2, -2  | 1 1 1 2 2        | 6     |
| 31  | 3,6 / 0,0 / 4,0 2,3 0,3 0,6         | 1 2     | 1/4       | 1, -1/2   | 1 1 2 2 2, chain | 6     |
| 32  | 3,0 / 4,6 / 2,3 0,3 4,3 0,0         | 2 1     | 3/4       | -1/2, 2   | 1 1 1 2 2 2, ch. | 14    |

- **25 to 28** are exact, and bring in one thing each: that its two are not joined, and
  the hand goes between them; that one of them may be left alone; that two going
  against each other make a slow hand; and the chain, which is how two that
  start the same way come to go against each other.
- **29 to 32** have parts to spare. In 31 a shorter train would do it, from
  wheels the tray has not got.

## Parts

- [x] **1. The rules.** `Dial.over`, the size of a second wheel on the upper
      tier. `speeds` gives every axle, the upper wheel of a differential having
      one of its own; `handOf` gives a dial's hand. The solver, the hints and the
      levels gate go by them. _Check:_ a test to each rule above that fails
      without it; the first twenty-four levels' figures do not move.
- [x] **2. The game.** `Motion` turns the two apart and the hand between them;
      the light, the rules that must always hold, the fuzzer, the determinism
      gate and the test API each know it. What a frame costs does not move, since
      a wheel's turning is worked out only where it is asked for. _Check:_ `fuzz` over 1-24,
      on plates that have one.
- [x] **3. The picture and the hands.** The rim, the two wheels, the hold.
      _Check:_ `look` at 390x844; the frame within budget; Chris sees it.
- [x] **4. The eight levels,** which go in last. _Check:_ all thirty-two by
      hints in the page, one with a differential solved by touch alone, and
      `npm run check` green.
- [x] **5. Chris plays them.** On 2026-12-25: "Differentials are hard to understand. Up til they
      appear the shaft turns at a constant rate, but differentials look the same but
      work differently." They did: a steel wheel over a brass one in one hole, as every
      stack is, told apart by a dark rim and two beads on it. The beads told it wrong
      besides, since the hand was as often opposite the point between them as at it.
- [x] **6. Not to be taken for a stack.** The open middle, in place of the rim and the beads, and
      25 made again to open with one of the two turning. _Check:_ `test/bearing.test.ts`,
      `look` with the first of them as it opens, and Chris sees it.

The first four were merged on 2026-12-25; the sixth is on `build/plain-differentials`.
Nothing is merged or pushed without Chris's word.

## Edge cases

- Neither wheel turning; one; both, the same way, against each other, and
  equal and against.
- One route that turns the lower wheel and, through it, the upper.
- Its lower wheel in the teeth of one that is locked, and its upper not.
- A chain round its lower wheel, its upper, and either to the spring's.
- A wheel put where it would pass under the upper and hit the lower, and the
  other way about.
- Pressed, held, and pressed with a wheel in the hand.
- Two dials, one with a differential and one without: each read by itself.
- A hint, an undo and a reload with one of its wheels turning.
- Reduced motion, and a locked train: both its wheels shudder.

## What the figures rest on

- **With wheels alone the two drives crowd each other.** Six searches of about
  a minute, of ten million plates or so each, kept 56 different ones with five
  free holes and spare parts, and 11 with a second dial. With a chain, which
  takes one of the drives out of the other's way, one search kept 318.
- **A speed has to be told by eye,** from the gold frame that goes round at it.
  Halves, thirds and quarters were asked for, and eighths marked down.
- **The search is a rough one,** and `src/solve.ts` agreed with it on every plate
  taken from it. One was changed after that: 27 was first a plate that wheels put
  on at random solved every time, which the levels gate said and the search had
  not. The one there now has two holes that are of no use.
- **By luck** the eight are solved 27, 16, 10, 10, 1.3, 1.8, 0.4 and 1.2 times in a
  hundred. The rest of the levels are as they were.
- **Found is not fun.** Only part 5 says that.
