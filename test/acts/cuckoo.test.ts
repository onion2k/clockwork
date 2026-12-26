/** A cuckoo and the doors of its clock. */
import { describe, expect, it } from 'vitest';
import { lift } from '../../src/stage';
import { played, poses } from '../staging';

const both = (speed: number) => poses('cuckoo', speed, ({ act: { red, blue } }) => ({ red, blue }));

describe('a cuckoo', () => {
  it('a cuckoo is never through its door: out past it only while it stands open', () => {
    let out = 0,
      held = 0;
    for (const speed of [1, 0.5, 2, -1, 1.5, 0.25])
      for (const { red, blue } of both(speed)) {
        if (blue > 0.4) {
          out++;
          expect(red).toBeGreaterThanOrEqual(0.5);
        }
        if (blue > 0.25 && blue < 0.4 && red < 0.5) held++;
      }
    expect(out).toBeGreaterThan(100);
    expect(held).toBeGreaterThan(100);
  });

  it('a cuckoo goes no faster than it flies, does not open a door from within, and holds one it is out of', () => {
    for (const speed of [1, 0.5, 2, -1, 1.5, 0.25, 9]) {
      let was = 0,
        holding = 0;
      played('cuckoo', speed, 60, ({ a, act: { red, blue } }) => {
        const open = lift('cuckoo', 0, a);
        expect(Math.abs(blue - was)).toBeLessThanOrEqual(9 / 60 + 1e-9);
        // from behind a door that is not half open it comes as far as the door
        if (was <= 0.38 && open < 0.5) expect(blue).toBeLessThanOrEqual(0.33 + 1e-9);
        if (blue <= 0.38) expect(red).toBe(open);
        else if (open < 0.5) {
          holding++;
          expect(red).toBe(0.5);
        }
        was = blue;
      });
      if (speed === 0.5) expect(holding).toBeGreaterThan(20);
      if (speed === 1) expect(holding).toBeLessThan(40);
    }
  });
});
