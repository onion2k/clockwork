/**
 * What is said on the line under the plate, and the figures a level is
 * numbered with. There is one line, and the first of these that there is is
 * on it: why the last thing did not go on, which tier the wheel in the hand
 * goes to, what a hint is showing, that it is solved, that two wheels that tick go at once where they are to take turns,
 * which of what is on is
 * right, once it can go no further, that it is locked, that
 * the wheel just let go can be tapped to the other tier, what a new player
 * needs told while the plate is bare, that what is on is joined so that it can
 * never come right, and what is wrong with the dials, or with the blue wheel, which a level with a rig has and no dial; of one that
 * stands still, how it should go, which the arrows show. No figures. A garden that has nothing but its stones to go by
 * says to rake round them, and then that the rake runs over one, and never how fast or which way. Where the spring waits to
 * be let go there is no goal nor any gold to tell of: it says which way to turn the blue wheel, and then what came of letting
 * go. Of today's puzzle, solved, it says that there is another tomorrow.
 *
 * It is asked every frame, so every line it can give is made already.
 */
import type { Refused, Told, Went } from './game';
import type { Step } from './hint';
import { guideOf, isHalt, type HaltKind, type Level, type Tier } from './level';
import type { Reading } from './motion';
import { isChain, type Part } from './train';

/** What the line is read off: a `Game` is one. */
export interface Telling {
  readonly level: Level;
  /** The level as the spring's wheel stands, where that changes over; a game has it, and one with no such wheel may leave it out. */
  readonly half?: Level;
  readonly said: Refused | null;
  readonly shown: Step | null;
  readonly solved: boolean;
  readonly spent: number;
  readonly locked: boolean;
  /** How many have just turned gold, where that has been asked. */
  readonly told: Told | null;
  /** Whether there is anything to say of the two tiers yet; and the wheel just let go, as a tap would have it. */
  readonly tiered: boolean;
  readonly offered: Part | null;
  /** Every dial right and the two steppers going at once, on a level with two; a game has it, and others may leave it out. */
  readonly atOnce?: boolean;
  /** Whether some of what is on is joined so that it can never come right. */
  readonly wants: { readonly never: boolean };
  /** What letting the spring go last came to, on a level that waits. */
  readonly went: Went | null;
  /** Whether it is the puzzle of this very day. */
  readonly today?: boolean;
  reading(dial: number): Reading;
}

const REFUSED: Partial<Record<Refused, string>> = {
  taken: 'There is a wheel there already',
  'hits a wheel': 'It would run into another wheel',
  'off the plate': 'It is too big to go there',
  'covers an axle': 'It would cover an axle',
  'axle blocked': 'Another wheel covers that hole',
  'the spring': 'Nothing goes on the spring',
  'the dial': 'Nothing goes on a dial',
  stays: 'That wheel stays where it is',
  rusted: 'Nothing goes under a rusted wheel',
  'rusted on': 'That one is rusted on',
  'none left': 'There are none of those left',
  missing: 'That wheel is missing',
  'stepper low': 'The ticking wheel sits on another',
  'nothing under': 'The ticking wheel sits on another',
  'no chain on a stepper': 'No chain goes round the ticking wheel',
  'stepper full': 'The ticking wheel turns only one',
  'two steppers': 'No wheel is turned by two of those',
  'the spring turns over': 'No chain goes round the red wheel',
  // each is said of a chain that would not go on, and of a wheel that would not for a chain that is
  'no wheels': 'A chain goes round two wheels',
  'in the teeth': 'A chained wheel can touch no other',
  'in the way': 'The chain needs a clear way',
};
/** What is said where every dial is right and the two that tick go at once. */
const AT_ONCE = 'Both go at once: tap a ticking wheel to turn it';

/** What is said of today's puzzle once it is solved. */
const TOMORROW = 'Solved. Another tomorrow';

/** What is said in place of those where the level's chain is a belt. */
const BELTED: typeof REFUSED = {
  'no wheels': 'A belt goes round two wheels',
  'in the teeth': 'A belted wheel can touch no other',
  'in the way': 'The belt needs a clear way',
  'no chain on a stepper': 'No belt goes round the ticking wheel',
  'the spring turns over': 'No belt goes round the red wheel',
};
/** A budget gives any size, so what has run out is room for wheels and not wheels of a size. */
const FULL = 'The plate takes no more wheels';

/** A level with a rig has no dial that is seen: what turns one is its last wheel, which has a blue stone on it. */
const LAST = 'Nothing goes on the blue wheel',
  EITHER = 'Nothing goes on that wheel';

