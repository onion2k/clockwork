/**
 * The working of the levels gate: that every level can be solved, that a
 * budget's par can be beaten, that no plate can be laid whose teeth do not
 * line up, and that neither the answers nor how often luck finds one has
 * moved without being written down. `levels-check.ts` is the command.
 *
 * Nothing here has a tolerance: the solver and the luck are the same every
 * time, so both are held exactly.
 */
import { weekdayOf, idOfDay, SHOWN, type Stored } from '../src/days';
import { resembles } from '../src/draughtsman';
import { Drawing, likeness } from '../src/drawing';
import {
  bedTurns,
  crankTurns,
  guideOf,
  isDrawn,
  isHalt,
  isTrio,
  loopsOf,
  pinionR,
  sameFraction,
  type CrankedPlan,
  type Dial,
  type Fraction,
  type Level,
  type Size,
} from '../src/level';
import { linesUp } from '../src/phase';
import { seeded, type Random } from '../src/random';
import { amiss } from '../src/seat';
import { answers } from '../src/solve';
import { LEAST_ROOM, stand } from '../src/stand';
import {
  dialRight,
  chainsOf,
  fits,
  fixed,
  isChain,
  allRight,
  speeds,
  stands,
  wheelsOf,
  type Chain,
  type Part,
  type Piece,
  type Refusal,
  type Tier,
} from '../src/train';
import { alike, finished } from './alike';
import { ways } from './ways';

/** `src/answers.json`: every answer to every level, by its id. */
export type Answers = Record<string, Piece[][]>;
/** `scripts/levels-baseline.json`: the share of random tries that solve each level. */
export type Randoms = Record<string, number>;

export interface Figures {
  answers: Piece[][];
  random: number;
}

/** What says whether a wheel goes on: the rules', and a test's own where it wants a plate the room would not hold. */
export type Fits = (level: Level, placed: readonly Part[], part: Part) => Refusal | null;

/** How many times a level is tried at random: enough for the figure to mean something to a tenth of a percent or so. */
export const TRIES = 6000;

const SIZES: Size[] = [1, 2, 3, 4];

/** Whether the tray holds all of these wheels at once. */
function held({ tray }: Level, parts: readonly Part[]): boolean {
  if (tray.kind === 'budget') return parts.length <= tray.cap;
  return SIZES.every((s) => parts.filter((p) => p.size === s).length <= tray.sizes.filter((t) => t === s).length);
}

/** Every part there is that fits on the empty plate, a size once however many of it the tray holds. */
function everyPart(level: Level, tiers: readonly Tier[] = [0, 1], goes: Fits = fits): Part[] {
  return level.holes.flatMap((_, hole) =>
    tiers.flatMap((tier) =>
      SIZES.map((size) => ({ hole, tier, size })).filter((p) => held(level, [p]) && !goes(level, [], p)),
    ),
  );
}

/** Every chain there could be: either tier, between any two holes. Which of them will go on is for the rules. */
function everyChain(level: Level): Chain[] {
  return ([0, 1] as Tier[]).flatMap((tier) =>
    level.holes.flatMap((_, from) => level.holes.map((_, to) => ({ tier, from, to })).slice(from + 1)),
  );
}

/** Every place there could be for a wheel that ticks, which goes only on top. Whether it has a wheel to go on is for the rules. */
const everyStepper = (level: Level): Part[] => level.holes.map((_, hole) => ({ hole, tier: 1, size: 2, ticks: true }));

/**
 * How often someone who places parts blindly solves a level: any part from
 * what is left in the tray, anywhere it fits, until the level is solved or
 * nothing more will go on. A budget stops at its cap. A chain is one of the
 * parts whenever there are two wheels it fits, which the level's own may be,
 * and a wheel that ticks whenever there is another for it to go on.
 */
