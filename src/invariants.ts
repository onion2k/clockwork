/**
 * What must always be true of the game, however it has been played: the
 * rules that, broken, are a bug whatever the feature was.
 *
 * Every wheel fits with the others there, and the chain with them all, and
 * neither is lost or doubled between the plate, the hand and the tray. A
 * stepper is counted as the chain is, is on top of a wheel, and has one wheel
 * only in its teeth, which that one is in, or has its gap toward one that
 * turns while it does not.
 * Locked and solved are what the rules say of the plate. Every angle is a
 * number, and on a plate that is not locked every two wheels that mesh are in
 * each other's teeth, and every two on a chain in its links, turning or not.
 * The machine round the puzzle never says what is not so, a level's toy goes
 * as its dials go, and a rig's two trains are never in one another. A stone is marked as run over only by a wheel that
 * turns and is wrong, and a garden with nothing but its stones has no arrow lit.
 * What is asked of a wheel is what it would do in every answer that has all
 * that is on, and nothing is asked of one that turns.
 * What is gold is on the plate, and all of it is right together: some one
 * answer has it. At a dead end that answer has no more on, and something is
 * left that is wrong. No hint is to take a gold one off.
 * While the spring of a level that waits is held, nothing on it turns or shudders, and it is not solved, locked or gold;
 * what the plate says of those is true only while it runs.
 * Where the spring's wheel changes over, the plate says how it goes with that wheel as it stands; while it is between the
 * tiers nothing else turns, and nothing is locked; the dog is somewhere between home and the far end; one that is solved
 * reads right in either half; and what fits is the same in both.
 * The undo list is within its limit. The save has the plate that is on the
 * table, and no record better than can be, and nothing of a day that has gone, but the open one.
 *
 * Checked by the fuzzer after everything it does, by the test API on asking,
 * and by the unit tests. Each broken rule is a line saying what and where.
 */
import { followChain } from './chain';
import { numberOfDay } from './days';
import { asItWas, UNDO_LIMIT, whole, type Game } from './game';
import { deadEnd, holding } from './gold';
import { has } from './hint';
import type { Clues } from './clue';
import { guideOf, sameFraction, type Level } from './level';
import { follow, gripped, lineOf, STRETCH, TEETH } from './phase';
import { asSaved, fromSaved, type SavedPiece } from './progress';
import {
  allWheels,
  chained,
  chainsOf,
  fits,
  isChain,
  meshes,
  same,
  solved,
  allRight,
  speeds,
  SPRING,
  wheelsOf,
  without,
  type Part,
  type Piece,
} from './train';
import type { Rig } from './rig';
import type { Toy } from './toy';
import { holeAt } from './view';
import { RED, type Plate, type Works } from './works';

const TURN = Math.PI * 2;
/** How far out of its gap a tooth may be, in teeth. */
const CLOSE = 0.01;

