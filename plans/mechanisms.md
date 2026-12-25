# Clockwork: something to set working on every level

State: built and played. `plans/machines.md` is what is planned in its place.

## Context

A puzzle solved should set something going, and not only be done. Chris, on
2026-12-25: "Every level should have something. It doesn't have to be as complex as a
person though. Just a mechanism the player is making work."

## How it works

- **It is let into the plate,** in a round frame, where no wheel or chain can ever go and
  none can ever hide it. It takes its room before the ornaments take theirs.
- **A shaft runs to it from every dial,** along the plate and under the wheels.
- **It goes as its dial goes.** Still, it is still. Too slow, it is slow. The wrong way,
  a train backs round its track. So it says what is wrong, as well as what is right.
- **Its lamps are lit when every dial is right,** and light runs down the shaft to it.
- **It is heard only then,** each kind with a sound of its own, under half as loud as a
  wheel put on.
- **The dial stays,** since it is what says how fast and which way.
- **What has a front faces the way its dial should turn,** level by level.

## Which

Twelve kinds, each on two levels, so that none is seen twice in a group. The levels with
two dials have one with a part for each.

| Kind                | Levels | With two dials             |
| ------------------- | ------ | -------------------------- |
| Bell                | 1, 9   | 9: a hammer from each      |
| Carousel            | 2, 12  |                            |
| Fan                 | 3, 14  |                            |
| Train on a track    | 4, 8   | 8: two trains              |
| Fish in a pond      | 5, 11  | 11: two                    |
| Planets             | 6, 15  |                            |
| Butterfly           | 7, 16  |                            |
| Pump, and its water | 10, 17 |                            |
| Music box           | 13, 20 | 13: the drum, and a dancer |
| Lighthouse          | 18, 23 |                            |
| Owl                 | 19, 22 | 19: an eye from each       |
| Ship on the waves   | 21, 24 |                            |

The owl is what "an eye that opens" came to be: its eyes are heavy until the level is
solved, and then open, and blink.

## The levels it changed

- **Six are new puzzles.** 14, 20, 22 and 23 had no room for anything worth looking at.
  21 and 24 had the room, but a chain could lie over it. They are Fair wind, Odd one out,
  Far and wide, Night shift, The long way and Last of all, and each has one answer.
- **Six are the same puzzle, moved on the plate for the room:** 2, 3, 5 and 9 slid along it, and 8
  and 19 turned about. The same wheels fit, and the answers are the same.
- **21 has one dial now.** The search found no new plate with two dials and a chain that leaves
  a round of 9 clear of every chain there could be. 19 has both, and is the only one.

## Parts

- [x] **1. The place.** `room.ts` and `stand.ts`, with a gate that refuses a level with less
      room than 9. The least there is now is 9.0, on level 7, and the most 17.
- [x] **2. The twelve kinds.** `toy.ts` for what each is doing, and `toys.ts` for how it is
      drawn.
- [x] **3. A sound for each.** Nobody has listened to them.
- [x] **4. Chris plays it.** Is each one plain at a glance on the phone? Does it make solving
      a level feel like something done? Is any of the sounds a nuisance after a minute?
      Played on 2026-12-25: "There isn't much of a connection between the puzzle and the
      mechanism on any of the puzzles."

## What they cost

A frame at the standard view is 1.12 ms, as it was. The download went from 153,287 bytes to
164,446. Opening a level takes 41 ms at the most, on this Mac, as its toy is made then.

## Not known yet

- **Seen on a phone.** Only at a phone's size, on this Mac.
