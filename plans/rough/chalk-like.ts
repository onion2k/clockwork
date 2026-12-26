// How like the right drawing the likeliest wrong ones are, for a slate's drawings: npx tsx plans/rough/chalk-like.ts <scale> <loops,out,swing[,swing across]>...
import { likeness } from '../../src/drawing';
import { readLevel } from '../../src/level';
const [scale, ...all] = process.argv.slice(2);
for (const one of all) {
  const [loops, out, swing, across] = one.split(',').map(Number), n = Math.abs(loops);
  const rig = { kind: 'slate', scale: +scale, at: [3, 6], spring: [24, 8], rim: { teeth: 24, toward: 180, by: 90 }, sponge: 0, cranks: [{ chain: [6 * n, 36], arm: [36, 6], toward: 0, out, pens: [{ swing, dye: 'white' }, ...(across ? [{ swing: across, dye: 'rose', across: true }] : [])] }] };
  const level = readLevel({ id: 'a', name: 'a', holes: [[0, 0], [3, 0]], dials: [{ hole: 1, want: { n: Math.sign(loops), d: 1 }, tier: 0, size: 1 }], middle: [3, 4], tray: { kind: 'parts', sizes: [1] }, rig });
  const w = Math.sign(loops), by = [0, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 4 / 3, 1.5, 2, 3, 4, -0.5, -1, -2].map((k) => [k, likeness(level, 0, w * k)]);
  const [k, most] = by.reduce((a, b) => (b[1] > a[1] ? b : a));
  console.log(one.padEnd(20), 'most', most.toFixed(2), 'at', k.toFixed(2), '|', by.map(([k, v]) => `${k.toFixed(2)}:${v.toFixed(2)}`).join(' '));
}
