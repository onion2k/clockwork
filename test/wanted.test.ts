/** What is asked of a wheel that nothing turns yet, worked back from the dials it is joined to. */
import { describe, expect, it } from 'vitest';
import { Game } from '../src/game';
import { fraction, type Dial, type Level, type Point, type Rusted } from '../src/level';
import { LEVELS } from '../src/levels';
import answersFile from '../src/answers.json';
import { chainsOf, isChain, speeds, wanted, type Piece, type Turning } from '../src/train';
import { chain, LONG, newGame, on } from './helpers';

const plate = (holes: Point[], dials: Dial[], more: Partial<Level> = {}): Level => ({
  id: 'test',
  name: 'Test',
  holes,
  dials,
  middle: [3, 3],
  tray: { kind: 'parts', sizes: [1] },
  chains: 1,
  steps: 0,
  crossed: false,
  rusted: [],
  tells: '',
  toy: null,
  rig: null,
  waits: false,
  ...more,
});
const dial = (hole: number, n: number, d: number, tier: 0 | 1 = 0, size: Dial['size'] = 1): Dial => ({
  hole,
  want: fraction(n, d),
  tier,
  size,
});

/** The spring far off at nought, and a dial in hole 1 with holes about it. */
const HOLES: Point[] = [
  [0, 0],
  [6, 6],
  [3, 6],
  [6, 3],
  [0, 6],
  [3, 2],
];
const level = plate(HOLES, [dial(1, 2, 1)]);

describe('what is asked of a wheel', () => {
  it('is nothing with nothing on, but of the dial itself', () => {
    expect(wanted(level, [])).toEqual({
      speeds: [null, fraction(2, 1), null, null, null, null],
      of: [-1, 0, -1, -1, -1, -1],
      never: false,
    });
  });

  it('is what would turn the dial right through their teeth: the other way, and by their sizes', () => {
    // a 2 in the teeth of the dial's 1, which is asked to go twice as fast as the spring
    expect(wanted(level, [on(2, 0, 2)]).speeds[2]).toEqual(fraction(-1, 1));
  });

  it('goes up a stack, whose wheels turn as one, and on from the wheel above', () => {
    const { speeds: asked } = wanted(level, [on(2, 0, 2), on(2, 1, 1), on(4, 1, 2)]);
    expect(asked[2]).toEqual(fraction(-1, 1));
    expect(asked[4]).toEqual(fraction(1, 2));
  });

  it('is asked of nothing that is on the plate and joined to no dial', () => {
    expect(wanted(level, [on(4, 0, 1)]).speeds[4]).toBe(null);
    // near the dial, and a gap away from its teeth
    expect(wanted(level, [on(2, 1, 2)]).speeds[2]).toBe(null);
  });

  it('goes the same way along a chain, and the other way along a belt', () => {
    const on3 = [on(4, 0, 2), chain(1, 4)];
    expect(wanted(level, on3).speeds[4]).toEqual(fraction(1, 1));
    expect(wanted({ ...level, crossed: true }, on3).speeds[4]).toEqual(fraction(-1, 1));
  });

  it('is asked of one that is rusted on as of any other', () => {
    const rusted: Rusted[] = [{ hole: 2, tier: 0, size: 2 }];
    expect(wanted({ ...level, rusted }, []).speeds[2]).toEqual(fraction(-1, 1));
  });

  it('is not asked of anything the spring turns, the dial with it, right or wrong', () => {
    const near = plate(
      [
        [0, 0],
        [4, 0],
        [2, 0],
        [6, 0],
      ],
      [dial(1, 1, 1)],
    );
    expect(wanted(near, [on(3, 0, 1)]).speeds).toEqual([null, fraction(1, 1), null, fraction(-1, 1)]);
    expect(wanted(near, [on(3, 0, 1), on(2, 0, 1)])).toEqual({
      speeds: [null, null, null, null],
      of: [-1, -1, -1, -1],
      never: false,
    });
    const wrong = { ...near, dials: [dial(1, 2, 1)] };
    expect(wanted(wrong, [on(2, 0, 1)]).speeds).toEqual([null, null, null, null]);
  });
});