export function checkInvariants(game: Game): string[] {
  const out: string[] = [];
  const { level, motion, progress, half } = game;
  const { changing } = motion;
  const placed = wheelsOf(game.placed),
    chains = chainsOf(game.placed);
  const name = (p: Piece) =>
    isChain(p)
      ? `the chain from hole ${p.from} to hole ${p.to} tier ${p.tier}`
      : p.ticks
        ? `the stepper at hole ${p.hole}`
        : `a ${p.size} at hole ${p.hole} tier ${p.tier}`;

  // a wheel is asked about without the chain, which would come off with it, and the chain with every wheel on
  for (const piece of game.placed) {
    const why = fits(
      level,
      placed.filter((p) => p !== piece),
      piece,
    );
    if (why) out.push(`${name(piece)} does not fit: ${why}`);
  }
  const counted = whole(game.placed);
  if (game.spent !== counted.length) out.push(`${game.spent} are spent, and ${counted.length} wheels are on the plate`);

  // every wheel is on the plate, in the hand or in the tray, and in only one of them
  const { tray } = level;
  const { held } = game;
  for (const size of [1, 2, 3, 4] as const) {
    const budget = tray.kind === 'budget';
    const used = counted.filter((p) => budget || p.size === size).length,
      inHand = typeof held?.size === 'number' && (budget || held.size === size) ? 1 : 0,
      has = budget ? tray.cap : tray.sizes.filter((s) => s === size).length,
      left = game.left(size);
    const what = budget ? 'wheels' : `wheels of size ${size}`;
    if (used + inHand > has)
      out.push(`${used + inHand} ${what}, ${budget ? `over the cap of ${has}` : `and the tray has ${has}`}`);
    else if (used + inHand + left !== has)
      out.push(
        `${used} ${what} on the plate, ${inHand} in the hand and ${left} left, and the ${budget ? 'cap is' : 'tray holds'} ${has}`,
      );
    if (budget) break;
  }
  const chainHeld = held?.size === 'chain' ? 1 : 0;
  if (chains.length + chainHeld + game.left('chain') !== level.chains || game.left('chain') < 0)
    out.push(
      `${chains.length} chains on the plate, ${chainHeld} in the hand and ${game.left('chain')} left, and the tray holds ${level.chains}`,
    );
  const steppers = placed.filter((p) => p.ticks),
    stepHeld = held?.size === 'step' ? 1 : 0,
    stepLeft = game.left('step');
  if (steppers.length + stepHeld > level.steps)
    out.push(`${steppers.length + stepHeld} steppers, and the level has ${level.steps}`);
  else if (steppers.length + stepHeld + stepLeft !== level.steps || stepLeft < 0)
    out.push(
      `${steppers.length} steppers on the plate, ${stepHeld} in the hand and ${stepLeft} left, and the tray holds ${level.steps}`,
    );
  for (const p of steppers) {
    const others = allWheels(level, game.placed);
    if (p.tier !== 1) out.push(`${name(p)} is underneath`);
    if (!others.some((w) => w.hole === p.hole && w.tier === 0)) out.push(`${name(p)} is on no wheel`);
    const teeth = others.filter((w) => meshes(level, w, p)).length;
    if (teeth > 1) out.push(`${name(p)} has ${teeth} wheels in its teeth`);
  }
  for (const w of allWheels(level, game.placed))
    if (steppers.filter((s) => meshes(level, w, s)).length > 1) out.push(`${name(w)} is in the teeth of two steppers`);
  for (const p of placed)
    if (p.ticks && level.steps === 2 ? p.faces !== 0 && p.faces !== 1 : p.faces !== undefined)
      out.push(`${name(p)} faces ${p.faces}, on a level with ${level.steps} steppers`);
  // what is in the hand, as it was on the plate, and as the save still has it
  const from = asItWas(held);
  if (from && !isChain(from) && placed.some((p) => p.hole === from.hole && p.tier === from.tier))
    out.push(`the wheel from hole ${from.hole} tier ${from.tier} is in the hand and on the plate`);

  const turning = speeds(half, game.placed),
    { waiting } = game;
  if (game.locked !== (!waiting && !changing && turning === 'locked'))
    out.push(`locked is ${game.locked}, and the plate says otherwise`);
  if (game.solved !== (!waiting && solved(level, game.placed)))
    out.push(`solved is ${game.solved}, and the plate says otherwise`);
  const right = level.steps === 2 && allRight(level, game.placed);
  if (game.atOnce !== (right && !game.solved)) out.push(`atOnce is ${game.atOnce}, and the plate says otherwise`);
  if (level.steps === 2 && game.solved) {
    // well inside a jump, so that the frame one ends in and the next begins in is neither
    const going = level.dials.filter((_, i) => motion.beatOf(i) > 0.25 + CLOSE && motion.beatOf(i) < 0.75 - CLOSE);
    if (going.length > 1) out.push('the plate is solved, and both dials are moving');
  }
  if (waiting) {
    if (motion.shake) out.push('the plate shudders while the spring waits');
    level.dials.forEach((_, i) => {
      if (motion.turning(i) || game.reading(i) !== 'still') out.push(`dial ${i} goes while the spring waits`);
    });
  }
  if (level.waits && game.gold.length) out.push('something is gold on a level that waits');

  const { shuttle } = game;
  if (!level.over !== !shuttle) out.push(`the dog is ${shuttle ? 'there' : 'not there'}, and the level says otherwise`);
  if (shuttle && !(shuttle.at >= 0 && shuttle.at <= 1)) out.push(`the dog is ${shuttle.at} of the way out`);
  if (level.over) {
    if (game.solved)
      level.dials.forEach((_, i) => {
        if (game.reading(i) !== 'right') out.push(`the plate is solved, and dial ${i} reads ${game.reading(i)}`);
      });
    for (const piece of game.placed) {
      const others = placed.filter((p) => p !== piece);
      if (fits(level, others, piece) !== fits(level.over, others, piece))
        out.push(`${name(piece)} fits one way with the spring’s wheel down, and another with it up`);
    }
  }

  const angle = (p: Part) => (p.hole === SPRING.hole ? motion.spring : motion.angle(p.hole, p.tier));
  // the spring's wheel is in nobody's teeth while it is between the tiers
  const wheels = allWheels(half, game.placed).filter((p) => !changing || p.hole !== SPRING.hole);
  if (changing) {
    for (const p of wheels)
      if (motion.turningAt(p.hole, p.tier)) out.push(`${name(p)} turns while the spring’s wheel changes over`);
    level.dials.forEach((_, i) => {
      if (motion.turning(i)) out.push(`dial ${i} goes while the spring’s wheel changes over`);
    });
  }
  /**
   * What is wrong with how a stepper stands to the wheel in its teeth: that one is out of them, or, where that one turns and
   * the stepper does not, the stepper has not got its gap toward it.
   */
  const slipped = (stepper: Part, met: Part): string | false => {
    const at = angle(stepper),
      line = lineOf(level, stepper, met);
    if (turning !== 'locked' && turning[met.hole] && !turning[stepper.hole]) {
      const off = Math.abs(at - line - Math.round((at - line) / Math.PI) * Math.PI);
      const clear = STRETCH / 2 + TURN / (TEETH * stepper.size);
      return off < clear - CLOSE && `${name(stepper)} has not its gap toward ${name(met)}, which turns`;
    }
    const pitch = TURN / (TEETH * met.size),
      gap = follow(level, stepper, gripped(line, at), met) - angle(met),
      off = Math.abs(gap - Math.round(gap / pitch) * pitch) / pitch;
    return off > CLOSE && `${name(met)} is ${off.toFixed(2)} of a tooth out of its teeth with ${name(stepper)}`;
  };
  const figures = [...wheels.map(angle), ...motion.dials.flatMap((d) => [d.hand, d.frame])];
  if (!figures.every(Number.isFinite)) out.push(`an angle is not a number: ${figures.join(', ')}`);
  else if (turning !== 'locked' && !game.locked) {
    for (const a of wheels)
      for (const b of wheels) {
        // a stepper is asked about once, as the one that turns the other, for nothing can turn it by its teeth
        if (b.ticks) continue;
        if (a.ticks) {
          const why = meshes(level, a, b) && slipped(a, b);
          if (why) out.push(why);
          continue;
        }
        const on = chained(chains, a, b);
        if (!on && !meshes(level, a, b)) continue;
        const pitch = TURN / (TEETH * b.size);
        const to = on
          ? followChain(holeAt(level, a.hole), a.size, angle(a), holeAt(level, b.hole), b.size, level.crossed)
          : follow(level, a, angle(a), b);
        const gap = to - angle(b);
        const off = Math.abs(gap - Math.round(gap / pitch) * pitch) / pitch;
        if (off > CLOSE)
          out.push(
            `${name(b)} is ${off.toFixed(2)} of a tooth out of ${on ? 'the chain' : 'its teeth'} with ${name(a)}`,
          );
      }
  }

  const { wants } = game;
  wants.speeds.forEach((want, hole) => {
    if (want && turning !== 'locked' && turning[hole]) out.push(`hole ${hole} turns, and is asked to`);
  });
  for (const answer of game.answers[level.id] ?? []) {
    if (!game.placed.every((p) => answer.some((q) => same(p, q)))) continue;
    if (wants.never) out.push('the plate is part of an answer, and is said never to come right');
    const does = speeds(half, answer);
    wants.speeds.forEach((want, hole) => {
      const goes = does === 'locked' ? null : does[hole];
      if (want && !(goes && sameFraction(want, goes)))
        out.push(`hole ${hole} is asked for ${want.n}/${want.d}, and an answer has it otherwise`);
    });
  }

  const { gold } = game,
    answers = game.answers[level.id] ?? [];
  for (const p of gold) if (!has(game.placed, p)) out.push(`${name(p)} is gold, and is not on the plate`);
  if (gold.length && game.solved) out.push('something is gold on a plate that is solved');
  const agree = holding(answers, gold);
  if (answers.length && !agree.length) out.push('no one answer has all that is gold');
  // one that waits tells of no dead end, and one whose spring's wheel is changing over, or has with something in the hand,
  // has not been asked yet
  const unasked = !!level.over && (changing || !!game.held);
  if (!level.waits && !unasked && agree.length && deadEnd(half, game.placed)) {
    // one that only wants a tap may have all of it right
    if (gold.length === game.placed.length && !right) out.push('a dead end is all of it gold');
    const missed = agree.map((answer) => game.placed.find((p) => has(answer, p) && !has(gold, p)));
    if (missed.every(Boolean)) out.push(`at a dead end, ${name(missed[0]!)} is right and is not gold`);
  }
  const { shown } = game;
  if (shown?.do === 'lift' && has(gold, shown.part))
    out.push(`a hint would take off ${name(shown.part)}, which is gold`);

  const { offered } = game;
  if (offered) {
    const tapped = placed.find((p) => p.hole === offered.hole && p.size === offered.size && p.tier !== offered.tier);
    const why = tapped && fits(level, without(game.placed, tapped), offered);
    if (!tapped) out.push(`offered ${name(offered)}, and there is none to tap`);
    else if (why) out.push(`offered ${name(offered)}, which does not go there: ${why}`);
  }

  if (game.undoDepth > UNDO_LIMIT) out.push(`the undo list is ${game.undoDepth} long, over ${UNDO_LIMIT}`);

  const { save } = progress;
  const plates: Partial<Record<string, SavedPiece[]>> = save.plates;
  const records: Partial<Record<string, number>> = save.solved;
  const text = (pieces: readonly Piece[]) => pieces.map((p) => asSaved(p).join(' ')).join();
  const kept = (plates[level.id] ?? []).map(fromSaved);
  // with something off the plate and in the hand, the save still has it where it was, and the chain that was on it
  const was = from && kept.find((p) => same(p, from));
  if (from && !was) out.push(`the save has not what is in the hand, ${name(from)}`);
  const saved = text(was ? without(kept, was) : kept);
  const table = text(game.placed);
  if (save.at !== level.id) out.push(`the save is at ${save.at}, with ${level.id} on the table`);
  if (saved !== table) out.push(`the save has [${saved}], and the table [${table}]`);

  // a game with no days leaves alone what its save holds of them, and any leaves alone what is of a day still to come
  const oldest = game.days.at(-1);
  if (oldest) {
    const from = numberOfDay(oldest.id)!;
    for (const id of new Set([...Object.keys(records), ...Object.keys(plates)]))
      if ((numberOfDay(id) ?? from) < from && id !== level.id)
        out.push(`the save keeps ${id}, which has gone and is not open`);
  }

  for (const { id } of [...game.levels, ...game.days]) {
    const record = records[id],
      best = game.fewest(id);
    if (record !== undefined && best !== undefined && record < best)
      out.push(`the record on ${id} is ${record} wheels, and no answer has fewer than ${best}`);
  }
  return out;
}

