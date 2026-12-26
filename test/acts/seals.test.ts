/** Two seals and a ball. */
import { describe, expect, it } from 'vitest';
import type { Seals } from '../../src/acts/seals';
import type { StagePlan } from '../../src/level';
import { Stage } from '../../src/stage';
import { level, played, poses, SPRING, told } from '../staging';

const all = (speed: number) => poses('seals', speed, ({ a, act }) => ({ a, ball: { ...(act as Seals).ball } }));

describe('two seals', () => {
  it('a ball goes from the one seal to the other and back, or is dropped on the floor and another begun', () => {
    for (const { ball, a } of all(1).slice(300)) {
      expect(ball.live).toBe(true);
      const u = a - Math.floor(a);
      // on the red one's nose at a whole beat, and on the blue one's half way to the next
      if (u < 0.01 || u > 0.99) expect(Math.abs(ball.x + 1)).toBeLessThan(0.1);
      if (Math.abs(u - 0.5) < 0.01) expect(Math.abs(ball.x - 1)).toBeLessThan(0.1);
      // up and over by the same arc each way
      const t = (2 * u) % 1;
      expect(ball.y).toBeCloseTo(4 * t * (1 - t), 9);
      expect(ball.x).toBeCloseTo(u < 0.5 ? 4 * u - 1 : 3 - 4 * u, 9);
    }
    const missed = all(0.5);
    expect(missed.some(({ ball }) => ball.live && ball.y < -0.5)).toBe(true);
    for (const { ball } of missed) expect(ball.y).toBeGreaterThanOrEqual(-1);
  });

  it('a ball that is missed falls past the seal, comes half as fast off the floor, and is still', () => {
    let since = -1,
      misses = 0;
    const lands = Math.sqrt(1 / 3);
    played('seals', 0, 40, ({ a, jolted, act }) => {
      const { ball } = act as Seals;
      if (jolted) {
        since = 0;
        misses++;
      }
      if (a - Math.floor(a) < 0.5) since = -1;
      if (since < 0) return;
      since += 1 / 60;
      expect(ball.x).toBeCloseTo(1 + since / 2, 6);
      if (since < lands) expect(ball.y).toBeCloseTo(-3 * since ** 2, 6);
      else if (since < 2 * lands) {
        // off the floor at half of what it came down with, and so up a quarter of the way
        const t = (since - lands) / lands;
        expect(ball.y).toBeCloseTo(-1 + t * (1 - t), 6);
      } else expect(ball.y).toBe(-1);
    });
    expect(misses).toBeGreaterThan(5);
  });

  it('a ball that is missed is not seen with less motion asked for', () => {
    let missed = 0;
    const at = level('seals', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 3000; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
      const { ball } = stage.act as Seals;
      expect(ball.live && ball.y < 0).toBe(false);
      if (!ball.live) missed++;
    }
    expect(missed).toBeGreaterThan(500);
  });
});
