// How large a window each level with a toy has the room for, by its shape, as it lies and with the puzzle slid or turned on
// its plate where that leaves it the same puzzle. `npx tsx plans/rough/toy-room.ts [level ...]`
import { readLevel, type Level, type Point } from '../../src/level';
import { LEVELS } from '../../src/levels';
import { everyWheel } from '../../src/room';
import { seen } from '../../src/stand';

const only = process.argv.slice(2);
/** Each way of turning a puzzle over or about that leaves its rows and columns rows and columns. */
const WAYS: readonly [string, (p: Point) => Point][] = [
  ['as it is', ([x, y]) => [x, y]],
  ['half round', ([x, y]) => [-x, -y]],
  ['quarter', ([x, y]) => [-y, x]],
  ['three quarters', ([x, y]) => [y, -x]],
];
// a mirror's image is the same puzzle too, but for a dial with a front; it is asked for as well
const MIRRORS: readonly [string, (p: Point) => Point][] = [
  ['mirrored', ([x, y]) => [-x, y]],
  ['upside down', ([x, y]) => [x, -y]],
  ['mirrored quarter', ([x, y]) => [y, x]],
  ['mirrored three quarters', ([x, y]) => [-y, -x]],
];
const SHAPES: Record<string, number> = { square: 1, wide: 1.45, 'very wide': 1.8, tall: 1 / 1.35 };
const LEFT = -46 + 5, FOOT = 24 - 58 + 5, W = 83, H = 107;
const fitsOf = (level: Level) => everyWheel(level).map((p) => `${p.hole}.${p.tier}.${p.size}`).sort().join();

function rooms(level: Level): Record<string, { w: number; at: Point }> {
  const room = seen(level), sum = new Int32Array((W + 1) * (H + 1));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++)
    sum[(j + 1) * (W + 1) + i + 1] = sum[j * (W + 1) + i + 1] + sum[(j + 1) * (W + 1) + i] - sum[j * (W + 1) + i] + (room.round(LEFT + i, FOOT + j) < 0 ? 1 : 0);
  const clear = (x: number, y: number, w: number, h: number) => {
    const a = Math.round(x - w / 2 - LEFT), b = Math.round(y - h / 2 - FOOT), c = Math.round(x + w / 2 - LEFT), d = Math.round(y + h / 2 - FOOT);
    if (a < 0 || b < 0 || c >= W || d >= H) return false;
    return sum[d * (W + 1) + c] - sum[b * (W + 1) + c] - sum[d * (W + 1) + a] + sum[b * (W + 1) + a] === 0;
  };
  const out: Record<string, { w: number; at: Point }> = {};
  for (const [name, aspect] of Object.entries(SHAPES)) {
    let best = { w: 0, at: [0, 0] as Point };
    for (let y = FOOT + 5; y < FOOT + H - 5; y++) for (let x = LEFT + 5; x < LEFT + W - 5; x++)
      while (clear(x, y, best.w + 1, (best.w + 1) / aspect)) best = { w: best.w + 1, at: [x, y] };
    out[name] = best;
  }
  let round = 0, k = 0;
  room.free.forEach((f, i) => { if (f > round) [round, k] = [f, i]; });
  out.round = { w: 2 * round, at: room.at(k) };
  return out;
}
for (const level of LEVELS.filter((l) => l.toy && (!only.length || only.includes(l.id)))) {
  const was = fitsOf(level), told: string[] = [];
  const best: Record<string, [number, string]> = {};
  for (const [way, to] of [...WAYS, ...MIRRORS]) {
    const holes = level.holes.map(to), xs = holes.map((p) => p[0]), ys = holes.map((p) => p[1]);
    const [mx, my] = to(level.middle);
    for (let dx = -2; dx <= 2; dx += 0.5) for (let dy = -3; dy <= 3; dy += 0.5) {
      const middle: Point = [mx + dx, my + dy];
      if (Math.max(...xs) - middle[0] > 4 || middle[0] - Math.min(...xs) > 4 || Math.max(...ys) - middle[1] > 5 || middle[1] - Math.min(...ys) > 5) continue;
      let other: Level;
      try { other = readLevel({ ...level, holes, middle }); } catch { continue; }
      if (fitsOf(other) !== was) continue;
      const r = rooms(other), first = way === 'as it is' && !dx && !dy;
      if (first) told.push(Object.entries(r).map(([n, { w }]) => `${n} ${w.toFixed(0)}`).join(', '));
      for (const [n, { w, at }] of Object.entries(r)) if (w > (best[n]?.[0] ?? 0) + 0.5) best[n] = [w, `${way} middle ${middle} at ${at.map((v) => v.toFixed(0))}`];
    }
  }
  console.log(`${level.id} (${level.toy}, ${level.dials.length})\n  now: ${told}\n  best: ${Object.entries(best).map(([n, [w, how]]) => `${n} ${w.toFixed(0)} [${how}]`).join('; ')}`);
}