/**
 * How far round everything that turns is: the spring, each wheel on the plate and each dial's hand and frame. While the
 * spring of a level that waits is held, none of it moves between one frame and the next.
 */
export function turns(game: Game): number[] {
  const { motion, level } = game;
  return [
    motion.spring,
    ...allWheels(level, game.placed).map((p) => motion.angle(p.hole, p.tier)),
    ...motion.dials.flatMap((d) => [d.hand, d.frame]),
  ];
}

/**
 * What the machine round the puzzle must always say: everything it has is somewhere from nought to one, and its needle
 * goes to the red for a train that is locked and for nothing else.
 */
export function checkMachine(works: Works, { locked }: Plate): string[] {
  const out: string[] = [];
  for (const what of ['needle', 'liquid', 'lever', 'light'] as const)
    if (!(works[what] >= 0 && works[what] <= 1)) out.push(`the machine's ${what} stands at ${works[what]}`);
  if (!Number.isFinite(works.turned + works.bubbles)) out.push('the machine has turned by what is no number');
  const { settled, needle } = works;
  if (settled && locked !== needle >= RED)
    out.push(`the needle is ${needle >= RED ? 'in' : 'out of'} the red, with the train ${locked ? '' : 'not '}locked`);
  return out;
}

/**
 * What must always be so of the level's toy: that it is where its dials have taken it, or stands where less motion was
 * asked for, and that its lamps are lit on a solved plate and no other.
 */
