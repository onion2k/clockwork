/**
 * The way from the plate as it is to an answer, a part at a time. It is
 * worked out by playing it through on a copy, so that every step it gives can
 * be done when its turn comes.
 */
import type { Level } from './level';
import {
  allRight,
  chainsOf,
  fits,
  isChain,
  meshes,
  same,
  solved,
  speeds,
  wheelsOf,
  without,
  type Part,
  type Piece,
} from './train';

export interface Step {
  /** `turn` is of a stepper on a level with two, turned to face the other half of the beat. */
  readonly do: 'add' | 'lift' | 'turn';
  readonly part: Piece;
}

export const has = (parts: readonly Piece[], part: Piece) => parts.some((p) => same(p, part));

/** Whether the tray, or the cap, has one more of this to give. */
export function room({ tray, chains, steps: steppers }: Level, placed: readonly Piece[], part: Piece): boolean {
  if (isChain(part)) return chainsOf(placed).length < chains;
  // a stepper is counted by itself, as a chain is, and is none of the wheels of its size or of a budget's
  if (part.ticks) return wheelsOf(placed).filter((p) => p.ticks).length < steppers;
  const wheels = wheelsOf(placed).filter((p) => !p.ticks);
  if (tray.kind === 'budget') return wheels.length < tray.cap;
  return wheels.filter((p) => p.size === part.size).length < tray.sizes.filter((s) => s === part.size).length;
}

const goes = (level: Level, placed: readonly Piece[], part: Piece) =>
  !fits(level, placed, part) && room(level, placed, part);

/**
 * The wheels a chain is round, or would be, of those on the plate, and the one a stepper is on top of; any other wheel
 * has none.
 */
function ownOf(now: readonly Piece[], piece: Piece): Part[] {
  if (isChain(piece))
    return wheelsOf(now).filter((w) => w.tier === piece.tier && [piece.from, piece.to].includes(w.hole));
  return piece.ticks ? wheelsOf(now).filter((w) => w.tier === 0 && w.hole === piece.hole) : [];
}

/**
 * Whether a piece on the plate keeps another off it. A chain or a stepper is of no use to ask about by itself, so either
 * is asked about with its own wheels, and one that has not all of them yet is not kept off: it waits. What a chain's wheel
 * keeps off, the chain is found to as well, but the wheel comes before it on the plate and so is found first.
 */
function clash(level: Level, now: readonly Piece[], on: Piece, off: Piece): boolean {
  const why = fits(level, [...ownOf(now, off), ...ownOf(now, on), on], off);
  return why !== null && why !== 'no wheels' && why !== 'nothing under';
}

/** The answer with the most parts already on the plate; then the fewest left to add; then the first. */
export function nearest(placed: readonly Piece[], answers: readonly (readonly Piece[])[]): readonly Piece[] {
  let best: readonly Piece[] = [],
    most = -1,
    least = Infinity;
  for (const answer of answers) {
    const on = answer.filter((p) => has(placed, p)).length;
    const left = answer.length - on;
    if (on > most || (on === most && left < least)) {
      best = answer;
      most = on;
      least = left;
    }
  }
  return best;
}

/** Every step from this plate to the answer nearest it, in an order in which each can be done; empty when it is solved. */
export function steps(level: Level, placed: readonly Piece[], answers: readonly (readonly Piece[])[]): Step[] {
  const answer = nearest(placed, answers);
  const out: Step[] = [];
  let now = [...placed];
  // each has one wheel in its teeth in an answer, so any other wheel there is in the way, though no two pieces say so
  const steppers = wheelsOf(answer).filter((p) => p.ticks);
  while (!allRight(level, now)) {
    const missing = answer.filter((p) => !has(now, p));
    // a chain waits for the answer's own wheels: round a wrong one it would only come off again with it
    const can = missing.filter((p) => goes(level, now, p) && ownOf(now, p).every((w) => has(answer, w)));
    if (can.length) {
      // one that will turn first, so that the train is built outward from the spring
      const turns = can.find((p) => {
        const turning = speeds(level, [...now, p]);
        // where the spring's wheel changes over, turning either way will do
        const other = level.over ? speeds(level.over, [...now, p]) : null;
        if (turning === 'locked' || other === 'locked') return false;
        return isChain(p) || turning[p.hole] !== null || (other !== null && other[p.hole] !== null);
      });
      const part = turns ?? can[0];
      out.push({ do: 'add', part });
      now = [...now, part];
      continue;
    }
    const spare = now.filter((p) => !has(answer, p));
    if (!spare.length) break;
    // in the way of a missing part: first what clashes with one, then what has itself taken what the tray, or the
    // cap, is short of, which at a full budget is every wheel there is
    const clashes = (w: Piece) =>
      missing.some((m) => clash(level, now, w, m)) ||
      (!isChain(w) && !w.ticks && steppers.some((s) => meshes(level, w, s)));
    const holds = (w: Piece) =>
      missing.some(
        (m) =>
          !room(level, now, m) &&
          room(
            level,
            now.filter((p) => p !== w),
            m,
          ),
      );
    const part = spare.find(clashes) ?? spare.find(holds) ?? spare[0];
    out.push({ do: 'lift', part });
    // a wheel takes its chain with it
    now = without(now, part);
  }
  // all that is left of a plate with two that go at once is to turn one: the one in the higher-numbered hole
  if (level.steps === 2 && allRight(level, now) && !solved(level, now)) {
    const [part] = wheelsOf(now)
      .filter((p) => p.ticks)
      .sort((a, b) => b.hole - a.hole);
    out.push({ do: 'turn', part });
  }
  return out;
}
