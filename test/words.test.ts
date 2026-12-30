/** The line under the plate: which words, in which order, and nothing but words. */
import { describe, expect, it } from 'vitest';
import type { Refused, Told, Went } from '../src/game';
import type { Step } from '../src/hint';
import { readLevel, type Level, type Tier } from '../src/level';
import type { Reading } from '../src/motion';
import type { Part } from '../src/train';
import { roman, words, type Telling } from '../src/words';
import { chain, on } from './helpers';
import { garden, level } from './plates';
import { LEVELS } from '../src/levels';
import { banded } from './keeping';

// with nothing to tell, so that what is said of a bare plate is what is read off it
const exact: Level = { ...level('first-turn'), tells: '' };
const budget: Level = { ...level('your-own-way'), tells: '' };
/** What is said of the first of them while its dial stands: how it should go, there being nothing wrong with it yet. */
const STILL = 'Dial: the same way, the same speed';

interface Given {
  level?: Level;
  said?: Refused | null;
  shown?: Step | null;
  solved?: boolean;
  spent?: number;
  locked?: boolean;
  readings?: Reading[];
  offered?: Part | null;
  tiered?: boolean;
  never?: boolean;
  told?: Told | null;
  /** The tier what is in the hand would go to. */
  going?: Tier | null;
  /** Whether a rake has been up on a stone. */
  over?: boolean;
  /** What letting the spring go came to. */
  went?: Went | null;
  /** Whether it is the puzzle of this very day. */
  today?: boolean;
}
const say = ({
  level: l = exact,
  readings = ['still'],
  said = null,
  shown = null,
  going = null,
  never = false,
  over = false,
  went = null,
  ...rest
}: Given = {}) =>
  words(
    {
      level: l,
      said,
      shown,
      solved: false,
      spent: 0,
      locked: false,
      offered: null,
      tiered: true,
      reading: (i) => readings[i],
      wants: { never },
      told: null,
      went,
      ...rest,
    } satisfies Telling,
    going,
    over,
  );

/** A level with two dials at these two holes. */
const two = (a: [number, number], b: [number, number]) =>
  readLevel({
    id: 'two',
    name: 'Two',
    holes: [[0, 0], a, b],
    dials: [
      { hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 },
      { hole: 2, want: { n: 1, d: 1 }, tier: 0, size: 1 },
    ],
    middle: [2, 2],
    tray: { kind: 'budget', par: 4, cap: 8 },
  });

/** One with a rig, which has a blue wheel and no dial. */
const RIGGED: Level = { ...LEVELS.find((l) => l.rig)!, tells: '' };

const ADD: Step = { do: 'add', part: on(1, 0, 2) };
const LIFT: Step = { do: 'lift', part: on(1, 0, 2) };

describe('why the last thing did not go on', () => {
  it.each([
    ['taken', 'There is a wheel there already'],
    ['hits a wheel', 'It would run into another wheel'],
    ['off the plate', 'It is too big to go there'],
    ['covers an axle', 'It would cover an axle'],
    ['axle blocked', 'Another wheel covers that hole'],
    ['the spring', 'Nothing goes on the spring'],
    ['the dial', 'Nothing goes on a dial'],
    ['stays', 'That wheel stays where it is'],
    ['none left', 'There are none of those left'],
    ['missing', 'That wheel is missing'],
    ['no wheels', 'A chain goes round two wheels'],
    ['in the teeth', 'A chained wheel can touch no other'],
    ['in the way', 'The chain needs a clear way'],
  ] as const)('says for %s: %s', (said, line) => {
    expect(say({ said })).toBe(line);
  });

  it('says of a budget that is full that the plate takes no more, since no size is left', () => {
    expect(say({ level: budget, said: 'none left' })).toBe('The plate takes no more wheels');
  });

  it('says of another refusal on a budget what it says anywhere', () => {
    expect(say({ level: budget, said: 'taken' })).toBe('There is a wheel there already');
  });

  it('has nothing to say for the rest, and goes on to what is next', () => {
    expect(say({ said: 'no hole' })).toBe(STILL);
    expect(say({ said: 'nothing there', locked: true })).toBe('Locked');
  });

  it('comes before a hint, a solving, a lock and the dials', () => {
    expect(say({ said: 'taken', shown: ADD, solved: true, locked: true })).toBe('There is a wheel there already');
  });
});