export function checkToy(toy: Toy, { level, motion, solved }: Game): string[] {
  const out: string[] = [];
  if (toy.kind !== level.toy) out.push(`the toy is ${toy.kind}, and the level has ${level.toy}`);
  for (const what of ['shafts', 'lamps'] as const)
    if (!(toy[what] >= 0 && toy[what] <= 1)) out.push(`the light on the toy's ${what} stands at ${toy[what]}`);
  if (toy.lamps > 0 && !solved) out.push("the toy's lamps are lit, and the plate is not solved");
  toy.turned.forEach((turned, i) => {
    const { hand } = motion.dials[i];
    if (toy.calm) {
      if (turned !== 0) out.push(`the toy is at ${turned}, and was asked to stand`);
    } else if (turned !== hand) out.push(`the toy is at ${turned} by dial ${i}, whose hand is at ${hand}`);
  });
  return out;
}

/**
 * What must always be so of the arrows: that a garden with nothing but its stones to go by has none of them lit, and a level
 * whose spring waits none but the spring's and the last wheel's.
 */
export function checkClues(clues: Clues, level: Level): string[] {
  if (level.waits && (clues.joined.some((b) => b > 0) || clues.each.slice(level.dials.length).some((b) => b > 0)))
    return ['an arrow is lit that is not the spring’s or the last wheel’s, where the spring waits'];
  if (guideOf(level) !== 'stones') return [];
  const lit = [clues.spring, ...clues.each, ...clues.joined].some((bright) => bright > 0);
  return lit ? ['an arrow is lit, in a garden that has nothing but its stones to go by'] : [];
}

