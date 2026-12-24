/**
 * The way from the plate as it is to an answer, a part at a time. It is
 * worked out by playing it through on a copy, so that every step it gives can
 * be done when its turn comes.
 */
import type { Level } from './level';
import { fits, solved, speeds, type Part } from './train';

export interface Step {
  readonly do: 'add' | 'lift';
  readonly part: Part;
}

const same = (a: Part, b: Part) => a.hole === b.hole && a.tier === b.tier && a.size === b.size;
const has = (parts: readonly Part[], part: Part) => parts.some((p) => same(p, part));

/** Whether the tray, or the cap, has one more of this to give. */
function room({ tray }: Level, placed: readonly Part[], { size }: Part): boolean {
  if (tray.kind === 'budget') return placed.length < tray.cap;
  return placed.filter((p) => p.size === size).length < tray.sizes.filter((s) => s === size).length;
}

const goes = (level: Level, placed: readonly Part[], part: Part) =>
  !fits(level, placed, part) && room(level, placed, part);

/** The answer with the most parts already on the plate; then the fewest left to add; then the first. */
function nearest(placed: readonly Part[], answers: readonly (readonly Part[])[]): readonly Part[] {
  let best: readonly Part[] = [],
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
export function steps(level: Level, placed: readonly Part[], answers: readonly (readonly Part[])[]): Step[] {
  const answer = nearest(placed, answers);
  const out: Step[] = [];
  let now = [...placed];
  while (!solved(level, now)) {
    const missing = answer.filter((p) => !has(now, p));
    const can = missing.filter((p) => goes(level, now, p));
    if (can.length) {
      // one that will turn first, so that the train is built outward from the spring
      const turns = can.find((p) => {
        const turning = speeds(level, [...now, p]);
        return turning !== 'locked' && turning[p.hole] !== null;
      });
      const part = turns ?? can[0];
      out.push({ do: 'add', part });
      now = [...now, part];
      continue;
    }
    const spare = now.filter((p) => !has(answer, p));
    if (!spare.length) break;
    const without = (w: Part) => now.filter((p) => p !== w);
    // in the way of a missing part: first what clashes with one, then what has taken what the tray, or the cap, is
    // short of, which at a full budget is every wheel there is
    const clashes = (w: Part) => missing.some((m) => fits(level, [w], m) !== null);
    const holds = (w: Part) => missing.some((m) => !room(level, now, m) && room(level, without(w), m));
    const part = spare.find(clashes) ?? spare.find(holds) ?? spare[0];
    out.push({ do: 'lift', part });
    now = without(part);
  }
  return out;
}
