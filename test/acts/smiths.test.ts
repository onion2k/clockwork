/** Two smiths at one anvil. */
import { describe, expect, it } from 'vitest';
import type { Smiths } from '../../src/acts/smiths';
import type { StagePlan } from '../../src/level';
import { lift, Stage } from '../../src/stage';
import { level, played, poses, SPRING, told, TURN } from '../staging';

const both = (speed: number) => poses('smiths', speed, ({ act: { red, blue } }) => ({ red, blue }));

describe('two smiths', () => {
  it('a hammer is never through the other: where both are down the one is on top', () => {
    for (const speed of [1, 0.5, 2, -1, 1.5])
      for (const { red, blue } of both(speed)) expect(Math.max(red, blue)).toBeGreaterThanOrEqual(0.3);
    // and at the right speed each comes all the way down
    const late = both(1).slice(300);
    expect(Math.min(...late.map((p) => p.red))).toBeCloseTo(0, 2);
    expect(Math.min(...late.map((p) => p.blue))).toBeCloseTo(0, 2);
  });

  it('of two hammers that meet, the one that comes to it last is on top till they part, and it sparks once', () => {
    let tops = '';
    for (const speed of [0.5, 2, -1, 1.5]) {
      let top: 'red' | 'blue' | null = null,
        since = 0,
        // they are found together as the level opens, with nothing told of it
        found = true;
      played('smiths', speed, 60, ({ a, b, act, jolted }) => {
        const pose = act as Smiths,
          { sparks } = pose;
        const red = lift('smiths', 0, a),
          blue = lift('smiths', 1, b);
        if (red >= 0.3 || blue >= 0.3) {
          expect([pose.red, pose.blue]).toEqual([red, blue]);
          top = null;
          found = false;
          return;
        }
        if (!top) {
          top = red > blue ? 'red' : 'blue';
          tops += top;
          since = 0;
          if (!found) expect(jolted).toBe(true);
        } else since += 1 / 60;
        if (!found) expect(sparks).toBeCloseTo(since, 6);
        expect(pose[top]).toBe(0.3);
        expect(top === 'red' ? pose.blue : pose.red).toBe(top === 'red' ? blue : red);
      });
    }
    expect(tops).toMatch(/red/);
    expect(tops).toMatch(/blue/);
  });

  it('a hammer sparks as it comes down on the anvil, and not as it lies there', () => {
    const at = level('smiths', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    let blows = 0;
    for (let i = 0; i < 2000; i++) {
      stage.step(told({ gone: TURN / 400, speed: 1, right: true, atOnce: true }));
      if ((stage.act as Smiths).sparks) continue;
      blows++;
      expect(Math.min(stage.act.red, stage.act.blue)).toBeLessThan(0.02);
    }
    expect(blows).toBe(20);
  });

  it('no spark flies with less motion asked for', () => {
    const at = level('smiths', 1, 1),
      stage = new Stage(at.rig as StagePlan, at);
    for (let i = 0; i < 3000; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
      expect((stage.act as Smiths).sparks).toBe(Infinity);
    }
  });
});