export function luck(level: Level, tries = TRIES, random: Random = seeded(1)): number {
  const all = everyPart(level);
  const chains = everyChain(level),
    steppers = everyStepper(level);
  // whether two wheels can be on together does not depend on anything else, so it is asked once for each pair
  const goes = new Map(all.map((a) => [a, new Set(all.filter((b) => !fits(level, [a], b)))]));
  let hits = 0;
  for (let i = 0; i < tries; i++) {
    const placed: Piece[] = [];
    let can = all;
    let links = level.chains ? chains.filter((c) => !fits(level, [], c)) : [];
    let ticking = level.steps ? steppers.filter((p) => !fits(level, [], p)) : [];
    // wheels, then chains, then what ticks, so that a level with none of those draws the same numbers as before there were any
    while (can.length + links.length + ticking.length) {
      const at = Math.floor(random() * (can.length + links.length + ticking.length));
      const piece = [can[at], links[at - can.length], ticking[at - can.length - links.length]].find(Boolean)!;
      placed.push(piece);
      // which half of the beat a stepper goes in is a tap away, so every dial right is as good as solved to one who is blind
      if (allRight(level, placed)) {
        hits++;
        break;
      }
      const wheels = wheelsOf(placed).filter((p) => !p.ticks),
        ticked = wheelsOf(placed).length - wheels.length,
        stepped = ticked > 0;
      // a chain on has its say about every wheel still to come, once: nothing put on later changes what it says. What ticks has
      // it each time, for it will have one wheel in its teeth and no more
      can =
        isChain(piece) || stepped
          ? can.filter((p) => held(level, [...wheels, p]) && !fits(level, placed, p))
          : can.filter((p) => goes.get(piece)!.has(p) && held(level, [...wheels, p]));
      links = chainsOf(placed).length < level.chains ? chains.filter((c) => !fits(level, placed, c)) : [];
      ticking = level.steps > ticked ? steppers.filter((p) => !fits(level, placed, p)) : [];
    }
  }
  return hits / tries;
}

/**
 * A filling of one tier from the tray whose teeth cannot all line up, or null
 * where there is none. Each tier is enough by itself: whatever else is on the
 * plate, the wheels of one tier could have been laid without it.
 *
 * The room as it is holds no such loop: the smallest, a rhombus on two 3-4-5s,
 * is wider than it is. This is here for the day the room or the holes change.
 */
export function loopAgainst(level: Level, goes: Fits = fits): Part[] | null {
  for (const tier of [0, 1] as Tier[]) {
    const parts = everyPart(level, [tier], goes);
    const fill = (hole: number, placed: Part[]): Part[] | null => {
      if (hole === level.holes.length) return linesUp(level, placed) ? null : placed;
      let bad = fill(hole + 1, placed);
      for (const part of parts) {
        if (bad) break;
        if (part.hole !== hole || !held(level, [...placed, part]) || goes(level, placed, part)) continue;
        bad = fill(hole + 1, [...placed, part]);
      }
      return bad;
    };
    const bad = fill(1, []);
    if (bad) return bad;
  }
  return null;
}

export function work(level: Level): Figures {
  return { answers: answers(level), random: luck(level) };
}

export function named(level: Level, piece: Piece): string {
  const at = (hole: number) => level.holes[hole].join(',');
  const what = isChain(piece)
    ? `a chain from ${at(piece.from)} to ${at(piece.to)}`
    : `a ${piece.size} at ${at(piece.hole)}`;
  return `${what} ${piece.tier ? 'upper' : 'lower'}`;
}

/**
 * How far a hole must be from the rim of a wheel that nobody can lift, where the smallest wheel is one from its middle to its
 * rim: as far as such a wheel would be in the teeth of the other. Any nearer and it is only of use on the other tier, and is
 * partly hidden, which is a thing to be found that is no puzzle.
 */
const CLEAR_OF_RIM = 1;

