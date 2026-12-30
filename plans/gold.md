# Clockwork: gold on the pieces that are right

State: agreed by Chris, 2026-12-27. **Changed on 2026-12-30:** after a day of play Chris said that the gold was a help and came too often, and
slightly spoiled a puzzle for one who was working it out. It no longer comes by itself at a dead end, nor anywhere. It is what _Hint_ says
first, and pressed again _Hint_ shows the next piece, as it did. What follows is what was agreed before that.

## Context

Chris resets often, because nothing says whether a plate is heading the right way. The arrows from the blue wheel helped with part of
that. Two rounds of made levels have since shown that what makes a level slow is having to start again. So the game should show which
pieces are right, and it comes before any plan for hundreds of levels, since it changes how hard every level is.

**What your recorded play of the 60 shows:**

- You took off 229 pieces, and **91 of them had been right**. 80 of those were on the 14 levels that took 50 seconds or more.
- Only 43 tries ever joined the red wheel to the blue one and went wrong. Most right pieces came off sooner, with nothing said at all.
- 38 levels in the two rounds had a chain or a belt and nothing rusted on, which is the slowest sort. **14 of them took over a minute.**

## What the player will see

**At a dead end, the pieces that are right turn gold.** A dead end is a plate that can go no further as it is:

- it is joined up and the blue wheel or a dial goes wrong, or it is locked, or it is joined so that it can never come right; or
- nothing left in the tray will go on anywhere.

**What happens then:**

1. About half a second after the piece is let go, so that the wheel is seen to go wrong first, a gold line lights round each piece that is
   right. It is the light that already runs through a train when it comes right, so gold means the one thing everywhere.
2. The line under the plate says _The gold ones are right_, _The gold one is right_ or _None of these is right yet_ for as long as such
   things are said now, and then goes back to what it says today.
3. The gold is bright for a moment and then steady and quieter. It stays until that piece is taken off, and is there again if the piece is
   put back where it was.

**It does not speak anywhere else.** Half-built plates say nothing, so the puzzle is still there to be worked out.

**Why a dead end, and not always:** on your 60 it would have spoken on 13 of the 14 slow levels and only 13 of the other 46, and 59 of the
91 right pieces had been on the plate at a dead end before they came off. Gold as each piece goes on would turn a puzzle into trying
things until one lights.

**The risk is that it makes levels too easy.** The pretend player, which forgets nothing, took off 10 pieces a level with no help, 2 with
this, and 1.4 with gold always. A person will not use it that well, but it is a lot of help. The test below asks about that.

It is on every level of the game and of the trial. Hint, Undo and Clear work as they do now, and it makes no sound.

## The parts

### 1. The rule

- `src/gold.ts`, new: `deadEnd(level, placed)`, by `speeds` and `wanted` in `src/train.ts` and `room` in `src/hint.ts`; and which pieces are
  known to be right.
- **What is gold is always part of one answer.** Four of the game's 75 levels have more than one. The answer with the most on the plate is
  taken, by `nearest` in `src/hint.ts`, from those that hold every gold piece still on, so gold is never taken back while a piece stays on.
  The hint chooses by the same rule, so it never says to take a gold one off.
- `src/game.ts` keeps what is known for the open level, works it out only when the plate changes, and tells of it in a new event. Opening
  another level forgets it. It is not saved: after a reload, only a plate that is at a dead end is gold.
- `src/words.ts` has the three lines, after a refusal, a hint and _Solved_, and before _Locked_ and what is wrong with the dials.

### 2. The picture

- `src/picture.ts`: a gold line round a wheel (`gleams` is there already) and along a chain or a belt, each on its own tier. The level's own
  wheels are never gold.
- **The hard cases, each pictured before anything goes live:** gold on brass at 270 wide; a stack with only its lower wheel right, and the
  same with two wheels of one size; gold beside a blue arrow; a chain; three gold at once.
- If a thin line cannot be read on brass, it goes just outside the teeth, as the light round wheels that would meet does.
- With less motion asked for, it is there at once.

### 3. The test levels

- **20 new levels at `?trial`,** in place of the 20 you have played, all of the slowest sort: a chain or a belt, nothing rusted on. There are
  323 such ideas unused, and every one of the 20 can have a machine or toy of its own.
- The chooser in `scripts/twenty.ts` is told what to choose. It keeps its rules on repeats and look-alikes, now against all 80, and loses
  those about gentle and hard. The 20 already played move to `scripts/trial-second.json`, so that their tally can still be read.
