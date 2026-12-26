/** A frog and its rope. */
import { describe, expect, it } from 'vitest';
import type { Frog } from '../../src/acts/frog';
import type { StagePlan } from '../../src/level';
import { Stage } from '../../src/stage';
import { level, played, poses, SPRING, told } from '../staging';

const all = (speed: number) => poses('frog', speed, ({ a, act }) => ({ a, blue: act.blue, down: (act as Frog).down }));

describe('a frog', () => {
  it('a frog that is knocked down lies for half a second, and is up in as little again', () => {
    let since = -1,
      falls = 0;
    played('frog', 0, 40, ({ jolted, act }) => {
      const { down } = act as Frog;
      if (jolted) {
        since = 0;
        falls++;
      } else if (since >= 0) since += 1 / 60;
      if (since < 0 || since > 0.86) expect(down).toBe(0);
      else if (since < 0.49) expect(down).toBe(1);
      else if (since > 0.55 && since < 0.8) {
        expect(down).toBeGreaterThan(0);
        expect(down).toBeLessThan(1);
      }
    });
    expect(falls).toBeGreaterThan(5);
  });

  it('a frog is over the rope when it comes by, or is knocked down by it and gets up again', () => {
    const right = all(1).slice(300);
    expect(right.every((p) => p.down === 0)).toBe(true);
    for (const { a, blue } of right) if (Math.abs(a - Math.round(a)) < 0.02) expect(blue).toBeGreaterThan(0.5);
    const still = all(0.5);
    expect(still.some((p) => p.down > 0.9)).toBe(true);
    expect(still.some((p) => p.down === 0)).toBe(true);
    for (const p of still) if (p.down > 0) expect(p.blue).toBe(0);
  });

  it('a frog is not laid out with less motion asked for', () => {
    const at = level('frog', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 3000; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
      expect((stage.act as Frog).down).toBe(0);
    }
  });
});
