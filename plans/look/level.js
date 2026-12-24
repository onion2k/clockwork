// The level itself, without its picture: which wheel stands where, how fast it turns and where its teeth are.
// The tooth shape is Crack the Safe 2's own (train.js), scaled so that a wheel of size n has 16n teeth and a
// radius of 10n, which is what makes size and reach one thing.
import { toothProfile, moduleSize } from 'cts2/train.js';

export const UNIT = 10;
export const TEETH = 16;
const SCALE = (2 * UNIT) / TEETH / moduleSize;

/** The outline of a wheel of this size, counter-clockwise, its first tooth's middle on +x. */
export function toothOutline(size) {
  const n = size * TEETH, tooth = toothProfile(n), out = [];
  for (let i = 0; i < n; i++)
    for (const [r, a] of tooth) {
      const t = (i / n) * 2 * Math.PI + a;
      out.push([r * SCALE * Math.cos(t), r * SCALE * Math.sin(t)]);
    }
  return out;
}

export const HOLES = { spring: [0, 0], corner: [30, 0], spare: [0, 40], dial: [30, 40] };

// spring 1 drives 2 on the lower tier; the 1 stacked on it drives the dial's 3 on the upper
const drives = [
  { id: 'spring', at: 'spring', size: 1, tier: 0 },
  { id: 'two', at: 'corner', size: 2, tier: 0, meshes: 'spring' },
  { id: 'one', at: 'corner', size: 1, tier: 1, stackedOn: 'two' },
  { id: 'three', at: 'dial', size: 3, tier: 1, meshes: 'one' },
];

export const wheels = [];
for (const d of drives) {
  const [x, y] = HOLES[d.at];
  const w = { ...d, x, y, speed: 1, phase: 0 };
  const from = wheels.find((o) => o.id === (d.meshes ?? d.stackedOn));
  if (d.stackedOn) w.speed = from.speed;
  if (d.meshes) {
    const n = w.size * TEETH, nd = from.size * TEETH, a = Math.atan2(y - from.y, x - from.x);
    if (Math.abs(Math.hypot(x - from.x, y - from.y) - (w.size + from.size) * UNIT) > 1e-9) throw new Error(`${w.id} does not reach ${from.id}`);
    w.speed = (-from.speed * nd) / n;
    // a gap has to face the driver's tooth where they touch
    w.phase = a + Math.PI + ((a - from.phase) * nd - Math.PI) / n;
  }
  wheels.push(w);
}
export const angleAt = (w, turned) => w.phase + w.speed * turned;
export const TARGET = 1 / 6;