/** What a hint says of a wheel, of a chain, and of a belt. */
const WHEEL = { add: 'This one goes here', lift: 'Take this one off' },
  CHAIN = { add: 'The chain goes round these', lift: 'Take the chain off' },
  BELT = { add: 'The belt goes round these', lift: 'Take the belt off' };

/** What is said of the lower tier and of the upper: of a wheel on its way there, and of one that a tap takes there. */
const GOES = ['Goes underneath', 'Goes on top'] as const,
  TAPPED = ['Tap it to move it down', 'Tap it to move it up'] as const;

/** What is said of those that are gold, or that there are none, when it is asked: and that there is more to be had. */
const GOLD: Record<Told, string> = {
  none: 'None is right yet. Hint again for more',
  one: 'The gold one is right. Hint again for more',
  some: 'The gold ones are right. Hint again for more',
};

/** Two dials that ask two things of what joins them, or a ring that would lock as soon as it was turned. */
const NEVER = 'Joined like this, it can never come right';

/** What is said of the wheel of a garden that has nothing but its stones, before a rake has been up on one and after. */
const RAKE = 'Rake a way round the stones',
  RUNS = 'The rake runs over a stone';

/** What is said of a level that waits: before the spring is let go, and of one that did not solve it. */
const AIM = 'Turn the blue wheel the way its arrow points';
const CAME: Partial<Record<Went, string>> = {
  wrong: 'The blue wheel turned the wrong way',
  nothing: 'Nothing turned the blue wheel',
};

/** A dial that is not as it should be; one that is right, or locked with all the rest, has nothing said of it. */
const WRONG: Record<Reading, string> = {
  right: '',
  locked: '',
  still: 'still',
  backwards: 'backwards',
  slow: 'too slow',
  fast: 'too fast',
  steady: 'should tick',
  ticking: 'should not tick',
  often: 'ticks too often',
  seldom: 'ticks too seldom',
};
const READINGS = Object.keys(WRONG) as Reading[];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** For each thing that may be wrong with the first dial and with the second, the line that says it. */
type Lines = Record<Reading, Record<Reading, string>>;

function table(line: (first: string, second: string) => string): Lines {
  const by = <T>(of: (r: Reading) => T) => Object.fromEntries(READINGS.map((r) => [r, of(r)])) as Record<Reading, T>;
  return by((a) => by((b) => line(WRONG[a], WRONG[b])));
}

/** A pair of dials named by where they are, the one named first coming first. */
const named = (first: string, second: string) =>
  table((a, b) => {
    if (!a) return b && `${second} dial: ${b}`;
    return `${first} dial: ${a}${b && `, ${second.toLowerCase()} dial: ${b}`}`;
  });

const ALONE = table((a) => capital(a));
const BLUE = table((a) => a && `Blue wheel: ${a}`);
/** Where what ticks has something to stop for, it is that that is said of it. */
const STEADY: Readonly<Record<HaltKind, string>> = {
  stamp: 'Blue wheel: should stop for the stamp',
  show: 'Blue wheel: should stop for each picture',
  hen: 'Blue wheel: should stop for each egg',
  milk: 'Blue wheel: should stop for each bottle',
  sew: 'Blue wheel: should stop for each stitch',
  bread: 'Blue wheel: should stop for each slice',
  wheel: 'Blue wheel: should stop for each rider',
  station: 'Blue wheel: should stop at the platform',
  hoist: 'Blue wheel: should stop at each floor',
  ducks: 'Blue wheel: should stop for each cart',
  heron: 'Blue wheel: should stop for each catch',
  theatre: 'Blue wheel: should stop for each scene',
};
const STOPS: Partial<Record<Reading, string>> = {
  often: 'Blue wheel: stops too often',
  seldom: 'Blue wheel: stops too seldom',
};
/** Where a rig has two last wheels, they are told apart by the stones on them, and the blue is the first. */
const STONES = table((a, b) =>
  capital([a && `blue wheel: ${a}`, b && `yellow wheel: ${b}`].filter(Boolean).join(', ')),
);
const SIDEWAYS = named('Left', 'Right');
const UPRIGHT = named('Upper', 'Lower');

/** Every speed there is to be asked for, and what is said of it: a fraction, for the spring's one. */
const PACES = [
  [1, 1, 'the same speed'],
  [1, 2, 'half as fast'],
  [1, 4, 'a quarter as fast'],
  [1, 3, 'a third as fast'],
  [2, 3, 'two thirds as fast'],
  [2, 1, 'twice as fast'],
  [3, 1, 'three times as fast'],
] as const;
/** And of a dial that ticks, how many jumps it is to go in to a turn of the spring: from one of them up. */
const JUMPS = ['in one jump', 'in two jumps', 'in three jumps', 'in four jumps'] as const;
const goals = (who: string) =>
  PACES.map(([n, d, pace]) => {
    const same = `${who}: the same way, ${pace}`,
      other = `${who}: the other way, ${pace}`;
    const jumping = JUMPS.map((jumps) => ({ same: `${same}, ${jumps}`, other: `${other}, ${jumps}` }));
    return { n, d, same, other, jumping };
  });