/**
 * What must always be so of the level's rig: that it is the level's, that its lamps are lit on a solved plate and no
 * other, that no two trains are ever in one another, and that no more of it is about than there is.
 */
export function checkRig(rig: Rig, { level, solved }: Game): string[] {
  const out: string[] = [];
  const { kind } = rig,
    has = level.rig?.kind ?? null;
  if (kind !== has) out.push(`the rig is ${kind}, and the level has ${has}`);
  if (!(rig.lamps >= 0 && rig.lamps <= 1)) out.push(`the light in the rig's lamps stands at ${rig.lamps}`);
  if (rig.lamps > 0 && !solved) out.push("the rig's lamps are lit, and the plate is not solved");
  if (rig.trains) {
    const { trains } = rig;
    if (!(trains.apart() > 1)) out.push(`the two trains are ${trains.apart()} of a car apart`);
    if (!Number.isFinite(trains.red + trains.blue)) out.push('a train is nowhere');
  }
  if (rig.cakes) {
    const { gone, hands, cakes, before, after } = rig.cakes;
    if (!Number.isFinite(gone + hands)) out.push('the cakes or the hands are nowhere');
    for (const cake of cakes)
      if (cake.live && !(cake.past >= -before && cake.past <= after)) out.push(`a cake is ${cake.past} past the hands`);
  }
  if (rig.drawing) {
    const { gone, at, cranks, done, lifted } = rig.drawing;
    if (!Number.isFinite(gone + lifted)) out.push('what is drawn on is nowhere');
    if (!(done >= 0 && done <= 1)) out.push(`${done} of the drawing is made`);
    if (rig.drawing.over.includes(true)) {
      if (rig.drawing.right) out.push('a stone is marked as run over, and the plate is right');
      if (!cranks.some((crank) => crank.speed))
        out.push('a stone is marked as run over, and no last wheel turns a rake');
    }
    cranks.forEach((crank, i) => {
      const off = crank.off(at);
      if (!Number.isFinite(off)) out.push(`chalk ${i} is nowhere`);
      else if (done > 0 && off > 0.01) out.push(`the drawing is right, and chalk ${i} is ${off} off what is painted`);
      for (const pen of crank.plan.pens) {
        const up = crank.up(pen, at);
        if (!(up >= 0 && up <= 1)) out.push(`rake ${i} is ${up} of the way up`);
        else if (done > 0 && up > 0) out.push(`the drawing is right, and rake ${i} is ${up} of the way up off it`);
      }
    });
  }
  if (rig.draughtsman) {
    const { gone, blue, felt, lifted, done, off } = rig.draughtsman;
    if (!Number.isFinite(gone + blue + off)) out.push('a cam is nowhere');
    for (const [what, v] of [
      ['of the picture is made', done],
      ['of the way over is where the felt is', felt],
      ['of the way up is where the chalk is', lifted],
    ] as const)
      if (!(v >= 0 && v <= 1)) out.push(`${v} ${what}`);
    if (done > 0 && off > 0.01) out.push(`the picture is right, and the chalk is ${off} off what is painted`);
  }
  if (rig.halt) out.push(...rig.halt.amiss());
  if (rig.fetch) out.push(...rig.fetch.amiss());
  if (rig.bridge) out.push(...rig.bridge.amiss());
  if (rig.trio) {
    out.push(...rig.trio.amiss());
    if (solved && rig.trio.broke)
      out.push(`one of the three of the ${kind} has been out of time on a plate that is solved`);
  }
  if (rig.stage) {
    const { a, b, act, jolt } = rig.stage;
    if (!Number.isFinite(a + b)) out.push(`something on the stage of the ${kind} is nowhere`);
    for (const v of [act.red, act.blue, jolt])
      if (!(v >= 0 && v <= 1)) out.push(`a player on the stage of the ${kind} is ${v} through its part`);
    out.push(...act.amiss());
  }
  return out;
}
