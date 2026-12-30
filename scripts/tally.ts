/**
 * How each level of a trial went, as the trial's page kept it in a player's browser, and the text that it sent of that. The
 * page is closed and nothing counts any more; what was sent, and what a recording has of what was kept, is read still, by
 * `felt.ts`.
 */
export const FEELS = ['easy', 'good', 'hard'] as const;
export type Felt = (typeof FEELS)[number];

/** How a level went, up to the first time it was solved, and how its player said it felt. */
export interface Went {
  /** In seconds, while the level was there to be played. */
  time: number;
  on: number;
  off: number;
  clears: number;
  undos: number;
  hints: number;
  /** How often it was told, by what the hand had put on, that the plate could go no further; and how many gold ones it took off. */
  stuck: number;
  gold: number;
  /** How often the spring of a level that waits was let go, up to and with the one that first solved it. */
  goes: number;
  solved: boolean;
  felt: Felt | null;
  /** Whether it was like one that had been played before. */
  again: boolean;
}

const fields = (raw: unknown) => (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;

/** A level's line from what was kept, with nothing for what is not there or is the wrong shape. */
function read(raw: unknown): Went {
  const from = fields(raw);
  const count = (n: unknown) => (typeof n === 'number' && n > 0 ? n : 0);
  return {
    time: count(from.time),
    on: count(from.on),
    off: count(from.off),
    clears: count(from.clears),
    undos: count(from.undos),
    hints: count(from.hints),
    stuck: count(from.stuck),
    gold: count(from.gold),
    goes: count(from.goes),
    solved: from.solved === true,
    felt: FEELS.find((f) => f === from.felt) ?? null,
    again: from.again === true,
  };
}

/**
 * What was kept, as it was sent: a line first, and then one to each level that was opened, in the order of `ids`. What is
 * not there to be read is nothing, and so is a level that is not among them.
 */
export function textOf(ids: readonly string[], kept: string): string {
  let from: Record<string, unknown> = {};
  try {
    from = fields(JSON.parse(kept));
  } catch {
    /* nothing to be had of it */
  }
  const touched = ids.flatMap((id, i) => {
    const went = read(from[id]);
    return Object.values(went).some(Boolean) ? [{ number: i + 1, id, went }] : [];
  });
  const lines = touched.map(
    ({ number, id, went: { time, on, off, clears, undos, hints, stuck, gold, goes, solved, felt, again } }) =>
      [
        number,
        id,
        solved ? 'solved' : 'open',
        `${Math.round(time)}s`,
        `on ${on} off ${off} clears ${clears} undos ${undos} hints ${hints}`,
        `stuck ${stuck} gold ${gold}`,
        // only where there were any, so that a text of the trials before these reads as it did
        ...(goes ? [`goes ${goes}`] : []),
        ...(felt ? [felt] : []),
        ...(again ? ['again'] : []),
      ].join(' '),
  );
  const done = touched.filter(({ went }) => went.solved).length;
  return [`Clockwork trial: ${lines.length} of ${ids.length} levels opened, ${done} solved`, ...lines].join('\n');
}