describe('the tier a wheel goes to', () => {
  it('is said of one in the hand over a hole, before all but a refusal', () => {
    expect(say({ going: 1 })).toBe('Goes on top');
    expect(say({ going: 0 })).toBe('Goes underneath');
    expect(say({ going: 0, shown: ADD, solved: true, locked: true })).toBe('Goes underneath');
    expect(say({ going: 1, said: 'taken' })).toBe('There is a wheel there already');
  });

  it('is not said on a level that comes before any with two', () => {
    expect(say({ going: 0, tiered: false })).toBe(STILL);
    expect(say({ going: 1, tiered: false })).toBe(STILL);
  });

  it('is offered of one let go, before the dials and what a level tells, and after all else', () => {
    expect(say({ offered: on(1, 1, 2) })).toBe('Tap it to move it up');
    expect(say({ offered: on(1, 0, 2) })).toBe('Tap it to move it down');
    const offered = on(1, 1, 2);
    expect(say({ offered, readings: ['slow'], spent: 1 })).toBe('Tap it to move it up');
    expect(say({ offered, locked: true })).toBe('Locked');
    expect(say({ offered, solved: true })).toBe('Solved');
    expect(say({ offered, shown: LIFT })).toBe('Take this one off');
  });
});

describe('what is gold', () => {
  it('is said of one and of more, and that there is none', () => {
    expect(say({ told: 'some', spent: 2 })).toBe('The gold ones are right. Hint again for more');
    expect(say({ told: 'one', spent: 2 })).toBe('The gold one is right. Hint again for more');
    expect(say({ told: 'none', spent: 2 })).toBe('None is right yet. Hint again for more');
  });

  it('comes before a lock, the other tier, what can never come right and what is wrong with the dials', () => {
    const rest = { spent: 1, locked: true, offered: on(1, 1, 2), never: true, readings: ['fast'] as Reading[] };
    expect(say({ ...rest, told: 'one' })).toBe('The gold one is right. Hint again for more');
    expect(say({ ...rest, told: 'one', level: RIGGED })).toBe('The gold one is right. Hint again for more');
  });

  it('gives way to a refusal, the wheel in the hand, a hint and a solving', () => {
    expect(say({ told: 'some', said: 'taken' })).toBe('There is a wheel there already');
    expect(say({ told: 'some', going: 1 })).toBe('Goes on top');
    expect(say({ told: 'some', shown: LIFT })).toBe('Take this one off');
    expect(say({ told: 'some', solved: true })).toBe('Solved');
  });
});

describe('what a level tells of itself', () => {
  const told = readLevel({ ...exact, tells: 'Drag the wheel into the hole' });

  it('is said while its plate has no wheel on it, in place of a dial that is still', () => {
    expect(say({ level: told })).toBe('Drag the wheel into the hole');
    expect(say({ level: told, spent: 1 })).toBe(STILL);
    expect(say()).toBe(STILL);
  });

  it('gives way to a refusal and to a hint', () => {
    expect(say({ level: told, said: 'the spring' })).toBe('Nothing goes on the spring');
    expect(say({ level: told, shown: ADD })).toBe('This one goes here');
  });
});

describe('the rest, in their order', () => {
  it('says where a hint would have a wheel go, or which to take off, before all but a refusal', () => {
    expect(say({ shown: ADD, solved: true, locked: true })).toBe('This one goes here');
    expect(say({ shown: LIFT, locked: true })).toBe('Take this one off');
    expect(say({ shown: { do: 'add', part: chain(0, 1) } })).toBe('The chain goes round these');
    expect(say({ shown: { do: 'lift', part: chain(0, 1) } })).toBe('Take the chain off');
  });

  it('says solved, and on a budget under par that it was', () => {
    expect(say({ solved: true, spent: 1, locked: true, readings: ['right'] })).toBe('Solved');
    expect(say({ level: budget, solved: true, spent: 3 })).toBe('Solved, under par');
    // par is one over the best, so that at par or over there is a way with fewer
    expect(say({ level: budget, solved: true, spent: 4 })).toBe('Solved, but fewer would do it');
    expect(say({ level: budget, solved: true, spent: 5 })).toBe('Solved, but fewer would do it');
  });

  it('says locked before anything of the dials', () => {
    expect(say({ locked: true, readings: ['locked'] })).toBe('Locked');
  });

  it.each([
    ['still', STILL],
    ['backwards', 'Backwards'],
    ['slow', 'Too slow'],
    ['fast', 'Too fast'],
    ['right', ''],
    ['locked', ''],
  ] as const)('says of one dial that is %s: "%s"', (reading, line) => {
    expect(say({ readings: [reading] })).toBe(line);
  });
});