/** What is wrong with the levels themselves, whatever was written down before: none of these may be written over. */
export function faults(levels: readonly Level[], figures: readonly Figures[], goes: Fits = fits): string[] {
  return levels.flatMap((level, i) => {
    const out: string[] = [];
    const fail = (why: string) => out.push(`${level.id}: ${why}`);
    if (levels.findIndex((l) => l.id === level.id) !== i) fail('two levels share this id');
    // the answers come fewest wheels first, and par and the cap are of wheels
    const first = figures[i].answers.at(0);
    const best = first && wheelsOf(first).length;
    if (best === undefined) fail('no answer');
    else if (level.tray.kind === 'budget' && level.tray.par < best + 1)
      fail(`par ${level.tray.par} is not at least one over the best, ${best}`);
    const own = stands(level);
    if (own) fail(`one of its own wheels cannot stand where it is: ${own}`);
    // a wheel that is rusted on may turn from the start, and be what there is to begin from
    // and each of the two ways, where the spring's wheel changes over
    const ways = level.over ? [level, level.over] : [level];
    const turns = ways.some((way) => {
      const bare = speeds(way, []);
      return bare === 'locked' || way.dials.some(({ hole }) => bare[hole]);
    });
    if (turns) fail('a dial turns with nothing put on');
    const takes = new Set(everyPart(level, [0, 1], goes).map((p) => p.hole));
    level.holes.forEach((_, hole) => {
      if (hole && !takes.has(hole) && !fixed(level).some((w) => w.hole === hole))
        fail(`nothing the tray has can ever go at ${level.holes[hole].join(',')}`);
    });
    level.holes.forEach(([x, y], hole) => {
      if (fixed(level).some((w) => w.hole === hole)) return;
      const under = fixed(level).some((w) => {
        const [u, v] = level.holes[w.hole];
        return Math.hypot(u - x, v - y) < w.size + CLEAR_OF_RIM;
      });
      if (under) fail(`the hole at ${x},${y} is under the rim of a wheel that is the level’s`);
    });
    const loop = ways.map((way) => loopAgainst(way, goes)).find(Boolean);
    if (loop) fail(`the teeth cannot line up with ${loop.map((p) => named(level, p)).join(', ')}`);
    return out;
  });
}

/**
 * What is wrong with what the levels set working: a level that has nothing for its dials to drive, or none of the room
 * for it, or a rig that is over something, or whose chains are not seen, or whose drawing a wrong wheel makes too, or whose
 * garden has no pattern and lets a wrong wheel by. Slid along its plate, or turned on it, a level is the same puzzle, and often has the room it had not.
 */
export function idle(levels: readonly Level[]): string[] {
  return levels.flatMap((level) => {
    if (level.rig)
      return [
        ...amiss(level).map((why) => `${level.id}: ${why}`),
        ...misdrawn(level),
        ...missed(level),
        ...lopsided(level),
      ];
    if (!level.toy) return [`${level.id}: its dials set nothing working`];
    const at = stand(level);
    if (!at) return [`${level.id}: there is no place for the ${level.toy}`];
    return at.r < LEAST_ROOM
      ? [`${level.id}: the ${level.toy} has room for ${at.r.toFixed(1)}, and ${LEAST_ROOM} is the least`]
      : [];
  });
}

/** How like the right drawing one that another speed makes may be, from 0 to 1: more than this, and a wheel that is wrong looks right. */
export const ALIKE = 0.7;

/** Every speed that each of a level's last wheels can be made to go at on its plate, nought among them, by how it is said. */
function speedsOn(level: Level): Map<string, Fraction>[] {
  const made = level.dials.map(() => new Map<string, Fraction>());
  answers(level, undefined, (turning) => {
    level.dials.forEach(({ hole }, i) => {
      const at = turning[hole] ?? { n: 0, d: 1 };
      made[i].set(`${at.n}/${at.d}`, at);
    });
  });
  return made;
}

/** What is wrong with what a level's wheels draw: a speed that can be come to on its plate, and is not the one that is wanted, and makes a drawing that could be taken for the right one. */
export function misdrawn(level: Level): string[] {
  if (!level.rig || !isDrawn(level.rig)) return [];
  const made = speedsOn(level);
  return level.dials.flatMap(({ want }, i) =>
    [...made[i]].flatMap(([said, at]) => {
      if (sameFraction(at, want)) return [];
      const like = level.rig?.kind === 'draughtsman' ? resembles(level, at.n / at.d) : likeness(level, i, at.n / at.d);
      return like > ALIKE
        ? [`${level.id}: a last wheel at ${said} makes ${percent(like)} of the drawing that is for ${want.n}/${want.d}`]
        : [];
    }),
  );
}

/**
 * The most speeds a last wheel may be able to go at that are wrong, in a garden with no pattern: there is nothing but the
 * stones to say which is right, and with more ways than this to be wrong that is guesswork.
 */
export const WRONGS = 3;
/**
 * From how many places, evenly round its crank, a wrong rake is begun. What goes round every stone may do it from a very few
 * of them: at 24 a garden was passed that one wrong wheel in fifty got by in.
 */
