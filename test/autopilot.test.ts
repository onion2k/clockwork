/** The autopilot as a measuring instrument: it plays the answers, on more than one seed, and breaks no rule. */
import { describe, expect, it } from 'vitest';
import { Autopilot } from '../src/autopilot';
import { checkInvariants } from '../src/invariants';
import { seeded } from '../src/random';
import { DT, newGame } from './helpers';
import { contentOf, waitingOn } from './plates';

describe('the autopilot', () => {
  for (const seed of [1, 2, 3]) {
    it(`solves levels one after another from seed ${seed}, with wrong wheels put on first, breaking no rule`, () => {
      const { game, told } = newGame();
      const pilot = new Autopilot(game, seeded(seed));
      const opened = new Set<string>();
      for (let f = 0; f < 60 * 120; f++) {
        pilot.step(DT);
        opened.add(game.level.id);
        if (f % 60 === 0) expect(checkInvariants(game)).toEqual([]);
      }
      const solves = told.filter((t) => t.startsWith('solved'));
      expect(solves.length).toBeGreaterThan(8);
      expect(opened.size).toBeGreaterThan(4);
      const lifted = told.filter((t) => t.startsWith('lifted'));
      expect(lifted.length, 'wrong wheels taken off').toBeGreaterThan(0);
      expect(told.some((t) => t.startsWith('refused'))).toBe(false);
    });
  }

  it('places a part each half second and watches what it made for two seconds', () => {
    const { game, told } = newGame();
    const pilot = new Autopilot(game, seeded(5));
    const at: { f: number; what: string }[] = [];
    for (let f = 0; f < 60 * 60; f++) {
      const n = told.length;
      pilot.step(DT);
      for (const what of told.slice(n)) at.push({ f, what });
    }
    const moves = at.filter((e) => /^(placed|lifted)/.test(e.what));
    const gaps = moves.slice(1).map((e, i) => e.f - moves[i].f);
    expect(Math.min(...gaps.filter((g) => g > 0))).toBeGreaterThanOrEqual(30);
    const solvedAt = at.find((e) => e.what.startsWith('solved'))!.f;
    const next = moves.find((e) => e.f > solvedAt)!.f;
    expect(next - solvedAt).toBeGreaterThanOrEqual(120);
    // and the game has gone on with it, a frame for each of its own
    expect(game.t).toBeCloseTo(60, 6);
  });

  it('lets the spring go once its answer is on, on a level that waits, and watches what it made', () => {
    const { game, told } = newGame(null, contentOf([waitingOn('turn-back', { chains: 1 }), waitingOn('first-turn')]));
    const pilot = new Autopilot(game, seeded(2));
    const at: { f: number; what: string }[] = [];
    for (let f = 0; f < 60 * 60; f++) {
      const n = told.length;
      pilot.step(DT);
      for (const what of told.slice(n)) at.push({ f, what });
      if (f % 30 === 0) expect(checkInvariants(game)).toEqual([]);
    }
    const solvedAt = at.find((e) => e.what.startsWith('solved'))!.f;
    expect(at.find((e) => e.f > solvedAt)!.f - solvedAt).toBeGreaterThanOrEqual(120);
    expect(told.filter((t) => t === 'ran').length).toBeGreaterThan(5);
    expect(told.filter((t) => t.startsWith('solved')).length).toBeGreaterThan(5);
  });
});