describe('a wheel that stands still', () => {
  const asked = (n: number, d: number, of = exact) =>
    say({ level: { ...of, dials: [{ ...of.dials[0], want: { n, d } }] } });

  it('has said of it which way it should go, and how fast for the spring', () => {
    expect(asked(-1, 1)).toBe('Dial: the other way, the same speed');
    expect(asked(1, 2)).toBe('Dial: the same way, half as fast');
    expect(asked(-1, 4)).toBe('Dial: the other way, a quarter as fast');
    expect(asked(2, 3)).toBe('Dial: the same way, two thirds as fast');
    expect(asked(-2, 1)).toBe('Dial: the other way, twice as fast');
    expect(asked(3, 1)).toBe('Dial: the same way, three times as fast');
    expect(asked(-2, 1, RIGGED)).toBe('Blue wheel: the other way, twice as fast');
    expect(asked(1, 2, RIGGED)).toBe('Blue wheel: the same way, half as fast');
  });

  it('is only said to be still where there are no words for its speed', () => {
    expect(asked(5, 7)).toBe('Still');
    expect(asked(5, 7, RIGGED)).toBe('Blue wheel: still');
  });

  it('has words for its speed on every level there is, where it is the only one', () => {
    const without = LEVELS.filter((l) => l.dials.length < 2 && /still/i.test(say({ level: { ...l, tells: '' } })));
    expect(without.map((l) => l.id)).toEqual([]);
  });
});

describe('two dials', () => {
  const across = two([0, 4], [4, 4]);

  it('names each wrong one by left and right, the left one first whichever comes first in the level', () => {
    expect(say({ level: across, readings: ['slow', 'right'] })).toBe('Left dial: too slow');
    expect(say({ level: across, readings: ['right', 'fast'] })).toBe('Right dial: too fast');
    expect(say({ level: across, readings: ['backwards', 'still'] })).toBe('Left dial: backwards, right dial: still');
    expect(say({ level: two([4, 4], [0, 4]), readings: ['slow', 'fast'] })).toBe(
      'Left dial: too fast, right dial: too slow',
    );
  });

  it('names them upper and lower where they are further apart that way', () => {
    // two hands: the dials at 2,3 and 2,7
    const hands = level('two-hands');
    expect(say({ level: hands, readings: ['still', 'backwards'] })).toBe('Upper dial: backwards, lower dial: still');
    expect(say({ level: hands, readings: ['right', 'slow'] })).toBe('Upper dial: too slow');
    expect(say({ level: hands, readings: ['fast', 'right'] })).toBe('Lower dial: too fast');
    expect(say({ level: two([1, 4], [2, 0]), readings: ['slow', 'slow'] })).toBe(
      'Upper dial: too slow, lower dial: too slow',
    );
  });

  it('names the upper one first whichever comes first in the level', () => {
    expect(say({ level: two([2, 4], [2, 0]), readings: ['slow', 'fast'] })).toBe(
      'Upper dial: too slow, lower dial: too fast',
    );
  });

  it('takes left and right where the two are as far apart each way', () => {
    expect(say({ level: two([4, 0], [0, 4]), readings: ['still', 'right'] })).toBe('Right dial: still');
  });

  it('says nothing where both are right', () => {
    expect(say({ level: across, readings: ['right', 'right'] })).toBe('');
  });
});

describe('the level’s number', () => {
  it('is in Roman figures', () => {
    expect([39, 40, 44, 49, 50, 60, 89, 90, 99].map(roman)).toEqual([
      'XXXIX',
      'XL',
      'XLIV',
      'XLIX',
      'L',
      'LX',
      'LXXXIX',
      'XC',
      'XCIX',
    ]);
    expect([100, 104, 128, 140, 199, 200, 399].map(roman)).toEqual([
      'C',
      'CIV',
      'CXXVIII',
      'CXL',
      'CXCIX',
      'CC',
      'CCCXCIX',
    ]);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14].map(roman)).toEqual([
      'I',
      'II',
      'III',
      'IV',
      'V',
      'VI',
      'VII',
      'VIII',
      'IX',
      'X',
      'XIV',
    ]);
  });
});

