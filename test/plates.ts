/**
 * The plates the tests are played on. They are the tests' own and not the
 * levels the game ships, so that a level can be changed for being a better
 * puzzle without a test of the rules having anything to say about it. Each has
 * what the solver finds for its answers, worked out when it is first asked for.
 */
import type { Answers, Content } from '../src/game';
import { readLevel, type Level, type Point, type Size, type Tier, type Tray } from '../src/level';
import { answers } from '../src/solve';

/** A dial's hole, the speed wanted of it, the tier and size of its wheel, and the size of a second wheel over it. */
type Want = [hole: number, n: number, d: number, tier: Tier, size: Size, over?: Size];

const plate = (id: string, holes: Point[], dials: Want[], middle: Point, tray: Tray, chains: 0 | 1 = 0): Level =>
  readLevel({
    id,
    name: id,
    holes,
    dials: dials.map(([hole, n, d, tier, size, over]) => ({ hole, want: { n, d }, tier, size, over })),
    middle,
    tray,
    chains,
  });

const parts = (...sizes: Size[]): Tray => ({ kind: 'parts', sizes });
const budget: Tray = { kind: 'budget', par: 4, cap: 8 };

// prettier-ignore
export const PLATES: readonly Level[] = [
  plate('first-turn', [[0, 0], [3, 0], [3, 3]], [[2, 1, 1, 0, 1]], [1.5, 0], parts(2)),
  plate('turn-back', [[0, 0], [2, 2], [2, 0], [2, 4]], [[3, -1, 1, 0, 1]], [1, 1], parts(1, 1)),
  plate('two-on-one', [[3, 3], [0, 0], [0, 3], [3, 0]], [[3, -1, 2, 1, 1]], [1.5, 1.5], parts(1, 2, 2)),
  plate('four-holes', [[0, 0], [3, 4], [3, 0], [0, 4]], [[1, 1, 6, 1, 3]], [2, 2], parts(1, 2)),
  plate('locked', [[0, 0], [0, 4], [3, 0], [4, 4]], [[3, -1, 1, 1, 1]], [1, 3], parts(2, 2, 3)),
  plate('your-own-way', [[6, 5], [2, 1], [4, 5], [2, 5], [0, 5]], [[1, -1, 3, 0, 3]], [3, 3], budget),
  plate('two-hands', [[6, 3], [2, 3], [2, 7], [5, 7], [4, 3], [0, 7]], [[1, 1, 1, 0, 1], [2, -1, 3, 0, 3]], [3, 5], budget),
  plate('nothing-obvious', [[5, 8], [2, 8], [5, 6], [2, 4], [5, 4], [6, 2]], [[1, 1, 2, 1, 2]], [4, 5], parts(1, 1, 2, 2, 3)),
  plate('twice-the-speed', [[0, 3], [1, 7], [4, 7], [2, 3], [6, 6], [4, 3], [1, 5]], [[6, -2, 1, 1, 1]], [3, 5], parts(1, 1, 1, 2, 2, 3)),
  plate('a-long-reach', [[0, 0], [0, 5]], [[1, 1, 1, 0, 1]], [0, 2.5], parts(1), 1),
  plate('upstairs', [[1, 2], [1, 8], [1, 5], [4, 2]], [[1, -1, 4, 1, 2]], [2.5, 5], parts(1, 2), 1),
  // a dial with two wheels: driven off one axle; its two against each other; by a chain; and by one of the two alone
  plate('halfway', [[0, 4], [3, 0], [3, 4], [6, 0]], [[1, 1, 3, 0, 2, 3]], [3, 2], parts(1, 2)),
  plate('against', [[2, 4], [0, 0], [0, 4], [0, 2]], [[1, -1, 3, 0, 1, 3]], [1, 2], parts(1, 1, 1)),
  plate('pulled-apart', [[0, 3], [4, 0], [2, 3], [0, 0]], [[1, -1, 4, 0, 2, 1]], [2, 1.5], parts(1, 1, 2), 1),
  plate('one-alone', [[2, 2], [0, 4], [0, 0], [2, 0], [0, 2]], [[1, -1, 2, 0, 1, 2]], [1, 2], parts(1, 1, 2)),
  plate('two-ways-at-once', [[0, 7], [0, 4], [3, 4], [3, 7], [0, 1]], [[1, -1, 1, 1, 1], [2, 1, 1, 0, 1]], [1.5, 4], parts(2, 2), 1),
];

/** Levels with what the solver finds for each, found when it is asked for. */
export function contentOf(levels: readonly Level[]): Content {
  const named = new Map(levels.map((l) => [l.id, l]));
  const all: Answers = {};
  const found = new Proxy(all, {
    get(known: Record<string, ReturnType<typeof answers>>, id: string) {
      const level = named.get(id);
      return level && (known[id] ??= answers(level));
    },
  });
  return { levels, answers: found };
}

export const PLATE_CONTENT = contentOf(PLATES);

/** A plate by its name; a test that names one that is not there is wrong. */
export function level(id: string): Level {
  const there = PLATES.find((l) => l.id === id);
  if (!there) throw new Error(`no plate is called ${id}`);
  return there;
}