const BEGINS = 720;
/**
 * At how many places in each turn of the bed it is asked whether it is up on a stone. It need not be many, for a stone is
 * wide: with six times as many it is clear for as long, to a hundredth. Asked less often it can only seem clear for longer,
 * which is the strict way to be wrong.
 */
const LOOKED = 120;

/**
 * The longest that a last wheel at this speed can go with its rake up on no stone, in turns of the bed. A wrong wheel may go
 * on at any moment, with its crank anywhere on its round and the bed anywhere on its own, so each way round the crank is
 * followed for two turns, and the longest that it is clear for in them is from the worst moment there is to begin.
 */
function clearFor(drawing: Drawing, i: number, speed: number): number {
  const plan = drawing.plan,
    crank = drawing.cranks[i],
    way = Math.sign(bedTurns(plan)),
    bed = Math.abs(bedTurns(plan)) * (plan.kind === 'slate' ? 1 : pinionR(plan)),
    // a long bed is the same again once its stones are
    turn = drawing.round ? 2 * Math.PI : crank.stones,
    turns = (speed * crankTurns(plan.cranks[i])) / bed;
  let longest = 0;
  for (let from = 0; from < BEGINS; from++) {
    let last = 0;
    for (let k = 0; k <= 2 * LOOKED; k++) {
      const gone = (k / LOOKED) * turn,
        angle = (from / BEGINS) * 2 * Math.PI - gone * turns;
      const up = plan.cranks[i].pens.some((pen) => crank.mounted(pen, ...crank.tip(pen, gone * way, angle)));
      if (!up && k < 2 * LOOKED) continue;
      longest = Math.max(longest, k - last);
      last = k;
    }
  }
  return longest / LOOKED;
}

/**
 * What is wrong with a garden that has no pattern, where only the stones say that a wheel is wrong: a wrong speed that can
 * be come to on its plate and does not lift its rake onto one within a turn of the bed, more wrong speeds than would leave
 * anything but guesswork, or something in the middle, which a wrong rake is not lifted over.
 */
export function missed(level: Level): string[] {
  if (guideOf(level) === 'pressed') return [];
  const plan = level.rig as CrankedPlan,
    { middle } = plan.garden!,
    drawing = new Drawing(plan, level),
    made = speedsOn(level);
  const out =
    middle === 'none' ? [] : [`${level.id}: a wrong rake is not lifted over the ${middle} in the middle of its garden`];
  level.dials.forEach(({ want }, i) => {
    const wrong = [...made[i]].filter(([, at]) => at.n !== 0 && !sameFraction(at, want));
    if (wrong.length > WRONGS)
      out.push(
        `${level.id}: a last wheel can go at ${wrong.length} wrong speeds, ${wrong.map(([said]) => said).join(', ')}, and ${WRONGS} is the most`,
      );
    for (const [said, at] of wrong) {
      const clear = clearFor(drawing, i, at.n / at.d);
      if (clear >= 1)
        out.push(`${level.id}: a last wheel at ${said} can go ${clear.toFixed(2)} turns of the bed round every stone`);
    }
  });
  return out;
}

/**
 * What is wrong with a level with three who keep time, where the point is that one of its two wheels is seen and heard to be
 * wrong while the other is right: either way round there has to be a train on its plate that does that. One that only ever
 * turns at the right speed or stands shows nothing that is wrong. And a wheel that is right by itself is something to keep, so on no
 * more than half of the trains that have it so may that be by a way that no answer has, which would have to come off again (`plans/pair.md`).
 */
export function lopsided(level: Level): string[] {
  if (!level.rig || !isTrio(level.rig)) return [];
  const found = answers(level).map((on) => new Set(on.map((p) => JSON.stringify(p)))),
    /** Whether it would still be right with nothing on the plate but what one of the answers has there. */
    stays = (on: readonly Piece[], dial: Dial) =>
      found.some((has) => {
        const left = speeds(
          level,
          on.filter((p) => has.has(JSON.stringify(p))),
        );
        return left !== 'locked' && dialRight(dial, left[dial.hole]);
      }),
    // how often each of the two is right by itself, how often the other is going then, and how often it is not to stay
    alone = [0, 1].map(() => ({ all: 0, seen: 0, lost: 0 }));
  answers(level, undefined, (turning, on) => {
    const right = level.dials.map((dial) => dialRight(dial, turning[dial.hole]));
    for (const i of [0, 1]) {
      if (!right[i] || right[1 - i]) continue;
      alone[i].all++;
      if (turning[level.dials[1 - i].hole]) alone[i].seen++;
      if (!stays(on, level.dials[i])) alone[i].lost++;
    }
  });
  return (['blue', 'yellow'] as const).flatMap((one, i) => {
    const { all, seen, lost } = alone[i];
    if (!seen)
      return [`${level.id}: the ${one} wheel is never right with the ${i ? 'blue' : 'yellow'} one going wrong`];
    return lost * 2 > all
      ? [`${level.id}: the ${one} wheel is right by itself ${all} ways, and ${lost} of them are no part of an answer`]
      : [];
  });
}