- `src/tally.ts` counts two more things a level: how often it was told at a dead end, and how many gold pieces were taken off for good. So the
  phone does as well as the Mac this time. `scripts/felt.ts` reads the new lines and the old ones.

## What will count as working

Said now, before anything is played.

| Question   | It works if                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Slow ones  | at most 3 of the 20 take over a minute; as things were, about 7 would                                |
| Understood | at most 10 gold pieces are taken off for good; before, about 40 right ones came off after a dead end |
| Not easy   | at most 5 of the 20 are tapped Too easy                                                              |

**How far to trust it.** With no help from the gold, _Slow ones_ would pass 3 times in 100. If the gold cut the long ones to a third, it would
pass 78 in 100. It is set against your own earlier play and not side by side, so some of any gain could be practice.

**And your word counts for more than any of these:** whether it feels like help, or like being told.

- **All three hold, and you like it:** it stays. Next I try larger plates, since help like this may make room for them, and size could be what
  the steps are made of. That is a guess until it is tried.
- **Too easy:** larger plates first, and only then a gold that speaks later.
- **Slow ones or Understood fails:** you say whether it stays. I would take it out before adding anything else.

## Order, and what agreeing this allows

1. Parts 1 and 2 here. Part 3 by the `builder` agent at the same time, on a branch of its own, since it touches other files.
2. You are sent pictures of the gold. I carry on without waiting, unless you say here that you want to choose first.
3. **When every check passes, it is merged and pushed. That puts the gold live in the main game and the 20 new levels live at `?trial`.** The
   site and the code are public. That is the only thing this lets me publish.
4. The write-up of the last 20, which is not committed yet, goes in with it.
5. You play the 20 and send the tally.

**Out of scope:** gold as each piece goes on; a button to ask for it; a Clear that leaves the gold ones; any sound; keeping it in the save;
larger plates; hundreds of levels, or any order for them.

## Verification

- Tests first, seen failing: every kind of dead end; each case with one, some and none right; two dials with one right; a budget at its cap;
  a level with several answers; a gold piece lifted, put back, moved and undone; a chain that goes with its wheel; another level opened; the
  words and their order; the tally's new line, and the old ones read as before.
- New rules in `src/invariants.ts` for the fuzzer: gold is always part of one answer; no dead end is all gold; nothing is gold on a plate that
  was never at one; a hint never lifts a gold piece.
- Every gate in `npm run check`, with fuzz seeds 1-24 on the game and the trial, and the mutation gate on each file touched.
- Pictures: new ones of the cases above. The old ones that show a dead end will change; each is looked at, and no other may move.
- The download will grow a little. Its figure is written again through `/gate-moved`, with by how much. Boot and frame should not move.
- All 20 solved by touch at 270x600. After the push, the live game and the live 20 are played by script: a dead end made on purpose turns the
  right pieces gold, and no others. Nobody will have seen it on a real phone until you do.

## What building it settled

- **The line is outside the teeth, and heavy.** The light that runs through a train come right was tried first. On brass at 270 wide it
  could not be told from the wheel once it was steady, and on a belt it could not be seen at all. Lighting the whole wheel was tried as
  well: everything went one yellow, and which wheel was over which was lost.
- **A chain and a belt have the same light along both edges,** so that a chain is still seen to be a chain.
- **Two wheels of one size on an axle** are told apart by where the line is: right round the steel one where that is right, and showing from
  under it where only the brass one is.
- **It is steady at three fifths of its brightest,** and grows out of the teeth over a third of a second.
- **Whether a piece was gold is told with it when it comes off,** which is how the tally counts those that are thrown away. One put back
  where it was is not counted.
- **The hardest to read** is a chain that is right round two wheels where one of them is not, over a lower wheel of its size that is: the
  teeth inside the chain are lit on the one and dark on the other. The chain is gold all the same, since dark it would be taken to be in
  the wrong place. It comes off when that wheel does, and is not counted as thrown away.
- **What would not go on is not said once something has.** It stayed for its two and a half seconds whatever was done next, and hid this
  line from anyone quick.
- **What the fuzzer does not hold:** that gold is never taken back, and that no hint is to take it off, matter only on the four levels with
  more answers than one, and random play did not come to it in 24 seeds with either broken on purpose. `test/gold.test.ts` plays those four
  until it does.
