# Clockwork: a machine to bring into step on every level

State: a plan, waiting for Chris to agree it. Two of the machines are drawn, in
`plans/rough/together.html`. Nothing is built.

## Context

Chris played the mechanisms and said, on 2026-12-25: "There isn't much of a connection
between the puzzle and the mechanism on any of the puzzles." The dial is what is solved,
and a mechanism only does as the dial does. On most levels a plate filled at random leaves
the dial standing at least three times in four, so the mechanism stands too, and says nothing.

So the machine is to be what is solved. The spring runs half of it from the start, the
player's cogs have to run the other half in step with it, and there is no dial. Two were
drawn, a cake belt and two trains whose tracks cross. "They're good, but the connect from
machine to cog is just a line." "Cogs or chains will work." They were drawn again so, and
Chris asked for this plan.

## How it works

- **The dial goes,** with its face, its hand and its gold frame. The cog under it stays where
  it is, with a blue gem on it as the spring's has a red one. A level with two has a green
  one as well.
- **Half goes from the start.** Cakes go by bare and a train goes round alone before a cog is
  put on, so it can be seen what is wanted.
- **A wrong speed is seen in what it does,** and not only that it is wrong. Too slow, too fast,
  backwards and still each look like themselves on every machine.
- **What drives it can be followed by eye:** teeth, a chain, or the same axle. Never a bar.
  Teeth turn a thing the other way and a chain does not, so either way round can be had.
- **It falls into step by itself** once the cogs are right, however it stood.
- **No cog or chain can ever touch it or hide it,** as with the round frames now.
- **The line of words stays** as it is: Still, Backwards, Too slow, Too fast.

## What does not change

What fits, what turns, the solver, the hints and the save. A machine is what a dial already
is to the rules, which is a cog that has to go at a speed; it is the picture of it that is new.

## Room, measured

By the rule above, on the 24 levels as they are. A level may be slid, turned or turned over on
its plate, which is the same puzzle where the same cogs still fit, and a chain may turn one
corner, round a guide cog.

- **18 keep their puzzle.** On 9 of them a train's ring can be 0.95 or more of the size of the one
  drawn, which is 104 px across on a phone. The least is 0.65, on 9 and 17.
- **6 need a new one:** 7, 11, 12, 13, 20 and 23. Short searches found plates with room for a
  ring of 0.73 or more: 24 of 180 with a chain, 14 of 39 with cogs alone, and 16 of 31 with two
  cogs to bring right. Level 7 gives any size of cog, and no search was made for one of that
  sort; 8 is one, and has room.

These are of boxes the size of a machine. Only a machine built on a level proves that level.

## Which

The first two are drawn. The other six are ideas, and are drawn, moving, before any is built;
any that is not plain without words is left out, and its levels go to the others.

| Machine          | The spring's half        | The player's half            | Wrong, it                                                      |
| ---------------- | ------------------------ | ---------------------------- | -------------------------------------------------------------- |
| Cake belt        | a belt of cakes          | hands with cherries          | leaves cakes bare, or throws cherries                          |
| Crossing trains  | the red train            | the blue train               | stops at a red signal; backwards, it goes tail first           |
| Printing roller  | a strip of paper         | an inked roller of stars     | smears them long or short; backwards, it smudges               |
| Two hammers      | one hammer               | the other, on the same anvil | knocks the heads together; backwards, its cam will not lift it |
| Marbles and cups | lets a marble go in time | a wheel of cups              | drops them past the cups; backwards, tips them out             |
| Cuckoo           | the doors                | the bird                     | bumps its beak on shut doors; backwards, comes out tail first  |
| Boat and bridge  | a bridge that lifts      | a boat going round           | waits at the bridge; backwards, it goes astern                 |
| Two dancers      | one on a turning floor   | the other, on a floor beside | misses the other's hand; backwards, turns away                 |

A level with two cogs to bring right has a part for each: icing and then cherries on the cakes,
a third train, a third hammer, two colours of ink, a third dancer.

