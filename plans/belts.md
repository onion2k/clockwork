# Clockwork: a belt that crosses, and then a stepper

State: the belt is built, by `more.md`, which has the levels and one change: a level has a chain or a belt and
never both. The stepper is not built.

Chris asked on 2026-12-25 for "a few different mechanisms in the machines", once
the differentials were out (`differentials.md`). Three were drawn moving, with no
words and no figures (`rough/mechanisms.html`), so that one that could not be
read by watching it was dropped before it was built. The crossed belt and the
stepper were understood and are wanted. A ring with its teeth on the inside was
drawn too, was "not so useful", and is dropped.

## What it is

Eight more levels, 25 to 32: four that bring in a belt, and four with a belt and
a chain. Levels 1 to 24 are not touched.

**Out of scope:** the stepper, which has a plan of its own after this one (see
_The stepper_); more than one belt to a level; a belt that can be uncrossed.

## The rules of a belt

- **A belt joins two wheels** on one tier, as a chain does, and the speed is
  changed as a chain changes it: by driver size over driven size.
- **They turn opposite ways.** That is all that is different, and it is seen:
  the belt crosses over itself between the two. A chain never does, and a belt
  always does, so there is nothing to set.
- **Its lane is the two inner tangents.** Neither may come within 0.25 of a wheel
  on its tier or of an axle that reaches it. Nothing stands between them where
  they cross, as a wheel may between the runs of a chain.
- **A wheel has one or the other,** a belt or a chain, and meshes with nothing
  while it has.
- **A belt and a chain on one tier** keep the same 0.25 apart. On different tiers
  they may cross.
- Lifted, moved, undone, hinted, saved and not counted, all as a chain is.

## Parts

- [ ] **1. The rules.** `Level.belts`, 0 where it is not said. `Chain` gains
      `crossed`, and `fits`, `runs`, `speeds`, `same` and the solver know it, each
      with a test that fails without it. _Check:_ the answers of the first
      twenty-four levels do not move.
- [ ] **2. The game.** The save (`["belt", tier, from, to]`, and a save in
      `test/saves/`), hints, the fuzzer, the rules that must always hold, the leak
      watch. _Check:_ from any plate the fuzzer reaches, hints solve the level.
- [ ] **3. The picture.** Leather with stitches that are seen to go along it, one
      strand over the other where it crosses, and a cell of its own in the tray.
      _Check:_ `look` at 390x844, the frame within budget, and Chris sees it.
- [ ] **4. The hands and the words,** as for a chain. _Check:_ a level with both
      solved by touch alone at 390x844.
- [ ] **5. The eight levels,** which go in last. _Check:_ `npm run check` green.
- [ ] **6. Chris plays them.**

## The stepper

It is wanted, but not as it was drawn. A peg wheel and a star take up more of a
plate than there is, and this is what the search said of each form of it:

| Form                                                  | Plates tried | Any use | Good |
| ----------------------------------------------------- | ------------ | ------- | ---- |
| Peg and star as two loose pieces                      | 9.5 million  | 0       | 0    |
| Built into the level, on one of the tiers             | 43 million   | 0       | 0    |
| Sunk in the plate under both tiers, as large as drawn | 7.7 million  | 4       | 0    |
| Sunk, two thirds as large, and hidden by the wheels   | 2.8 million  | 165     | 0    |
| **A wheel with teeth on part of its rim**             | 1.7 million  | 1321    | 5    |
| **The same, with a chain in the tray as well**        | 0.3 million  | 1312    | 518  |
| **The same, with a belt**                             | 0.3 million  | 1461    | 528  |

_Good_ is three wheels or more, and four wrong ways or more to try. The first two
forms were looked for from plates laid at random and the rest from trains that
work, so the first two rows are harsher than they should be. The reason is plain
without them: each half needs a wheel stacked on it to bring the turning in or
take it out, and those two wheels are in each other's way.