const BLUE_GOALS = goals('Blue wheel'),
  DIAL_GOALS = goals('Dial');

/** What the one wheel that has to come right should do, said while it stands still, for there is nothing wrong with it yet. */
function goal({ level, half = level }: Telling): string | null {
  const { want, beat } = half.dials[0],
    { n, d } = want,
    at = PACES.findIndex((p) => p[0] === Math.abs(n) && p[1] === d);
  if (at < 0) return null;
  const line = (level.rig ? BLUE_GOALS : DIAL_GOALS)[at];
  // that a row has to stop is seen in what goes by on it, and is not told before anything has. A beat there
  // are no words for is passed over, as a pace is that is not known
  const said = !beat || (level.rig && isHalt(level.rig)) ? line : beat.d === 1 ? line.jumping[beat.n - 1] : undefined;
  return said ? said[n > 0 ? 'same' : 'other'] : null;
}

function dials(game: Telling, over: boolean): string {
  const { level } = game;
  if (guideOf(level) === 'stones') {
    const wrong = WRONG[game.reading(0)] || (level.dials.length > 1 && WRONG[game.reading(1)]);
    return wrong ? (over ? RUNS : RAKE) : '';
  }
  if (level.dials.length < 2 && game.reading(0) === 'still') {
    const line = goal(game);
    if (line) return line;
  }
  if (level.rig && isHalt(level.rig)) {
    const reading = game.reading(0),
      stops = reading === 'steady' ? STEADY[level.rig.kind] : STOPS[reading];
    if (stops) return stops;
  }
  if (level.dials.length < 2) return (level.rig ? BLUE : ALONE)[game.reading(0)].right;
  if (level.rig) return STONES[game.reading(0)][game.reading(1)];
  const [ax, ay] = level.holes[level.dials[0].hole];
  const [bx, by] = level.holes[level.dials[1].hole];
  // whichever way the two are further apart is the way they are told apart
  const sideways = Math.abs(ax - bx) >= Math.abs(ay - by);
  const swap = sideways ? bx < ax : by > ay;
  const first = game.reading(swap ? 1 : 0),
    second = game.reading(swap ? 0 : 1);
  return (sideways ? SIDEWAYS : UPRIGHT)[first][second];
}

/**
 * The line as the game stands, with a wheel in the hand `going` to this tier, or to none; and `over` where a rake has been
 * up on a stone since the train was changed.
 */
export function words(game: Telling, going: Tier | null, over = false): string {
  const { level, said, shown } = game;
  if (said) {
    const full = said === 'none left' && level.tray.kind === 'budget',
      last = said === 'the dial' && level.rig;
    const line = full
      ? FULL
      : last
        ? level.dials.length > 1
          ? EITHER
          : LAST
        : ((level.crossed ? BELTED[said] : null) ?? REFUSED[said]);
    if (line) return line;
  }
  if (going !== null && game.tiered) return GOES[going];
  if (shown) {
    // the hint to turn one is shown round it, and says what a plate that wants it says
    if (shown.do === 'turn') return AT_ONCE;
    return (!isChain(shown.part) ? WHEEL : level.crossed ? BELT : CHAIN)[shown.do];
  }
  if (game.solved) {
    if (level.tray.kind !== 'budget') return game.today ? TOMORROW : 'Solved';
    // par is one over the best, which the levels gate holds, so that what is at it or over can be done with fewer
    return game.spent < level.tray.par ? 'Solved, under par' : 'Solved, but fewer would do it';
  }
  if (game.atOnce) return AT_ONCE;
  if (game.told) return GOLD[game.told];
  if (game.locked || game.went === 'locked') return 'Locked';
  if (game.offered) return TAPPED[game.offered.tier];
  if (level.tells && game.spent === 0) return level.tells;
  if (level.waits) return (game.went && CAME[game.went]) ?? AIM;
  if (game.wants.never) return NEVER;
  return dials(game, over);
}

const ROMAN = [
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
] as const;

/** A level's number as it is written over the plate, from 1 up to 399. */
export function roman(n: number): string {
  let out = '';
  for (const [worth, figure] of ROMAN) for (; n >= worth; n -= worth) out += figure;
  return out;
}