| #   | Level          | Machine           | Puzzle | Ring, against the sketch's |
| --- | -------------- | ----------------- | ------ | -------------------------- |
| 1   | The gap        | Cake belt         | kept   | as large                   |
| 2   | Round about    | Crossing trains   | kept   | as large                   |
| 3   | Odd and even   | Cuckoo            | kept   | 0.73                       |
| 4   | Piggyback      | Two hammers       | kept   | as large                   |
| 5   | Up and over    | Printing roller   | kept   | as large                   |
| 6   | Which on which | Marbles and cups  | kept   | 0.95                       |
| 7   | new            | Boat and bridge   | new    |                            |
| 8   | Opposite ways  | Trains, three     | kept   | 0.80                       |
| 9   | Left over      | Cakes, with icing | kept   | 0.65                       |
| 10  | Double time    | Cuckoo            | kept   | 0.73                       |
| 11  | new            | Print, two inks   | new    |                            |
| 12  | new            | Two dancers       | new    |                            |
| 13  | new            | Hammers, three    | new    |                            |
| 14  | Fair wind      | Marbles and cups  | kept   | 0.95                       |
| 15  | Linked         | Cake belt         | kept   | as large                   |
| 16  | High wire      | Crossing trains   | kept   | as large                   |
| 17  | Low road       | Cuckoo            | kept   | 0.65                       |
| 18  | Quick step     | Boat and bridge   | kept   | as large                   |
| 19  | Two for one    | Dancers, three    | kept   | 0.80                       |
| 20  | new            | Printing roller   | new    |                            |
| 21  | Far and wide   | Two hammers       | kept   | 0.87                       |
| 22  | Night shift    | Boat and bridge   | kept   | 0.87                       |
| 23  | new            | Marbles and cups  | new    |                            |
| 24  | Last of all    | Cake belt         | kept   | 0.73                       |

## Parts

Each is built on a branch and stops for Chris's word. Until part 6 a level with no machine yet
keeps its dial, and nothing goes to the site.

- [ ] **1. What a machine is doing.** `src/machine.ts`: told how far round each cog is, says where
      everything in it stands, for the cake belt and the trains. It draws nothing, takes no
      chance, and makes nothing each frame. _Check:_ unit tests; on every level that has one, every
      speed that can be had is tried, and it is in step for the right one and for no other; from
      many starts it falls into step; two trains never touch, and neither does a cog lifted at
      any moment make them.
- [ ] **2. Where it stands.** A place for it in the level's own data, with the way each chain runs,
      and the levels gate refuses a level where any cog or chain there could be would touch it or
      hide it. _Check:_ a level broken on purpose is seen refused; the answers of the 18 do not move.
- [ ] **3. The first two, in the game,** on 1, 2, 15, 16 and 24, which need no new puzzle. The dial
      and the round frame come off those five. _Check:_ pictures of each still, too slow or too fast,
      backwards and right; a frame and the download before and after.
- [ ] **4. Chris plays those five,** on the phone. Is it plain what is wanted with no dial? Is it
      better to solve? Is it large enough? Is it a nuisance that something always moves? The
      rest waits on this, and if the answer is no, it stops here.
- [ ] **5. The other six, drawn,** as moving pictures to try, with the parts for a second cog.
      Chris says which stay.
- [ ] **6. The rest of the levels,** a machine at a time, with the six new puzzles found as each is
      come to. The twelve mechanisms, their frames and shafts, and the dial are taken out when
      the last level has a machine.
- [ ] **7. A sound for each,** heard when it is in step, as the mechanisms' are now.
- [ ] **8. Chris plays all 24.**

## Edge cases

- **Less motion asked for:** the machine goes, as the cogs do, since it is the game. Nothing
  flies, puffs or shakes.
- **A lock:** all of it stops, the spring's half too, and the needle goes to the red as now.
- **A level opened solved** is in step at once, and not heard for it.
- **A cog lifted at any moment:** the player's half stops where it can do no harm.
- **Two cogs, one right:** its own half is in step and the other's is not, and it can be seen which.
- **The save:** the 18 keep their records and half-done plates. The six new ones have new names,
  so an old record of the ones they replace is left alone.

## To be settled by trying

- **How fast the spring goes.** The sketches ran it at one and a half times the game's, so that
  a cake came by often enough. Tried at both in part 3.
- **When a level counts as solved.** Here, at once when the cogs are right, as now, though the
  trains may take some seconds more to fall into step.

## What it may cost

A frame is 1.12 ms now against a budget of 8, and the download 164,446 bytes against 409,600. The
twelve mechanisms come out as the machines go in. The new figures are in each part's report.

## Out of scope

Crossed belts, steppers, puzzles of which way round a thing goes, the endgame, and a daily puzzle.