describe('what is said of a belt', () => {
  const belted: Level = { ...level('a-long-reach'), crossed: true };

  it('is that it is one, and of a chain that it is a chain', () => {
    const both = (given: Given) => [say({ level: belted, ...given }), say({ level: level('a-long-reach'), ...given })];
    expect(both({ said: 'no wheels' })).toEqual(['A belt goes round two wheels', 'A chain goes round two wheels']);
    expect(both({ said: 'in the teeth' })).toEqual([
      'A belted wheel can touch no other',
      'A chained wheel can touch no other',
    ]);
    expect(both({ said: 'in the way' })).toEqual(['The belt needs a clear way', 'The chain needs a clear way']);
    expect(both({ shown: { do: 'add', part: chain(0, 1) } })).toEqual([
      'The belt goes round these',
      'The chain goes round these',
    ]);
    expect(both({ shown: { do: 'lift', part: chain(0, 1) } })).toEqual(['Take the belt off', 'Take the chain off']);
  });

  it('is what is said on any level of anything else', () => {
    expect(say({ level: belted, said: 'taken' })).toBe('There is a wheel there already');
    expect(say({ level: belted, shown: { do: 'add', part: on(1, 0, 1) } })).toBe('This one goes here');
  });
});

describe('what is said of a wheel that is rusted on', () => {
  it('is that it is, and that nothing goes under it', () => {
    expect(say({ said: 'rusted on' })).toBe('That one is rusted on');
    expect(say({ said: 'rusted' })).toBe('Nothing goes under a rusted wheel');
  });
});

describe('what is said on a level with a rig', () => {
  it.each([
    ['backwards', 'Blue wheel: backwards'],
    ['slow', 'Blue wheel: too slow'],
    ['fast', 'Blue wheel: too fast'],
    ['right', ''],
  ] as const)('is of its last wheel and of no dial, where that is %s', (reading, line) => {
    expect(say({ level: RIGGED, readings: [reading] })).toBe(line);
  });

  it('is of the blue wheel first and then of the yellow, where it has two, and only of those that are wrong', () => {
    const pair: Level = { ...LEVELS.find((l) => l.rig && l.dials.length > 1)!, tells: '' },
      of = (...readings: Reading[]) => say({ level: pair, readings });
    expect(of('still', 'fast')).toBe('Blue wheel: still, yellow wheel: too fast');
    expect(of('slow', 'right')).toBe('Blue wheel: too slow');
    expect(of('right', 'backwards')).toBe('Yellow wheel: backwards');
    expect(of('right', 'right')).toBe('');
    // and a wheel drawn to one of them may have been meant for either
    expect(say({ level: pair, said: 'the dial' })).toBe('Nothing goes on that wheel');
  });

  it('says of a band each of its two wheels that is wrong, whatever the pair of them is at', () => {
    const band: Level = { ...banded(), tells: '' };
    const SAID = { still: 'still', backwards: 'backwards', slow: 'too slow', fast: 'too fast', right: '' } as const;
    for (const blue of Object.keys(SAID) as (keyof typeof SAID)[])
      for (const yellow of Object.keys(SAID) as (keyof typeof SAID)[]) {
        const all = [SAID[blue] && `blue wheel: ${SAID[blue]}`, SAID[yellow] && `yellow wheel: ${SAID[yellow]}`]
          .filter(Boolean)
          .join(', ');
        expect(say({ level: band, readings: [blue, yellow] }), `${blue} ${yellow}`).toBe(
          all.charAt(0).toUpperCase() + all.slice(1),
        );
      }
  });

  it('is that nothing goes on that wheel, and on any other that nothing goes on a dial', () => {
    expect(say({ level: RIGGED, said: 'the dial' })).toBe('Nothing goes on the blue wheel');
    expect(say({ said: 'the dial' })).toBe('Nothing goes on a dial');
    // and of anything else what is said on every level
    expect(say({ level: RIGGED, said: 'taken' })).toBe('There is a wheel there already');
  });
});

describe('wheels joined so that they can never come right', () => {
  const NEVER = 'Joined like this, it can never come right';
  it('is said in place of what the dials do', () => {
    expect(say({ never: true, spent: 1 })).toBe(NEVER);
    expect(say({ never: true, spent: 1, level: RIGGED })).toBe(NEVER);
    expect(say({ never: true, spent: 1, level: two([4, 0], [0, 4]), readings: ['still', 'still'] })).toBe(NEVER);
  });
  it('waits for all that the last press had to say, and for a lock', () => {
    expect(say({ never: true, said: 'taken' })).toBe('There is a wheel there already');
    expect(say({ never: true, shown: ADD })).toBe('This one goes here');
    expect(say({ never: true, locked: true })).toBe('Locked');
    expect(say({ never: true, spent: 1, offered: on(1, 1, 2) })).toBe('Tap it to move it up');
  });
});