/**
 * What is wrong with a level whose rig has to stop: the wheel that stops is only wanted there because a whole one in its place
 * spoils what it makes. So some train of whole ones has to move the row, and the way that it should go, or there is nothing to
 * see that by, and the wheel that ticks is again one that might as well be any other (`plans/stamp.md`).
 *
 * With two that take turns it is asked of each dial (`plans/shifting.md`), for each has a goat of its own, and one that never
 * waits is what falls in. A whole one is never right, at whatever speed, since a dial that ticks is asked for its beat too.
 */
export function needless(level: Level): string[] {
  if (level.steps === 2) return unshown(level);
  if (!level.rig || !isHalt(level.rig)) return [];
  const [{ want }] = level.dials,
    all = ways(level);
  if (!all.length)
    return [`${level.id}: no train of whole wheels moves the belt, so that nothing shows why it should stop`];
  return all.some(({ turns }) => Math.sign(turns.n) === Math.sign(want.n))
    ? []
    : [`${level.id}: whole wheels only ever turn it the wrong way, so that nothing shows why it should stop`];
}

/**
 * What is wrong with a level whose two wheels take turns, where whole ones never have both dials going at once: two who meet
 * are what says that there is room for one, and a player should come to it by trying (`plans/chapters.md`). The one that says
 * how it is played has said so, and has too little in its tray for it.
 */
export function unmet(level: Level): string[] {
  if (level.steps !== 2 || level.tells) return [];
  let met = 0;
  answers(level, undefined, (turning) => {
    if (level.dials.every(({ hole }) => turning[hole] && !turning[hole].beat)) met++;
  });
  return met
    ? []
    : [`${level.id}: no train of whole wheels has both its dials going at once, so that nobody is seen to meet`];
}

/** Each dial of a level with two steppers that no train of whole wheels turns the way that it should go. */
function unshown(level: Level): string[] {
  const seen = new Set<number>();
  answers(level, undefined, (turning) =>
    level.dials.forEach(({ hole, want }, i) => {
      const at = turning[hole];
      if (at && !at.beat && Math.sign(at.n) === Math.sign(want.n)) seen.add(i);
    }),
  );
  return level.dials.flatMap(({ hole }, i) =>
    seen.has(i)
      ? []
      : [
          `${level.id}: no train of whole wheels turns the dial at ${level.holes[hole].join(',')} the way it should go, so that nothing shows why it should wait`,
        ],
  );
}

/**
 * What is wrong with a level whose spring's wheel changes over (`plans/shifting.md`): it is judged by exact speed both ways, so
 * no train that is not an answer may turn the blue wheel the right way both times at whatever speeds, for that would look
 * right and be refused; and it has one answer. Every train of its tray that turns anything is one the solver looks at.
 */
export function homeAgain(levels: readonly Level[]): string[] {
  return levels.flatMap((level) => {
    const { over } = level;
    if (!over) return [];
    const [{ hole, want }] = level.dials,
      [{ want: back }] = over.dials,
      wrong = new Set<string>(),
      said = (at: Fraction) => `${at.n}/${at.d}`;
    const found = answers(level, undefined, (turning, _on, up) => {
      const out = turning[hole],
        home = up![hole];
      if (!out || !home || Math.sign(out.n) !== Math.sign(want.n) || Math.sign(home.n) !== Math.sign(back.n)) return;
      if (!sameFraction(out, want) || !sameFraction(home, back)) wrong.add(`${said(out)} and back at ${said(home)}`);
    }).length;
    const out = [...wrong].map(
      (at) => `${level.id}: a train turns the blue wheel the right way both times, out at ${at}, and is not an answer`,
    );
    if (found !== 1) out.push(`${level.id}: ${found} answers, and 1 is to`);
    return out;
  });
}

