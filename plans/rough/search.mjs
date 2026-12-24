// node search.mjs <seed> <dials> <free holes> <most parts> <seconds>: random plates, and what puzzles they hold.
import { trains, luck, random, count, show, same, W, H } from './solver.mjs';
const [seed, dials, free, most, secs] = process.argv.slice(2).map(Number), rnd = random(seed), pick = (n) => Math.floor(rnd() * n);
const end = Date.now() + secs * 1000, found = []; let plates = 0, dull = 0;
while (Date.now() < end) {
  const holes = []; let tries = 0;
  while (holes.length < 1 + dials + free && tries++ < 300) { const p = [pick(7), pick(9)]; if (holes.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2)) holes.push(p); }
  if (holes.length < 1 + dials + free) continue;
  const xs = holes.map((p) => p[0]), ys = holes.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const level = { holes, box: [cx - W / 2, cy - H / 2, cx + W / 2, cy + H / 2], dials: Array.from({ length: dials }, (_, i) => ({ at: i + 1, want: null })) };
  plates++;
  const all = trains(level, [3, 3, 2, 2], most); if (all.length < 4) { dull++; continue; }
  const by = new Map(); for (const t of all) { const k = t.read.map(show).join(' & '); (by.get(k) ?? by.set(k, []).get(k)).push(t); }
  for (const [k, sols] of by) {
    const least = Math.min(...sols.map((t) => t.parts.length)); if (least < most - 1) continue;
    if (sols.some((t) => t.read.some((f) => Math.max(Math.abs(f[0]), f[1]) > 9))) continue;
    const s = sols.find((t) => t.parts.length === least), need = count(s.parts.map((p) => p.s));
    for (const extra of [[0, 1, 0, 0], [0, 0, 1, 0], [1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1]]) {
      const tray = need.map((n, i) => n + extra[i]), within = all.filter((t) => count(t.parts.map((p) => p.s)).every((n, i) => n <= tray[i]));
      const right = within.filter((t) => t.read.map(show).join(' & ') === k), wrong = new Set(within.map((t) => t.read.map(show).join(' & '))); wrong.delete(k);
      if (right.length > 2 || wrong.size < 3) continue;
      found.push({ k, holes, box: level.box, dials: level.dials.map((d, i) => ({ at: d.at, want: s.read[i] })), tray, right: right.length, wrong: wrong.size, tempt: [...wrong].slice(0, 5), parts: least, stacks: s.at.filter((p, h) => h && p[0] && p[1]).length, sol: s.parts });
    }
  }
}
found.sort((a, b) => b.wrong - a.wrong || a.right - b.right);
const seen = new Set(), best = []; for (const f of found) { const id = JSON.stringify(f.holes); if (seen.has(id)) continue; seen.add(id); f.luck = luck(f, 4000, rnd); best.push(f); if (best.length === 6) break; }
console.log(JSON.stringify({ what: `${dials} dial(s), ${free} free holes, up to ${most} parts`, plates, dull, puzzles: found.length, plates_with: new Set(found.map((f) => JSON.stringify(f.holes))).size, best }));
