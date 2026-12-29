# Clockwork: fewer levels, and a better picture show

State: agreed by Chris, 2026-12-29, from two sketches and a list of what would go. What it came to is under _What was built_.

## Context

With all of `plans/full.md` live, Chris said: "There's a lot of repetition in the machines now. I wonder if we could delete some of the less good
levels so machines are repeated less", and "while the cinema animation is good, it's not as good as the others."

- **The repeats.** Every machine that has to stop was on six levels running, and the picture show on twelve. A toy or a machine of the first part was
  on up to four.
- **The picture show.** Every other machine has somebody solid who does something at each stroke. This one had a flat picture that stood still for a
  second, a shutter that did all of the moving, and an audience cut off in the corner with their backs to us.

The answer to both was: **"Build both, and make the cuts."**

## What there will be

| Part           | Was | Is  | Each thing is on                                          |
| -------------- | --- | --- | --------------------------------------------------------- |
| Toys           | 72  | 48  | two levels, six apart at the least                        |
| Drawings       | 72  | 72  | nothing is drawn twice, so they are left as they are      |
| Stop and start | 72  | 36  | three levels, one in each of three chapters of all twelve |

- **This is instead of as many of each,** which was what `plans/full.md` was for. Twelve machines on three levels each is all there is without repeats.
- **No toy and no machine goes,** and there is a new one, the puppet theatre. What was solved stays solved, and a save that has a level which is gone
  opens at one that is not.
- **What went:** a puzzle that was nearly another (eleven pairs of the toys were three quarters alike, and none are now), one with the most spare holes to guess
  among, and the three whose plates had been said to be poor, _Tight line_, _Star crossed_ and _Tangle_. Nobody had said how any of those that stop
  had felt, so which of them stayed is a judgement.
- **Stop and start is in three chapters,** _The early shift_, _The day shift_ and _The late shift_, each with every machine once and from few pieces to many.

## The two machines

- **The picture show, seen from the side.** The lamp is at the left, the screen at the right and turned to the seats, and whoever is watching faces us. Each film
  has a moment that they answer: a train comes at them, and they duck and lose their popcorn. With a whole wheel the film is a smear, and they are sorry they
  came. Three films, one to a level.
- **The puppet theatre.** The spring turns a crank that lifts and lowers the curtain, and the last wheel takes the scenes by behind it. While the curtain is up the
  scene stands, and its puppets act: a crocodile has a pig's sausages, and is hit with a pan. With a whole wheel the curtain goes up on two halves of two
  scenes, going by, and the puppets are thrown over. Two sit in the boxes at either side, who clap or do not. Three plays, one to a level.

Both are held to the five points in `plans/carved.md`, and to all that `CLAUDE.md` asks of a machine that has to stop.

## What was built

**The levels** are as the table has them. A script (`plans/rough` has none of it, for it was only counting) chose which toys stay: each on two levels, no two of the 48
three quarters alike, and each chapter still easy where it begins and harder where it ends. That changed the list Chris was shown in a few places:

- _Last of all_, _Set in its ways_, _Any old how_ and _Left out in the rain_ stay, and _High wire_, _Loose ends_, _Figure of eight_ and _Cross as you like_ go. The first
  list had cut three levels that tell a new player something, and left a chapter that was no harder where it ended than where it began.
- _The crossing_ and _All together_ are one chapter, _All together_, for each was too short to be one.
- _Curtain up_, _Second house_ and _Intermission_ are the theatre's, and _Popcorn_, _Double bill_ and _Silent film_ the picture show's.
- Of the five with a stamp that Chris played and had put in, _Wait for it_ and _Piece of cake_ are left, and _Sugar rush_ is the third.

**The picture show** has three films: a train that comes at them, a mouse with a balloon that bursts, and a gentleman who is hit with a pie. The other nine are out of the
code, since there is no level for them. The third picture of a film is always all over the screen, which `test/films.test.ts` holds, or there would be nothing to jump at.

**The theatre** has three plays: a pig, its sausages and a crocodile; a cat in armour and a dragon that is put out with a bucket; and a rabbit with a candle and a ghost,
who is a mouse in a sheet. The curtain hangs from a rod on the spring's crank, so that it is up in the middle of a stroke and down in the middle of a jump, and nobody has to
be told what goes wrong with a whole wheel: the scenes go on while it is up.

**What they make of it** is in one place, `src/story.ts`, for both: they are glad, start at the third part, laugh at the last, and are sorry where it cannot be made out. The
figures in `machines/folk.ts` have two more faces for that.
