# Clockwork: a belt that crosses, and then a stepper

State: written, and waiting for Chris to agree it. Nothing is built.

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

It waits on Chris seeing it move in its new shape.

## What the figures rest on

- `rough/mech-search.mjs`, over `rough/mech-engine.mjs`, for 20 to 30 seconds a
  run, looking for plates with the one answer and nothing else that will do it.
- **For comparison:** chains alone, with four free holes, gave 1579 and 699 good;
  belts 1558 and 739; and a belt with a chain, with three free holes, 1673 and 608.
- The engine finds the same answers as `src/solve.ts` on all twenty-four levels
  there are. `rough/mech-brute.mjs` tried every way of placing the tray on 52 of
  the plates found, and each has the one answer.
- **Found is not fun.** Only playing them says that.