/** The fewest ways there may be of reaching the blue wheel where the spring waits, and the most of them that may be right: one in this many. */
export const WAYS = 5,
  SHARE = 4;

/**
 * What is wrong with a level whose spring waits (`plans/waits.md`): nothing is to be had there by trying, and the question is
 * only which way the blue wheel will turn, so a guess has to be able to fail. Every way of reaching that wheel turns it at the
 * speed that is wanted, one way or the other; one is right and is the one answer; and of five ways or more a quarter at
 * most are right.
 */
export function unfair(level: Level): string[] {
  if (!level.waits) return [];
  const out: string[] = [],
    fail = (why: string) => out.push(`${level.id}: ${why}`);
  const [{ want }] = level.dials,
    all = ways(level),
    right = all.filter((w) => w.right).length,
    said = ({ n, d }: Fraction) => `${n}/${d}`;
  const other = all.find(({ turns }) => Math.abs(turns.n) !== Math.abs(want.n) || turns.d !== want.d);
  if (other) fail(`a way turns the blue wheel at ${said(other.turns)}, and only ${said(want)} or its backwards may be`);
  if (right !== 1) fail(`${right} ways turn the blue wheel as it should go, and 1 is to`);
  const found = answers(level).length;
  if (found !== 1) fail(`${found} answers, and 1 is to`);
  if (all.length < WAYS) fail(`${all.length} ways of reaching the blue wheel, and ${WAYS} are the fewest`);
  if (right * SHARE > all.length) fail(`${right} of its ${all.length} ways are right, and a quarter is the most`);
  return out;
}

/**
 * How many wheels more the only way takes where a wheel is missing, than the shortest with it. One more could be had by
 * fiddling; two is another way round, which is what is asked of the player (`plans/makedo.md`).
 */
export const DETOUR = 2;

/**
 * What is wrong with a level whose tray has lost a wheel: the empty place says that a way is closed, so that there is to be one
 * way and no other, and the wheel put back has to open a shortcut that is that much shorter and that goes by it. `found` is
 * every answer to the level as it is.
 */
export function hollow(level: Level, found: readonly Piece[][]): string[] {
  const { tray } = level;
  if (tray.kind !== 'parts' || !tray.lost) return [];
  const { lost } = tray,
    out: string[] = [],
    fail = (why: string) => out.push(`${level.id}: ${why}`);
  if (found.length !== 1) fail(`${found.length} answers, and 1 is to`);
  const short = answers({ ...level, tray: { kind: 'parts', sizes: [...tray.sizes, lost] } }).at(0);
  if (!found.length || !short) return out;
  const of = (size: Size) => wheelsOf(short).filter((p) => !p.ticks && p.size === size).length;
  if (of(lost) <= tray.sizes.filter((s) => s === lost).length)
    fail(`the shortest way with the ${lost} back does not use it`);
  const long = wheelsOf(found[0]).length,
    most = long - DETOUR;
  if (wheelsOf(short).length > most)
    fail(
      `with the ${lost} back the shortest way takes ${wheelsOf(short).length} wheels, and ${most} or fewer are wanted`,
    );
  return out;
}

/**
 * What a level that may be solved any way has to be: enough ways that there is a choice, so few of the best that finding it
 * is something, and par one over that, which is what the line says of a longer way ("fewer would do it") and has to be so.
 */
export const CHOICES = 10,
  CLEVEREST = 2,
  PAR_OVER = 1;

/** What is wrong with a level with a budget, where `found` is every answer to it within the cap, fewest wheels first. */
export function narrow(level: Level, found: readonly Piece[][]): string[] {
  const { tray } = level;
  if (tray.kind !== 'budget') return [];
  const out: string[] = [],
    fail = (why: string) => out.push(`${level.id}: ${why}`);
  if (found.length < CHOICES) fail(`${found.length} ways within the cap, and ${CHOICES} are the fewest`);
  if (!found.length) return out;
  const best = wheelsOf(found[0]).length,
    at = found.filter((a) => wheelsOf(a).length === best).length;
  if (at > CLEVEREST) fail(`${at} ways with ${best} wheels, and ${CLEVEREST} are the most`);
  if (tray.par !== best + PAR_OVER) fail(`par ${tray.par} is not one over the best, ${best}`);
  return out;
}