So a stepper is **one wheel of size 2 with teeth on two quarters of its rim**. It
goes where a wheel goes and is held as a wheel is. What it meshes with turns only
while teeth go by: a jump, a wait, a jump. Its rules, for when its plan is written:

- **Only its axle turns it,** so it needs a wheel under it or over it. A wheel in
  its teeth cannot, since the teeth run out.
- **A dial that ticks is wanted to tick:** its frame jumps, so often and so far.
  A steady hand at the same pace drifts out of it, and so does one that jumps half
  as far and twice as often. What goes before the stepper says how often, and what
  goes after says how far, which is where the puzzle is.
- **Nothing ticks less than once in a turn of the spring,** which takes seven
  seconds: longer than that is waiting.
- One to a level, and never one after another.

Chris saw it move on 2026-12-25 and likes it "a lot", so that is its shape.

### Which way round it goes

Chris saw what follows from it: a cog that has to be put on the right way round, so
that things line up. Nothing on the plate has cared for that until now. Two puzzles
of it are drawn, to be tried by touch (`rough/facing.html`), and wait on Chris:

- **Two steppers push one dial opposite ways.** Facing so that they take turns, they
  swing it to and fro like a pendulum. Facing alike, both have hold of it at once,
  and the train locks where it can be seen.
- **Two dials wanted in turn,** each with a stepper of its own.

What was found, by `rough/mech-facing.mjs`, which goes through every small layout:

- A stepper of size 2 cannot swing a dial on any plate there is room for. **One of
  size 1 can,** in 20 layouts, the least of them with four wheels to place. Dials in turn have
  574 layouts with size 2 and 3543 with size 1.
- **One stepper alone swings a dial** where it meets its wheel and one other at the
  corner of a 3-4-5, with nothing to face.
- Only a stepper is turned, by a quarter turn at a time. Its two stretches are alike,
  so there are two ways to try and no more.
- A stretch wants two teeth on a size 1, set a quarter of a tooth off its middle:
  then no tooth is ever in another, even as the swing turns back. Three do not clear.
- On a wheel of its own size a stepper is taken for a whole wheel, since the teeth
  under it fill its gaps. What is under it has to be dark, or of another size.
- **Not settled:** what turns it. A tap on a wheel moves it to the other tier.

## Something to set going

Chris likes both of those as the start of good puzzles, and finds them short of a
reason "more than just completing the puzzle". So a level may have a figure to bring to
life, as the old mechanical toys do. Two are drawn, to be tried by touch
(`rough/figures.html`):

- **A man who waves,** which was Chris's own thought. A rod goes from a pin on the
  swinging wheel to his elbow. Jammed, he stands with his arm out and looks sorry.
- **Two smiths at one anvil,** each with a hammer that a cam of four steps lifts and
  drops. They strike in turn, or their hammers clash.

What was found in drawing them:

- **The figure is the dial.** What is wanted needs no gold frame: a wave, or a blow
  each. What is wrong is seen in it too, and is worth seeing.
- **A figure is hung on its wheel at one place,** so a wheel that swings has to swing
  between the same two places every time. While a stepper is out, the arm goes back
  to the end that the next push starts from.

Every level is to have something of the kind, and most of them simpler than a person:
`plans/mechanisms.md`.

**Not settled:** which levels have a person; where it stands, since the stage as drawn takes
two fifths of the plate; and how it is made in the game, which is not drawn flat.

## What the numbers rest on

- `rough/mech-search.mjs`, over `rough/mech-engine.mjs`, for 20 to 30 seconds a
  run, looking for plates with the one answer and nothing else that will do it.
- **For comparison:** chains alone, with four free holes, gave 1579 and 699 good;
  belts 1558 and 739; and a belt with a chain, with three free holes, 1673 and 608.
- The engine finds the same answers as `src/solve.ts` on all twenty-four levels
  there are. `rough/mech-brute.mjs` tried every way of placing the tray on 52 of
  the plates found, and each has the one answer.
- **Found is not fun.** Only playing them says that.
