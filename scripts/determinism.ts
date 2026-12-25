/**
 * The same seed, played twice, giving the same game — checked a hash at a
 * time, so a run that parts from itself says at which frame.
 *
 *   npm run determinism                    seeds 1-6, 3600 frames each
 *   npm run determinism -- --seeds 1-12 --frames 7200
 *
 * Everything that holds the game to a figure rests on this: the leak watch,
 * the fuzzer replaying a failure by seed, a bug reported with the seed it
 * happened on. What breaks it is chance taken from somewhere other than a
 * source handed in, state left over in a module between runs, or an order
 * that is not the same twice — and none of that shows as a failure anywhere
 * else, only as figures that wander.
 *
 * The autopilot plays, so the two runs are played the same way without a
 * recording; the seed is its, since there is no chance in the game.
 */
import { Autopilot } from '../src/autopilot';
import { Game } from '../src/game';
import { Progress, memoryStore } from '../src/progress';
import { seeded } from '../src/random';
import { allWheels } from '../src/train';

const DT = 1 / 60;

export interface TwiceOptions {
  seed: number;
  frames: number;
  /** How many frames between hashes. */
  every?: number;
  /** For testing the check itself: something done to the game at each step of a pass. */
  meddle?: (game: Game, pass: number) => void;
}

export interface TwiceResult {
  seed: number;
  frames: number;
  /** The frame the two runs first parted at, or null if they never did. */
  diverged: number | null;
  /** The hashes of the first run, one per checkpoint. */
  checkpoints: string[];
  note: string;
}

/**
 * Everything the game and its motion are at this moment, and the save, as one
 * number in hex. Two games with the same hash are the same game, down to the
 * last bit of every float.
 */
export function hashGame(game: Game): string {
  const { motion, level, placed } = game;
  // FNV-1a over the bits, which is enough to catch a wheel a billionth of a turn out of place
  let h = 0x811c9dc5;
  const bits = new DataView(new ArrayBuffer(8));
  const eat = (n: number) => {
    bits.setFloat64(0, n);
    for (let b = 0; b < 8; b++) {
      h ^= bits.getUint8(b);
      h = Math.imul(h, 0x01000193);
    }
  };
  const say = (value: unknown) => {
    for (const c of JSON.stringify(value)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  };
  say([level.id, placed, game.locked, game.solved, game.undoDepth, game.shown]);
  eat(game.t);
  eat(motion.spring);
  eat(motion.shake);
  for (const { hole, tier } of allWheels(level, placed)) eat(motion.angle(hole, tier));
  for (const dial of motion.dials) {
    eat(dial.hand);
    eat(dial.frame);
  }
  say(game.progress.save);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Play a seed twice, hashing every `every` frames, and say where the two runs first parted. */
export function playTwice({ seed, frames, every = 300, meddle }: TwiceOptions): TwiceResult {
  const passes: string[][] = [];
  for (let pass = 0; pass < 2; pass++) {
    const game = new Game(new Progress(memoryStore()));
    const pilot = new Autopilot(game, seeded(seed));
    const hashes: string[] = [];
    for (let f = 1; f <= frames; f++) {
      pilot.step(DT);
      meddle?.(game, pass);
      if (f % every === 0) hashes.push(hashGame(game));
    }
    passes.push(hashes);
  }
  const [one, two] = passes;
  const at = one.findIndex((h, k) => h !== two[k]);
  if (at < 0) return { seed, frames, diverged: null, checkpoints: one, note: `seed ${seed}: the same, twice` };
  const frame = (at + 1) * every;
  return {
    seed,
    frames,
    diverged: frame,
    checkpoints: one,
    note: `seed ${seed}: the two runs parted by frame ${frame} (${one[at]} against ${two[at]}); the last they agreed on was ${at ? `frame ${at * every}` : 'the start'}`,
  };
}