describe('what two dials ask of what joins them', () => {
  // two dials four apart, and a hole between them
  const between: Point[] = [
      [0, 0],
      [2, 6],
      [6, 6],
      [4, 6],
      [6, 4],
    ],
    two = (a: Dial, b: Dial) => plate(between, [a, b]);

  it('is said once where they agree, and is the first’s', () => {
    const got = wanted(two(dial(1, 1, 2), dial(2, 1, 2)), [on(3, 0, 1)]);
    expect(got).toEqual({
      speeds: [null, fraction(1, 2), fraction(1, 2), fraction(-1, 2), null],
      of: [-1, 0, 0, 0, -1],
      never: false,
    });
  });

  it('is nothing where they do not, which can never come right', () => {
    for (const [a, b] of [
      [dial(1, 1, 2), dial(2, -1, 2)],
      [dial(1, 1, 1), dial(2, 1, 2)],
    ]) {
      const got = wanted(two(a, b), [on(3, 0, 1)]);
      expect(got.never).toBe(true);
      expect(got.speeds).toEqual([null, null, null, null, null]);
      expect(got.of).toEqual([-1, -1, -1, -1, -1]);
      // apart, each has its own to ask
      expect(wanted(two(a, b), [on(4, 0, 1)])).toMatchObject({ never: false });
    }
  });

  it('leaves the one alone that is not in the quarrel', () => {
    // 1 and 2 are joined and cannot agree; 4 has a dial of its own, clear of both
    const three = plate([...between.slice(0, 4), [6, 1], [4, 1]], [dial(1, 1, 1), dial(2, -1, 1), dial(4, 1, 1)]);
    const got = wanted(three, [on(3, 0, 1), on(5, 0, 1)]);
    expect(got.never).toBe(true);
    expect(got.speeds).toEqual([null, null, null, null, fraction(1, 1), fraction(-1, 1)]);
    expect(got.of).toEqual([-1, -1, -1, -1, 2, 2]);
  });

  it('is nothing round a ring that would lock by itself', () => {
    const ring = plate(
      [
        [0, 0],
        [6, 6],
        [4, 6],
        [6, 4],
      ],
      [dial(1, 1, 1)],
    );
    const round = (upper: 1 | 2): Piece[] => [on(2, 0, 1), on(3, 0, 1), on(2, 1, upper), on(3, 1, 1), chain(2, 3, 1)];
    expect(wanted(ring, round(1)).never).toBe(false);
    expect(wanted(ring, round(2))).toMatchObject({ never: true, speeds: [null, null, null, null] });
  });
});

describe('what is asked in the levels there are', () => {
  it('is what each wheel does once the level is solved, whatever of an answer is on', LONG, () => {
    const file = answersFile as unknown as Record<string, Piece[][]>;
    let asked = 0;
    for (const l of LEVELS)
      for (const answer of file[l.id]) {
        const done = speeds(l, answer);
        if (done === 'locked') throw new Error(`${l.id} is locked by its own answer`);
        for (let some = 0; some < 2 ** answer.length; some++) {
          const held = answer.filter((_, i) => some & (1 << i)),
            has = held.filter(
              (p) =>
                !isChain(p) ||
                [p.from, p.to].every((h) =>
                  [...held, ...l.dials, ...l.rusted, { hole: 0, tier: 0 }].some(
                    (w) => 'hole' in w && w.hole === h && w.tier === p.tier,
                  ),
                ),
            );
          const got = wanted(l, has),
            turning = speeds(l, has);
          expect(got.never).toBe(false);
          got.speeds.forEach((s, hole) => {
            if (!s) return;
            asked++;
            // which of two that tick it would go by is the plate's to say and not what is asked
            const { by: _, ...goes } = done[hole] as Turning;
            expect(s).toEqual(goes);
            expect(turning[hole as never]).toBe(null);
          });
          expect(chainsOf(has).length).toBeLessThanOrEqual(1);
        }
      }
    expect(asked).toBeGreaterThan(1000);
  });
});

describe('what the game asks', () => {
  it('changes with the plate, and is worked out once for each', () => {
    const { game } = newGame();
    game.open('two-on-one');
    const bare = game.wants;
    expect(game.wants).toBe(bare);
    expect(bare.speeds.filter(Boolean)).toHaveLength(1);
    // in the teeth of the dial's wheel, and with nothing to turn it
    expect(game.place(on(1, 1, 2))).toBe(null);
    expect(game.wants).not.toBe(bare);
    expect(game.wants.speeds.filter(Boolean)).toHaveLength(2);
    game.undo();
    expect(game.wants.speeds).toEqual(bare.speeds);
    game.open('first-turn');
    expect(game.wants.speeds).toHaveLength(game.level.holes.length);
    expect(game).toBeInstanceOf(Game);
  });
});