/**
 * What a level draws, as something to be told from what another does: a picture by its name, and a pattern by how many
 * loops there are in it and what makes them; null where it draws nothing. No two levels draw the same.
 */
export function drawingOf(level: Level): string | null {
  const { rig } = level;
  if (!rig || !isDrawn(rig)) return null;
  if (rig.kind === 'draughtsman') return rig.picture;
  return JSON.stringify([
    rig.kind,
    ...rig.cranks.map((crank, i) => [
      rig.kind === 'slate'
        ? loopsOf(rig, crank, level.dials[i].want).n
        : Math.round(new Drawing(rig, level).cranks[i].again),
      Math.round(rig.kind === 'slate' ? crank.out : 0),
      ...crank.pens.map(({ swing, across }) => [Math.round(swing), across]),
    ]),
  ]);
}

/** Whether a level's tray is one for a Saturday: a wheel lost from it, or any wheels at all. */
const trayed = ({ tray }: Level) => tray.kind === 'budget' || tray.lost !== undefined;

/**
 * What each day of the week has (`plans/days.md`), from Monday, and how it is said of one that has it not. A wheel lost
 * and a budget are Saturday's alone, and waiting is Sunday's.
 */
const SORTS: readonly [is: (l: Level) => boolean, has: string][] = [
  [(l) => !l.chains && !l.steps, 'is wheels alone, with no loop and no wheel that ticks'],
  [(l) => l.chains === 1 && !l.crossed, 'has a chain'],
  [(l) => l.crossed, 'has a crossed belt'],
  [(l) => !!l.rig && isDrawn(l.rig), 'draws'],
  [(l) => !!l.rig && isHalt(l.rig) && !!l.steps, 'has a machine that has to stop, and a wheel that ticks'],
  [trayed, 'has a tray with a wheel lost, or a budget'],
  [(l) => l.waits, 'waits to be let go'],
];

/** What is wrong with the sorts of the store's days, which are in its order, from a Monday. */
export function weekdays(days: readonly Level[]): string[] {
  return days.flatMap((level, i) => {
    const day = weekdayOf(i),
      [is, has] = SORTS[i % 7];
    const out = is(level) ? [] : [`${level.id}: a ${day} ${has}`];
    if (day !== 'Saturday' && trayed(level)) out.push(`${level.id}: only a Saturday has a wheel lost or a budget`);
    if (day !== 'Sunday' && level.waits) out.push(`${level.id}: only a Sunday waits`);
    return out;
  });
}

/** What is wrong with the days' names: each has one, which is no other day's and no level's. */
export function titles(days: readonly Level[], levels: readonly Level[]): string[] {
  const plain = (name: string) => name.trim().toLowerCase(),
    taken = new Set(levels.map((l) => plain(l.name)));
  return days.flatMap(({ id, name }, i) => {
    if (!plain(name)) return [`${id}: it has no name`];
    const first = days.findIndex((d) => plain(d.name) === plain(name));
    if (first < i) return [`${id}: its name, ${name}, is ${days[first].id}’s too`];
    return taken.has(plain(name)) ? [`${id}: its name, ${name}, is a level’s`] : [];
  });
}

/** What of a level's is seen to be worked, which is not to be seen twice in the days that are shown. */
function worked(level: Level): [key: string, said: string] | null {
  const { toy, rig } = level;
  if (toy) return [`toy ${toy}`, toy];
  if (!rig) return null;
  const drawing = drawingOf(level);
  return drawing ? [`drawing ${drawing}`, `drawing ${drawing}`] : [`machine ${rig.kind}`, rig.kind];
}

/**
 * What is wrong with how the days come round: the store is whole weeks, or a sort would slip off its day, and no toy,
 * machine or drawing is seen twice within any run of as many days as are shown, going round its end as well.
 */