describe('a garden with nothing but its stones to go by', () => {
  const stones = garden('stones'),
    round = 'Rake a way round the stones',
    runs = 'The rake runs over a stone';
  const WRONG_READINGS = ['still', 'backwards', 'slow', 'fast'] as const;

  it('says to rake round them, whatever is wrong with the wheel, and never how fast or which way', () => {
    for (const reading of WRONG_READINGS) {
      expect(say({ level: stones, readings: [reading] }), reading).toBe(round);
      expect(say({ level: stones, readings: [reading], spent: 1 }), reading).toBe(round);
    }
  });

  it('says that the rake runs over a stone once it has', () => {
    for (const reading of WRONG_READINGS)
      expect(say({ level: stones, readings: [reading], over: true }), reading).toBe(runs);
  });

  it('has nothing of the dial to say once that is right, or locked with the rest', () => {
    for (const reading of ['right', 'locked'] as const)
      expect(say({ level: stones, readings: [reading], over: true })).toBe('');
  });

  it('says first all that comes before the dials anywhere', () => {
    const given = { level: stones, readings: ['fast'] as Reading[], over: true };
    expect(say({ ...given, said: 'taken' })).toBe('There is a wheel there already');
    expect(say({ ...given, going: 1 })).toBe('Goes on top');
    expect(say({ ...given, shown: ADD })).toBe('This one goes here');
    expect(say({ ...given, solved: true })).toBe('Solved');
    expect(say({ ...given, told: 'none' })).toBe('None is right yet. Hint again for more');
    expect(say({ ...given, locked: true })).toBe('Locked');
    expect(say({ ...given, offered: on(1, 1, 2) })).toBe('Tap it to move it up');
    expect(say({ ...given, level: { ...stones, tells: 'Rake' } })).toBe('Rake');
    expect(say({ ...given, never: true })).toBe('Joined like this, it can never come right');
  });

  it('is told apart from a garden with arrows, or with its pattern, which say how the wheel should go as ever', () => {
    for (const level of [garden('arrows'), garden('pressed'), garden()]) {
      expect(say({ level, over: true })).toBe('Blue wheel: the same way, the same speed');
      expect(say({ level, over: true, readings: ['slow'] })).toBe('Blue wheel: too slow');
    }
  });
});

describe('a garden with no pattern, asked in other ways', () => {
  const stones = garden('stones');
  const [dial] = stones.dials,
    pair: Level = { ...stones, dials: [dial, dial] };

  it('has been over no stone unless it is told that it has', () => {
    const game = { level: stones, said: null, shown: null, solved: false, spent: 0, locked: false, offered: null };
    const telling: Telling = {
      ...game,
      tiered: true,
      told: null,
      wants: { never: false },
      went: null,
      reading: () => 'slow',
    };
    expect(words(telling, null)).toBe('Rake a way round the stones');
  });
  it('says to rake round them while either of two wheels is wrong, and nothing once both are right', () => {
    const round = 'Rake a way round the stones';
    expect(say({ level: pair, readings: ['right', 'slow'] })).toBe(round);
    expect(say({ level: pair, readings: ['fast', 'right'] })).toBe(round);
    expect(say({ level: pair, readings: ['right', 'right'] })).toBe('');
  });
  it('asks nothing of a second wheel where there is one', () => {
    expect(say({ level: stones, readings: ['right', 'slow'] })).toBe('');
  });
});

describe('the line on the day’s puzzle', () => {
  it('says of today’s that there is another tomorrow, and of one from before only that it is solved', () => {
    expect(say({ solved: true, spent: 1, today: true })).toBe('Solved. Another tomorrow');
    expect(say({ solved: true, spent: 1, today: false })).toBe('Solved');
  });

  it('says nothing else of today’s until it is solved', () => {
    expect(say({ today: true })).toBe(STILL);
  });

  it('keeps a budget’s two lines on any day', () => {
    for (const today of [true, false]) {
      expect(say({ level: budget, solved: true, spent: 1, today })).toBe('Solved, under par');
      expect(say({ level: budget, solved: true, spent: 6, today })).toBe('Solved, but fewer would do it');
    }
  });
});
