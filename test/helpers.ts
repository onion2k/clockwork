/** What the tests share: a game in memory, from a save if there is one, with a note of every event it tells. */
import { Game, type Content, type GameEvents } from '../src/game';
import { readLevel, type Level } from '../src/level';
import { Progress, memoryStore } from '../src/progress';
import { PLATE_CONTENT } from './plates';
import type { Chain, Part, Tier } from '../src/train';
import type { Size } from '../src/level';

export const DT = 1 / 60;

/**
 * For the tests that go through every level there is. They take a second or two, and up to forty times that in the
 * first run of the mutation gate, which has every line counted: thirty seconds are not enough for some.
 */
export const LONG = { timeout: 180_000 } as const;

/** On the tests' own plates, unless others are given. */
export function newGame(json: string | null = null, content: Content = PLATE_CONTENT) {
  const store = memoryStore(json);
  const told: string[] = [];
  const events: GameEvents = new Proxy(
    {},
    {
      get:
        (_, name: string) =>
        (...args: unknown[]) =>
          told.push(
            // whether what came off was gold is said only where it was
            [
              name,
              ...args
                .filter((a) => typeof a !== 'boolean' || name !== 'lifted')
                .map((a) => (typeof a === 'string' ? a : JSON.stringify(a))),
              ...(name === 'lifted' && args[1] ? ['gold'] : []),
            ].join(' '),
          ),
    },
  );
  const game = new Game(new Progress(store), events, content);
  return { game, store, told };
}

export function play(game: Game, frames = 120) {
  for (let f = 0; f < frames; f++) game.step(DT);
}

export const on = (hole: number, tier: Tier, size: Size): Part => ({ hole, tier, size });

/**
 * A level of the test's own: the spring at 0,0, a hole two along, and beyond it a dial on a 1 that wants the wheel in
 * that hole to go at `n/d`, were it a 1.
 */
export function small(n: number, d: number, extra: [number, number][] = [], id = 'small'): Level {
  return readLevel({
    id,
    name: 'Small',
    holes: [[0, 0], [2, 0], [2, 2], ...extra],
    dials: [{ hole: 2, want: { n: -n, d }, tier: 0, size: 1 }],
    middle: [1, 0],
    tray: { kind: 'budget', par: 4, cap: 8 },
  });
}

export const chain = (from: number, to: number, tier: Tier = 0): Chain => ({ tier, from, to });
