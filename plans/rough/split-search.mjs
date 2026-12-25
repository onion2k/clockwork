// node split-search.mjs '<json>': the best puzzles found where the first dial, or the first `split` of them, is a differential, as lines of JSON.
// seed, dials, split, free (holes), most (parts), least (parts), chain 0|1, spare (parts over at the most), secs, wrong (the fewest wrong speeds to be had),
// alone 1 where the answer is to leave one of its wheels standing, against 1 where its two are to turn opposite ways, top
import { rng } from './chain-engine.mjs';
import { hands, plate, trains } from './split-engine.mjs';
const o = { seed: 1, dials: 1, split: 1, free: 3, most: 4, least: 2, chain: 0, spare: 0, secs: 40, wrong: 2, right: 1, top: 12, minStacks: 0, alone: 0, against: 0, ...JSON.parse(process.argv[2]) };
const rnd = rng(o.seed), pick = (n) => Math.floor(rnd() * n), end = Date.now() + o.secs * 1000, D = o.dials, N = 1 + D + o.free;
const EXTRA = []; for (let a = 0; a <= o.spare; a++) for (let b = 0; b <= o.spare; b++) for (let c = 0; c <= o.spare; c++) for (let d = 0; d <= 1; d++) if (a + b + c + d <= o.spare) EXTRA.push([a, b, c, d]);
const spread = (h) => h.every((q, i) => h.every((p, j) => i === j || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= 4));
const span = (h, k) => Math.max(...h.map((p) => p[k])) - Math.min(...h.map((p) => p[k])), mid = (h, k) => (Math.max(...h.map((p) => p[k])) + Math.min(...h.map((p) => p[k]))) / 2;
// never two of a size, or nothing would be seen of the lower; a small one under a larger is seen through its openings
const PAIRS = []; for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) if (a !== b) for (let k = 0; k < 6 - Math.max(a, b); k++) PAIRS.push([a, b]);
const own = (i) => { if (i < o.split) { const [a, b] = PAIRS[pick(PAIRS.length)]; return [{ t: 0, s: a }, { t: 1, s: b }]; } return [{ t: pick(2), s: 1 + pick(3) }]; };
// a hole anywhere is hardly ever where a wheel would meet another, so most are put where one could: along a row, a column or a 3-4-5 from one there is
const STEPS = []; for (let d = 2; d <= 6; d++) STEPS.push([d, 0], [-d, 0], [0, d], [0, -d]); for (const x of [3, -3]) for (const y of [4, -4]) STEPS.push([x, y], [y, x]);
const hung = (h) => { if (!h.length || rnd() < 0.1) return [pick(7), pick(9)]; const [x, y] = h[pick(h.length)], [dx, dy] = STEPS[pick(STEPS.length)]; return [x + dx, y + dy]; };
const small = (h) => span(h, 0) <= 6 && span(h, 1) <= 8;
const random = () => { for (;;) { const h = []; let t = 0; while (h.length < N && t++ < 200) { const p = hung(h); if (spread([...h, p]) && small([...h, p])) h.push(p); } if (h.length === N) { for (let i = N; i-- > 1;) { const j = pick(i + 1); [h[i], h[j]] = [h[j], h[i]]; } return { h, own: Array.from({ length: D }, (_, i) => own(i)) }; } } };
const nudge = (g) => { for (let t = 0; t < 60; t++) { const h = g.h.map((p) => [...p]), w = [...g.own]; if (rnd() < 0.25) { const i = pick(D); w[i] = own(i); } else { const i = pick(N); h[i] = hung(h.filter((_, j) => j !== i)); } if (spread(h) && small(h)) return { h, own: w }; } return random(); };
let plates = 0;
const plain = (f) => { const [n, d] = f.split('/').map(Number); return Math.abs(n) <= 6 && d <= 8; };
// a speed has to be told by eye, from the frame that goes round at it: a half is, and five eighths is not
const ease = (k) => k.split(' ').reduce((sum, f) => { const [n, d] = f.split('/').map(Number); return sum + (Math.abs(n) === 1 && d <= 4 ? 3 : (Math.abs(n) === 3 && (d === 2 || d === 4)) || d === 1 ? 2 : d > 4 ? -4 : 0); }, 0) / D;
function judge(g) {
  plates++; const middle = [mid(g.h, 0), mid(g.h, 1)], p = plate(g.h, g.own, middle); if (!p) return null;
  const by = new Map(); let n = 0;
  const { whole } = trains(p, [3, 3, 2, 2], o.most, o.chain, (on, chain, sn, sd) => { n++; const f = hands(p, sn, sd), k = f.join(' ');
    const sides = p.sides.slice(0, o.split).map((ws) => ws.map((i) => (sd[p.c[i].x] ? [sn[p.c[i].x], sd[p.c[i].x]] : null))), parts = on.filter((i) => i > p.O), count = [0, 0, 0, 0]; for (const i of parts) count[p.c[i].s - 1]++;
    (by.get(k) ?? by.set(k, []).get(k)).push({ parts, chain, count, sides, ok: f.every((x) => x !== '0' && plain(x)) }); });
  if (!whole || !n) return null;
  const all = [...by.values()].flat(); let best = null;
  for (const [k, sols] of by) { if (!sols[0].ok || (o.chain && sols.some((s) => s.chain < 0))) continue;
    const both = (s) => s.sides.every((x) => x.every(Boolean)), differ = (s) => s.sides.every(([a, b]) => a[0] * b[1] !== b[0] * a[1]), against = (s) => s.sides.some(([a, b]) => a && b && a[0] * b[0] < 0);
    const least = Math.min(...sols.map((s) => s.parts.length)), kinds = new Map(sols.map((s) => [s.count.join(), s.count]));
    for (const need of kinds.values()) for (const e of EXTRA) { const tray = need.map((x, i) => x + e[i]), has = (s) => s.count.every((x, i) => x <= tray[i]);
      const right = sols.filter(has); if (right.length > o.right) continue; const short = Math.min(...right.map((s) => s.parts.length)); if (short < o.least) continue;
      if (o.alone ? right.some(both) : right.some((s) => !both(s) || !differ(s))) continue; if (o.against && !right.every(against)) continue;
      const wrong = new Set(); for (const [q, w] of by) if (q !== k && w.some(has)) wrong.add(q); if (wrong.size < o.wrong) continue; const others = all.filter(has), wrongs = others.length - right.length, halves = others.filter(both).length - right.filter(both).length;
      const s = right[0], w = s.parts.map((i) => p.c[i]), used = new Set(w.map((x) => x.h)), idle = o.free - used.size, stacks = w.length - used.size; if (stacks < o.minStacks) continue;
      const extra = e.reduce((a, b) => a + b), obvious = Math.max(0, short - least);
      const mirror = k.split(' ').map((f) => (f[0] === '-' ? f.slice(1) : `-${f}`)).join(' ');
      // wrong ways that turn both of its wheels are worth more than those that turn one
      const score = Math.min(wrong.size, 12) + Math.min(halves, 12) / 3 + Math.min(wrongs, 24) / 8 + short * 1.5 + stacks * 1.5 + Math.min(idle, 2) * 1.5 + obvious * 3 - extra * 0.8 + (wrong.has(mirror) ? 1.5 : 0) + (against(s) ? 2 : 0) - Math.max(0, idle - 2) * 2 + ease(k);
      if (!best || score > best.score) best = { score: +score.toFixed(1), holes: g.h, own: g.own.map((ws) => ws.map((x) => `t${x.t}s${x.s}`).join('+')), raw: g.own, middle, want: k, sides: s.sides.map((x) => x.map((y) => (y ? y.join('/') : '-')).join(' & ')).join(' | '), tray, wrong: wrong.size, both: halves, parts: short, stacks, idle, obvious, sol: w.map((x) => `${x.h}t${x.t}s${x.s}`).join(' '), link: s.chain < 0 ? null : [p.chains[s.chain].i, p.chains[s.chain].j].map((i) => `${p.c[i].h}t${p.c[i].t}s${p.c[i].s}`).join('~') };
    } }
  return best;
}
const top = new Map(), sign = (b) => { const w = b.sol.split(' ').filter(Boolean).map((x) => [+x[0], x.slice(1)]), h = [0, ...b.own.map((_, i) => i + 1), ...new Set(w.map((x) => x[0]))], far = []; for (const i of h) for (const j of h) if (i < j) far.push((b.holes[i][0] - b.holes[j][0]) ** 2 + (b.holes[i][1] - b.holes[j][1]) ** 2); return b.want + '|' + w.map((x) => x[1]).sort().join() + '|' + far.sort((x, y) => x - y).join(); };
const keep = (b) => { const id = sign(b); if (!top.has(id) || top.get(id).score < b.score) top.set(id, b); };
while (Date.now() < end) { let at = null; for (let i = 0; i < 400 && !at && Date.now() < end; i++) at = judge(random()); if (!at) continue; let stuck = 0; while (stuck < 90 && Date.now() < end) { const x = nudge({ h: at.holes, own: at.raw }), b = judge(x); if (b && b.score >= at.score) { stuck = b.score > at.score ? 0 : stuck + 1; at = b; } else stuck++; } keep(at); }
console.error(`${process.argv[2]}: ${plates} plates, ${top.size} kept`);
for (const b of [...top.values()].sort((a, b) => b.score - a.score).slice(0, o.top)) { const { raw, ...rest } = b, x = Math.min(...b.holes.map((h) => h[0])), y = Math.min(...b.holes.map((h) => h[1])); console.log(JSON.stringify({ ...rest, holes: b.holes.map((h) => [h[0] - x, h[1] - y]), middle: [b.middle[0] - x, b.middle[1] - y] })); }
