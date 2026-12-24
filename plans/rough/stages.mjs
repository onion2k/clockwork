// node stages.mjs <budget|missing|stack> <dials> <free> <seed>
import { trains, luck, random, count, show, W, H } from './solver.mjs';
const [stage, D, F, seed] = process.argv.slice(2), dials = +D, free = +F, rnd = random(+seed), pick = (n) => Math.floor(rnd() * n), end = Date.now() + 25000, got = new Map(); let plates = 0, base = null, worth = -1, stale = 0;
// every step from one hole to another that two wheels can span: along a row or a column, or the long side of a 3-4-5
const NEAR = []; for (let x = -6; x <= 6; x++) for (let y = -8; y <= 8; y++) { const d = Math.hypot(x, y); if (d >= 2 && d <= 7 && Number.isInteger(d)) NEAR.push([x, y]); }
while (Date.now() < end) {
  let holes = [], tries = 0;
  if (base && stale < 120) { holes = base.map((p) => [...p]); const i = pick(holes.length), from = holes[pick(holes.length)], o = NEAR[pick(NEAR.length)]; holes[i] = [from[0] + o[0], from[1] + o[1]]; stale++; if (holes[i][0] < 0 || holes[i][1] < 0 || holes[i][0] > 6 || holes[i][1] > 8 || holes.some((q, j) => j !== i && Math.hypot(q[0] - holes[i][0], q[1] - holes[i][1]) < 2)) continue; }
  else { base = null; worth = -1; stale = 0; while (holes.length < 1 + dials + free && tries++ < 200) { const from = holes[pick(holes.length)] ?? [0, 0], o = NEAR[pick(NEAR.length)], p = holes.length ? [from[0] + o[0], from[1] + o[1]] : [pick(7), pick(9)]; if (p[0] < 0 || p[1] < 0 || p[0] > 6 || p[1] > 8) continue; if (holes.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2)) holes.push(p); } }
  if (holes.length < 1 + dials + free) continue; plates++;
  const xs = holes.map((p) => p[0]), ys = holes.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const level = { holes, box: [cx - W / 2, cy - H / 2, cx + W / 2, cy + H / 2], dials: Array.from({ length: dials }, (_, i) => ({ at: i + 1, want: null })) };
  const all = trains(level, [6, 6, 6, 6], stage === 'stack' ? 3 : 5); { const f = new Set(all.map((t) => t.read.map(show).join())).size * 3 + Math.min(all.length, 40); if (f > worth) { worth = f; stale = 0; } if (f >= worth) base = holes; } if (all.length < 3) continue;
  const by = new Map(); for (const t of all) { const k = t.read.map(show).join(' & '); (by.get(k) ?? by.set(k, []).get(k)).push(t); }
  for (const [k, sols] of by) {
    if (sols.some((t) => t.read.some((f) => Math.max(Math.abs(f[0]), f[1]) > 6))) continue;
    const least = Math.min(...sols.map((t) => t.parts.length)), cheap = sols.filter((t) => t.parts.length === least), make = (tray, s, o) => ({ k, holes, box: level.box, dials: level.dials.map((d, i) => ({ at: d.at, want: s.read[i] })), tray, least, sol: s.parts, ...o });
    const inside = (tray) => (t) => count(t.parts.map((p) => p.s)).every((n, i) => n <= tray[i]);
    let g = null;
    if (stage === 'budget' && least >= 3 && sols.length >= 2 && by.size >= 6) g = make([6, 6, 6, 6], cheap[0], { good: by.size + (sols.some((t) => t.parts.length > least) ? 3 : 0) - cheap.length, right: sols.length, wrong: by.size - 1, cheap: cheap.length });
    if (stage === 'stack' && least === 3 && sols.length <= 2) { const tray = count(cheap[0].parts.map((p) => p.s)), w = new Set(all.filter(inside(tray)).map((t) => t.read.map(show).join(' & '))); if (cheap[0].at.some((p, h) => h && p[0] && p[1])) g = make(tray, cheap[0], { good: w.size, right: all.filter(inside(tray)).filter((t) => t.read.map(show).join(' & ') === k).length, wrong: w.size - 1 }); }
    if (stage === 'missing') for (const s of sols.filter((t) => t.parts.length > least)) for (const extra of [[0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [1, 1, 0, 0], [0, 1, 0, 1]]) {
      const tray = count(s.parts.map((p) => p.s)).map((n, i) => n + extra[i]), can = all.filter(inside(tray)), right = can.filter((t) => t.read.map(show).join(' & ') === k);
      if (right.some((t) => t.parts.length === least) || right.length !== 1) continue;
      const w = new Set(can.map((t) => t.read.map(show).join(' & '))); if (w.size < 3) continue;
      // what the easiest answer wants that the tray has not got
      const short = cheap.map((t) => count(t.parts.map((p) => p.s)).map((n, i) => Math.max(0, n - tray[i])));
      const by1 = short.some((q) => q.reduce((a, b) => a + b) === 1), o = make(tray, s, { good: w.size + (by1 ? 5 : 0), right: 1, wrong: w.size - 1, short: short.map((q) => q.join('')).join(',') }); if (!g || o.good > g.good) g = o;
    }
    if (g) { const id = JSON.stringify(holes); if (!got.has(id) || got.get(id).good < g.good) got.set(id, g); }
  }
}
const best = [...got.values()].sort((a, b) => b.good - a.good).slice(0, 5);
console.log(`\n${stage}, ${dials} dial(s), ${free} free: ${got.size} plates of ${plates}`);
for (const b of best) console.log(` ${b.k} | ${b.holes.map((h) => h.join(',')).join('  ')} | tray ${b.tray.join(' ')} | right ${b.right}${b.cheap ? ` (${b.cheap} at least)` : ''} wrong ${b.wrong} | least anywhere ${b.least}${b.short ? `, tray short by ${b.short}` : ''} | luck ${(luck(b, 1500, rnd) * 100).toFixed(1)}% | ${b.sol.map((p) => `${p.s}@${p.h}${p.t ? 'u' : 'l'}`).join(' ')}`);
