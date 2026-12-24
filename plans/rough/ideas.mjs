// node ideas.mjs <idea>: the smallest plates that teach one thing.
import { trains, luck, random, count, show, rig, W, H } from './solver.mjs';
const idea = process.argv[2], rnd = random(5 + idea.length), pick = (n) => Math.floor(rnd() * n), end = Date.now() + 14000, got = new Map();
const plan = { direction: [1, 2, 3, 2, 3], surprise: [1, 2, 3, 2, 3], stack: [1, 1, 3, 3, 3], jam: [1, 3, 4, 3, 4], share: [2, 1, 4, 3, 4] }[idea], [dials, free, most, least, top] = plan;
const jams = (level) => { const r = rig(level); let n = 0, all = 0; for (let i = 0; i < 300; i++) { const at = r.empty(), left = [...level.tray]; for (;;) { const can = []; for (let s = 1; s <= 4; s++) if (left[s - 1]) for (let h = 1; h < r.N; h++) for (let t = 0; t < 2; t++) if (r.fits(at, h, t, s)) can.push([h, t, s]); if (!can.length) break; const [h, t, s] = can[pick(can.length)]; at[h][t] = s; left[s - 1]--; if (!r.turn(at)) { n++; break; } } all++; } return n / all; };
while (Date.now() < end) {
  const holes = []; let tries = 0;
  while (holes.length < 1 + dials + free && tries++ < 200) { const p = [pick(7), pick(8)]; if (holes.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2)) holes.push(p); }
  if (holes.length < 1 + dials + free) continue;
  const xs = holes.map((p) => p[0]), ys = holes.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const level = { holes, box: [cx - W / 2, cy - H / 2, cx + W / 2, cy + H / 2], dials: Array.from({ length: dials }, (_, i) => ({ at: i + 1, want: null })) };
  const all = trains(level, [2, 2, 2, 1], most); if (all.length < 2) continue;
  for (const s of all) {
    if (s.parts.length < least || s.parts.length > top || s.read.some((f) => Math.max(Math.abs(f[0]), f[1]) > 6)) continue;
    const stacks = s.at.filter((p, h) => h && p[0] && p[1]).length, need = count(s.parts.map((p) => p.s)), k = s.read.map(show).join(' & ');
    for (const extra of idea === 'stack' ? [[0, 0, 0, 0]] : [[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]) {
      const tray = need.map((n, i) => n + extra[i]), within = all.filter((t) => count(t.parts.map((p) => p.s)).every((n, i) => n <= tray[i]));
      const right = within.filter((t) => t.read.map(show).join(' & ') === k), wrong = new Set(within.map((t) => t.read.map(show).join(' & '))); wrong.delete(k);
      const full = { holes, box: level.box, dials: level.dials.map((d, i) => ({ at: d.at, want: s.read[i] })), tray };
      let good = 0;
      if (idea === 'direction' && !stacks && right.length === 1 && wrong.has(show([-s.read[0][0], s.read[0][1]]))) good = 5 + wrong.size;
      if (idea === 'surprise' && !stacks && right.length === 2 && wrong.size) { const mid = right.map((t) => t.parts.filter((p) => p.h !== 1).map((p) => p.s).join()); const last = right.map((t) => t.parts.find((p) => p.h === 1).s); if (mid[0] !== mid[1] && last[0] === last[1]) good = 5 + wrong.size; }
      if (idea === 'stack' && stacks === 1 && right.length === 1) good = 5 + wrong.size;
      if (idea === 'jam' && right.length === 1 && wrong.size >= 1) { const j = jams(full); if (j > 0.3) good = j * 10 + wrong.size - stacks; }
      if (idea === 'share' && right.length === 1 && wrong.size >= 2 && !same2(s)) good = 5 + wrong.size - stacks;
      if (good) { const id = JSON.stringify(holes); if (!got.has(id) || got.get(id).good < good) got.set(id, { good, k, ...full, right: right.length, wrong: wrong.size, tempt: [...wrong].slice(0, 5), parts: s.parts.length, stacks, sol: s.parts }); }
    }
  }
}
function same2(s) { return s.parts.length < 3; }
const best = [...got.values()].sort((a, b) => b.good - a.good).slice(0, 5); for (const b of best) { b.luck = luck(b, 2000, rnd); b.jam = jams(b); }
for (const b of best) console.log(`${idea} | ${b.k} | holes ${b.holes.map((h) => h.join(',')).join('  ')} | tray ${b.tray.join(' ')} | right ${b.right} wrong ${b.wrong} (${b.tempt.join('; ')}) | luck ${(b.luck * 100).toFixed(0)}% jam ${(b.jam * 100).toFixed(0)}% | ${b.sol.map((p) => `${p.s}@${p.h}${p.t ? 'u' : 'l'}`).join(' ')}`);
