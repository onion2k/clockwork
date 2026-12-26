# Clockwork: more of it

State: being built, from 2026-12-25. Chris asked for it that evening and would not be there to decide
things, so what is decided here was decided without them, and is theirs to change.

## Context

Chris asked, once the first five machines were in: "spend time making more puzzles", with new machines,
"lots more puzzles", "a new mechanic or two", and a list of levels that is not very busy with more of
them in it. There are 24 levels, six kinds of machine wait in `machines.md`, and the crossed belt in
`belts.md`.

## The new mechanics

- **A belt that crosses,** by the rules in `belts.md`: a chain that turns its two wheels opposite ways. A
  level has one loop at most, and it is a chain or a belt. `belts.md` had both on some: but the tray has one
  place for a loop, the hand one, and the save one shape for it, and a level where two that are put on alike
  turn wheels different ways is a level about telling them apart.
- **A wheel that is rusted on.** It is the level's and not the player's, as the wheel under a dial is: it
  does not come off and nothing goes on it, but a wheel may go over it on its shaft. It
  wants no new rule to be learnt. A puzzle with one is of how to use it or how to keep out of its way.
- **The stepper** is wanted, and comes after these: it changes what a speed is, and a machine has to be
  made that goes by jumps before there is anything to bring into step with one.

## The new machines

Each is two halves that keep time, one beat of the one to one of the other, so that they share all that
says whether they are in step, and any train that goes at any speed, either way round, can drive one. A
chain comes to each half from under the plate, as with the first two.

| Machine    | The spring's half | The player's half | Wrong, it                       |
| ---------- | ----------------- | ----------------- | ------------------------------- |
| Two smiths | a hammer          | the other hammer  | knocks the two heads together   |
| Cuckoo     | the door          | the bird          | bumps its beak on the shut door |
| Skipping   | a rope            | a frog            | trips it                        |
| Two seals  | a seal            | the other seal    | misses the ball                 |

There was to be a marble wheel. Marbles that fall one at a time into cups are too small to be made out at the
size of these, and have to be worked out one by one, where a ball between two seals is one thing going to and
fro. All four stand on a stage: under the boards a red cam and a blue one lift a rod each, and are what the
chains turn, so that what turns and what it does are seen together.

The printing roller, the boat and the dancers of `machines.md` are left for another time: the first is hard
to tell wrong from right at this size, and the other two are much what the trains are.

## The puzzles

Every new level has one thing to bring right, and a machine that is brought into step by it. The levels there
were that have one dial are given a machine too, where one goes; five have two dials and keep them.
_Built:_ a place was found on four of those fourteen, and the other ten keep their dials and what those drive.

They are in chapters, each of which brings in one thing:

| Chapter      | What is in it                             |
| ------------ | ----------------------------------------- |
| Wheels       | the 14 there were, and three more         |
| The chain    | the ten there were, and four more         |
| Rusted on    | 13 with wheels that do not come off       |
| The crossing | 13 with the belt                          |
| All together | 12 with rusted wheels and a chain or belt |

A puzzle is found by search, as the others were: one answer, three wheels or more in most of them, several
wrong ways to try, and room on its plate for a machine large enough to be seen on a phone. The first
of a chapter are easy. Three have a budget, which their search made of those that could be done two ways.

## The list of levels

Chapters, one open at a time, each with how many of its levels are done. In the one that is open the levels
are a grid, three across. It opens at the chapter being played. No level is shut.

## Parts

- [x] **1. Rusted wheels.** The level's data, the rules, the solver, the game, the picture. _Check:_ no answer
      of the levels there were moves.
- [x] **2. The belt.** As `belts.md` has it, parts 1 to 4.
- [x] **3. The four machines.** What each is doing, where it stands, how it is drawn, how it sounds. _Check:_
      at every speed that can be had it is in step for the right one and no other; pictures of each still, wrong
      and right.
- [x] **4. The puzzles,** found, given their machines, and put in their chapters.
      _Built:_ 45 more, so that there are 69, of which 54 have a machine to bring into step. What was looked for
      is in `rough/more-search.mjs`. A test found that a chain over a rusted wheel had been left out of what a
      machine has to stand clear of: two of them were moved.
- [x] **5. The list.** _Check:_ every target 44 px or more at 320x568, 390x844, 844x390, 768x1024 and 1280x800.
- [x] **6. Every gate,** and the frame and the download before and after.
      _Was:_ 0.96 ms a frame, from 1.11, and 185,872 bytes, from 174,995. The mutation gate was made to finish
      again: `CLAUDE.md`, under Gates, says what had it running for hours.
- [ ] **7. Chris plays them.**

## Out of scope

The endgame, a daily puzzle, a speed in figures, two things on one shaft that turn apart, and more than one
chain or one belt to a level.
