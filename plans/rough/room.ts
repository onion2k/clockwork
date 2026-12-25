// The largest rounds of bare plate each level leaves, clear of every wheel that could be put anywhere, in the world's units.
import { LEVELS } from '../../src/levels';
import { fixed, fits } from '../../src/train';
import { SIZES } from '../../src/level';
import { PLATE, holeAt } from '../../src/view';
for (const l of LEVELS as any[]) {
  const discs: number[][] = l.holes.map((_: unknown, i: number) => [...holeAt(l, i), 4]);
  const own = fixed(l) as any[];
  for (const p of own) discs.push([...holeAt(l, p.hole), p.size * 10 + 1.5]);
  l.holes.forEach((_: unknown, hole: number) => { for (const size of SIZES) for (const tier of [0, 1] as const) { try { if (!fits(l, [], { hole, tier, size } as any)) discs.push([...holeAt(l, hole), size * 10 + 1.5]); } catch {} } });
  const found: number[][] = [];
  for (let n = 0; n < 5; n++) {
    let best = [0, 0, 0];
    for (let x = PLATE.x - 41; x <= PLATE.x + 41; x += 0.5) for (let y = PLATE.y - 53; y <= PLATE.y + 53; y += 0.5) {
      let r = Math.min(40.5 - Math.abs(x - PLATE.x), 52.5 - Math.abs(y - PLATE.y));
      // the screw and its scrolls
      r = Math.min(r, Math.hypot(Math.abs(x - PLATE.x) - 37, Math.abs(y - PLATE.y) - 49) - 4);
      for (const [a, b, c] of discs) r = Math.min(r, Math.hypot(x - a, y - b) - c);
      for (const [a, b, c] of found) r = Math.min(r, Math.hypot(x - a, y - b) - c - 1.5);
      if (r > best[2]) best = [x, y, r];
    }
    if (best[2] < 3) break;
    found.push(best);
  }
  console.log(l.id.padEnd(21), found.map((f) => `${f[2].toFixed(1)}@${f[0]},${f[1]}`).join('  '));
}