export function repeats(days: readonly Level[]): string[] {
  const { length } = days,
    out: string[] = [];
  if (length % 7) out.push(`the store is ${length} days, which is no whole number of weeks`);
  if (length < SHOWN) out.push(`the store is ${length} days, and goes round before ${SHOWN} have been`);
  const seen = days.map(worked);
  seen.forEach((one, i) => {
    for (let j = 0; one && j < i; j++) {
      const apart = Math.min(i - j, length - (i - j));
      if (seen[j]?.[0] === one[0] && apart < SHOWN)
        out.push(`${days[i].id}: the ${one[1]} is on ${days[j].id} too, ${apart} days off`);
    }
  });
  return out;
}

/** The most of one day that may be the same as another, or as a level, when both are done. */
export const COPY = 0.75;

/**
 * What is wrong with what the days look like when they are done: none is more than three quarters another, or one of the
 * game's levels, however it is turned or mirrored. `found` is every answer to each day, and `known` to each level.
 */
export function copies(
  days: readonly Level[],
  found: readonly (readonly (readonly Piece[])[])[],
  levels: readonly Level[],
  known: Readonly<Partial<Record<string, readonly (readonly Piece[])[]>>>,
): string[] {
  const done = days.flatMap((level, i) =>
      found[i].length ? [{ id: level.id, train: finished(level, found[i][0]) }] : [],
    ),
    others = levels.flatMap((level) => {
      const answer = known[level.id]?.[0];
      return answer ? [{ id: level.id, train: finished(level, answer) }] : [];
    });
  return done.flatMap(({ id, train }, i) =>
    [...done.slice(0, i), ...others].flatMap((other) => {
      const same = alike(train, other.train, true, COPY);
      return same > COPY ? [`${id}: ${percent(same)} the same as ${other.id} when it is done`] : [];
    }),
  );
}

/**
 * All that is wrong with the store of days: each asked what a level of its sort is asked, its answers held exactly to
 * those it is written with, and the store as a whole held to its own rules. `found` is each day worked out.
 */
export function almanac(
  store: readonly Stored[],
  found: readonly Figures[],
  levels: readonly Level[],
  known: Answers,
): string[] {
  const days = store.map(({ level }, i) => ({ ...level, id: idOfDay(i) })),
    written = Object.fromEntries(days.map(({ id }, i) => [id, store[i].answers as Piece[][]])),
    // how often luck finds one is not kept for these, and is held to itself
    lucky = Object.fromEntries(days.map(({ id }, i) => [id, found[i].random]));
  return [
    ...faults(days, found),
    ...idle(days),
    ...days.flatMap(unfair),
    ...days.flatMap(needless),
    ...days.flatMap((level, i) => [...hollow(level, found[i].answers), ...narrow(level, found[i].answers)]),
    ...changes(days, found, written, lucky),
    ...weekdays(days),
    ...titles(days, levels),
    ...repeats(days),
    ...copies(
      days,
      found.map((f) => f.answers),
      levels,
      known,
    ),
  ];
}

export const percent = (share: number | undefined) =>
  share === undefined ? 'none' : `${Number((share * 100).toFixed(2))}%`;

/** A line for each figure that is not what was written down, saying what moved from what to what. */
export function changes(
  levels: readonly Level[],
  figures: readonly Figures[],
  was: Answers,
  randoms: Randoms,
): string[] {
  const out = levels.flatMap(({ id }, i) => {
    const lines: string[] = [];
    const now = figures[i];
    const before = was[id] as Piece[][] | undefined;
    // compared piece by piece, so that how the file is laid out, or the order of a piece's fields, is no change
    const figured = (p: Piece) => (isChain(p) ? ['chain', p.tier, p.from, p.to] : [p.hole, p.tier, p.size, !!p.ticks]);
    const text = (set: Piece[][]) => JSON.stringify(set.map((a) => a.map(figured)));
    if (!before || text(before) !== text(now.answers)) {
      const same = before?.length === now.answers.length ? ', and not the same ones' : '';
      lines.push(`${id}: answers ${before?.length ?? 'none'} -> ${now.answers.length}${same}`);
    }
    if (randoms[id] !== now.random) lines.push(`${id}: random ${percent(randoms[id])} -> ${percent(now.random)}`);
    return lines;
  });
  const gone = [...new Set([...Object.keys(was), ...Object.keys(randoms)])];
  for (const id of gone.filter((g) => !levels.some((l) => l.id === g)))
    out.push(`${id}: in the files, and no such level`);
  return out;
}
