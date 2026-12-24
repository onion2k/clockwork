/**
 * The game played by a monkey: the real game, without the picture, driven at
 * random through everything a player can make happen — opening levels,
 * putting wheels on, much of it where they will not go, lifting, moving,
 * undoing, restarting, asking for a hint and doing what it says, saving and
 * loading — and checked after each thing for anything that must always hold
 * and does not (`invariants.ts`), and for anything thrown.
 *
 * Now and then, on a game loaded from the save, so that the one being played
 * is not touched, it follows the hints to the end: from any plate a player
 * can reach, every step must be allowed and the level must be solved.
 *
 * Only what a player could do. A monkey that did what no player can would
 * find bugs no player will. A new thing a player can do gets an action here.
 *
 * From a seed, so a failure can be played again exactly: `npm run fuzz --
 * --seed N` does, and prints what was done before it went wrong.
 */
import { Game, type GameEvents, type Place } from '../src/game';
import type { Size } from '../src/level';
import { checkInvariants } from '../src/invariants';
import { Progress, memoryStore } from '../src/progress';
import { seeded } from '../src/random';
import type { Part, Tier } from '../src/train';

const DT = 1 / 60;
/** How many frames between checks, when nothing has just been done. */
const CHECK_EVERY = 10;
/** How many of the last things done a failure reports. */
const LOG_TAIL = 25;

export interface FuzzFailure {
  seed: number;
  frame: number;
  problems: string[];
  /** The last things done before it, oldest first. */
  log: string[];
}

export interface FuzzResult {
  seed: number;
  frames: number;
  failure: FuzzFailure | null;
  /** How often each thing was done, and each event happened: to see that the monkey got about. */
  done: Record<string, number>;
  happened: Record<string, number>;
}

/** Follows the hints on a copy of the game, and says what went wrong, if anything. */
export function follow(game: Game): string | null {
  const longest = Math.max(0, ...(game.answers[game.level.id] ?? []).map((a) => a.length));
  const most = game.spent + longest;
  for (let n = 0; !game.solved; n++) {
    if (n >= most) return `not solved after ${most} hints' steps on ${game.level.id}`;
    const step = game.hint();
    if (!step) return `no hint on ${game.level.id}, which is not solved`;
    const why = step.do === 'add' ? game.place(step.part) : game.lift(step.part.hole, step.part.tier);
    if (why) return `the hint to ${step.do} ${JSON.stringify(step.part)} on ${game.level.id} was refused: ${why}`;
  }
  return null;
}

/** Play `frames` frames of the game at random from `seed`. */
export function fuzz(seed: number, frames: number): FuzzResult {
  const random = seeded(seed * 7 + 1);
  const happened: Record<string, number> = {};
  const done: Record<string, number> = {};
  const count = (into: Record<string, number>, key: string) => (into[key] = (into[key] ?? 0) + 1);
  const events: GameEvents = new Proxy(
    {},
    {
      get: (_, name: string) => () => count(happened, name),
    },
  );
  const log: string[] = [];
  let frame = 0;
  const fail = (problems: string[]): FuzzResult => ({
    seed,
    frames: frame,
    failure: { seed, frame, problems, log: log.slice(-LOG_TAIL) },
    done,
    happened,
  });

  try {
    let store = memoryStore();
    let game = new Game(new Progress(store), events);
    let busy = 0;
    const int = (n: number) => Math.floor(random() * n);
    const pick = <T>(from: readonly T[]) => from[int(from.length)];
    const did = (what: string, about = '') => {
      count(done, what);
      log.push(`frame ${frame}: ${game.level.id} ${what} ${about}`);
    };
    const anyPlace = (): Place => ({ hole: int(game.level.holes.length + 1), tier: int(2) as Tier });
    // mostly a size the tray holds, so that wheels go on often enough to get in each other's way
    const anySize = (): Size => {
      const { tray } = game.level;
      return tray.kind === 'parts' && random() < 0.8 ? pick(tray.sizes) : ((1 + int(4)) as Size);
    };
    const anyPart = (): Part => ({ ...anyPlace(), size: anySize() });
    const there = (): Place => (game.placed.length && random() < 0.85 ? pick(game.placed) : anyPlace());

    /** Everything a player can make happen, each as often as it is weighted. */
    const actions: [number, () => string | void][] = [
      [
        2,
        () => {
          const id = random() < 0.1 ? 'no-such-level' : pick(game.levels).id;
          const was = game.level.id;
          const ok = game.open(id);
          if (ok !== (id !== 'no-such-level') || (!ok && game.level.id !== was)) return `opening ${id} gave ${ok}`;
          did('open', id);
        },
      ],
      [
        10,
        () => {
          const part = anyPart();
          game.place(part);
          did('place', JSON.stringify(part));
        },
      ],
      [
        8,
        () => {
          const answer = pick(game.answers[game.level.id] ?? []);
          const part = pick(answer);
          game.place(part);
          did('answer', JSON.stringify(part));
        },
      ],
      [
        3,
        () => {
          const from = there();
          game.lift(from.hole, from.tier);
          did('lift', JSON.stringify(from));
        },
      ],
      [
        3,
        () => {
          const from = there(),
            to = anyPlace();
          game.move(from, to);
          did('move', JSON.stringify([from, to]));
        },
      ],
      [
        3,
        () => {
          game.undo();
          did('undo');
        },
      ],
      [
        1,
        () => {
          game.restart();
          did('restart');
        },
      ],
      [
        3,
        () => {
          // asked after a change, the hint is the next step and can be done; asked again, it is one further on
          const first = game.shown === null;
          const step = game.hint();
          did('hint', JSON.stringify(step));
          if (!step) return game.solved ? undefined : 'no hint, and not solved';
          if (!first || random() < 0.3) return;
          const why = step.do === 'add' ? game.place(step.part) : game.lift(step.part.hole, step.part.tier);
          if (why) return `the hint to ${step.do} ${JSON.stringify(step.part)} was refused: ${why}`;
        },
      ],
      [
        1,
        () => {
          // saved, and loaded again into a new game as a reload would: the plate, the level and what is solved
          game.persist();
          const was = JSON.stringify([game.level.id, game.placed, game.progress.save.solved]);
          store = memoryStore(store.json);
          game = new Game(new Progress(store), events);
          const now = JSON.stringify([game.level.id, game.placed, game.progress.save.solved]);
          if (now !== was) return `loaded as ${now}, and saved as ${was}`;
          did('reload');
        },
      ],
      [
        1,
        () => {
          game.persist();
          did('follow');
          return follow(new Game(new Progress(memoryStore(store.json)))) ?? undefined;
        },
      ],
    ];
    const total = actions.reduce((n, [w]) => n + w, 0);
    const act = () => {
      let at = random() * total;
      for (const [w, go] of actions) if ((at -= w) < 0) return go();
    };

    for (frame = 1; frame <= frames; frame++) {
      let acted = false;
      if (busy > 0) busy--;
      else {
        const wrong = act();
        if (wrong) return fail([wrong]);
        acted = true;
        busy = int(20);
      }
      game.step(DT);
      if (acted || frame % CHECK_EVERY === 0) {
        const problems = checkInvariants(game);
        if (problems.length) return fail(problems);
      }
    }
    return { seed, frames, failure: null, done, happened };
  } catch (err) {
    return fail([`threw: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`]);
  }
}
