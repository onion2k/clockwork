// node dial-search.mjs '<json>': the best puzzles found whose dials come with their wheels, as lines of JSON.
// budget 1 looks for plates for any wheels at all, with several ways of different lengths.
// seed, dials, free (holes), most (parts), least (parts), chain 0|1, spare (parts over at the most), tiers 1|2, sizes (for a dial), secs, wrong (the fewest wrong speeds to be had), top
import { rng } from './chain-engine.mjs';
import { plate, trains } from './dial-engine.mjs';
const o = { seed: 1, dials: 1, free: 3, most: 4, least: 1, chain: 0, spare: 2, tiers: 2, sizes: [1, 2, 3, 4], secs: 40, wrong: 2, right: 1, top: 25, minStacks: 0, budget: 0, ways: 3, ...JSON.parse(process.argv[2]) };
const rnd = rng(o.seed), pick = (n) => Math.floor(rnd() * n), end = Date.now() + o.secs * 1000, D = o.dials, N = 1 + D + o.free;
const EXTRA = []; for (let a = 0; a <= o.spare; a++) for (let b = 0; b <= o.spare; b++) for (let c = 0; c <= o.spare; c++) for (let d = 0; d <= 1; d++) if (a + b + c + d <= o.spare) EXTRA.push([a, b, c, d]);
const spread = (h) => h.every((q, i) => h.every((p, j) => i === j || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= 4));
const span = (h, k) => Math.max(...h.map((p) => p[k])) - Math.min(...h.map((p) => p[k])), mid = (h, k) => (Math.max(...h.map((p) => p[k])) + Math.min(...h.map((p) => p[k]))) / 2;
const own = () => ({ t: o.tiers > 1 ? pick(2) : 0, s: o.sizes[pick(o.sizes.length)] });
const random = () => { for (;;) { const h = []; let t = 0; while (h.length < N && t++ < 200) { const p = [pick(7), pick(9)]; if (spread([...h, p])) h.push(p); } if (h.length === N) return { h, own: Array.from({ length: D }, own) }; } };
const nudge = (g) => { for (let t = 0; t < 60; t++) { const h = g.h.map((p) => [...p]), w = g.own.map((x) => ({ ...x })); if (rnd() < 0.25) w[pick(D)] = own(); else { const i = pick(N); if (rnd() < 0.6) { h[i][0] += pick(3) - 1; h[i][1] += pick(3) - 1; } else h[i] = [pick(7), pick(9)]; } if (spread(h) && span(h, 0) <= 6 && span(h, 1) <= 8) return { h, own: w }; } return random(); };
let plates = 0;
function judge(g) {
  plates++; const middle = [mid(g.h, 0), mid(g.h, 1)], p = plate(g.h, g.own, middle); if (!p) return null;
  const by = new Map(); let n = 0;
  const { whole } = trains(p, [3, 3, 2, 2], o.most, o.chain, (on, chain, sn, sd) => { n++; let k = ''; for (let d = 1; d <= D; d++) { if (Math.abs(sn[d]) > 6 || sd[d] > 8) k = '-'; if (k !== '-') k += `${sn[d]}/${sd[d]} `; } const parts = on.filter((i) => i > D), count = [0, 0, 0, 0]; for (const i of parts) count[p.c[i].s - 1]++; (by.get(k) ?? by.set(k, []).get(k)).push({ parts, chain, count }); });
  if (!whole || !n) return null;
  const all = [...by.values()].flat(); let best = null;
  for (const [k, sols] of by) { if (k === '-' || (o.chain && sols.some((s) => s.chain < 0))) continue;
    if (o.budget) { // any wheels: several ways of different lengths, the shortest of them few, and other speeds to be had
      const lens = sols.map((s) => s.parts.length), short = Math.min(...lens), ways = lens.length, few = lens.filter((x) => x === short).length; if (short < o.least || ways < o.ways || ways > 14 || few > 2 || by.size < 1 + o.wrong) continue;
      const s = sols.find((x) => x.parts.length === short), w = s.parts.map((i) => p.c[i]), hidden = g.own.filter((x) => x.s === 1 && x.t === 0).length; const score = new Set(lens).size * 4 + Math.min(ways, 8) + Math.min(by.size, 8) + short * 2 - few * 2 - hidden * 2;
      if (!best || score > best.score) best = { score, holes: g.h, own: g.own, middle, want: k.trim(), tray: s.count, chain: o.chain, right: ways, wrong: by.size - 1, wrongs: 0, parts: short, stacks: w.length - new Set(w.map((x) => x.h)).size, idle: 0, obvious: 0, sol: w.map((x) => `${x.h}t${x.t}s${x.s}`).join(' '), link: null }; continue; }
    const least = Math.min(...sols.map((s) => s.parts.length)), kinds = new Map(sols.map((s) => [s.count.join(), s.count]));
    for (const need of kinds.values()) for (const e of EXTRA) { const tray = need.map((x, i) => x + e[i]), has = (s) => s.count.every((x, i) => x <= tray[i]);
      const right = sols.filter(has); if (right.length > o.right) continue; const short = Math.min(...right.map((s) => s.parts.length)); if (short < o.least) continue;
      const wrong = new Set(); for (const [q, w] of by) if (q !== k && w.some(has)) wrong.add(q); if (wrong.size < o.wrong) continue; const wrongs = all.filter(has).length - right.length;
      const s = right[0], w = s.parts.map((i) => p.c[i]), used = new Set(w.map((x) => x.h)), idle = o.free - used.size, stacks = w.length - used.size; if (stacks < o.minStacks) continue;
      const extra = e.reduce((a, b) => a + b), obvious = Math.max(0, short - least), hidden = g.own.filter((x) => x.s === 1 && x.t === 0).length;
      // a wrong way that is the right speed and backwards is the best of wrong ways
      const mirror = k.trim().split(' ').map((f) => (f[0] === '-' ? f.slice(1) : `-${f}`)).join(' ') + ' ';
      const score = Math.min(wrong.size, 12) + Math.min(wrongs, 24) / 6 + short * 1.5 + stacks * 1.5 + Math.min(idle, 2) * 1.5 + obvious * 3 - (right.length - 1) * 2 - extra * 0.8 - hidden * 2 + (wrong.has(mirror) ? 1.5 : 0) - Math.max(0, idle - 2) * 2;
      if (!best || score > best.score) best = { score: +score.toFixed(1), holes: g.h, own: g.own, middle, want: k.trim(), tray, chain: o.chain, right: right.length, wrong: wrong.size, wrongs, parts: short, stacks, idle, obvious, sol: w.map((x) => `${x.h}t${x.t}s${x.s}`).join(' '), link: s.chain < 0 ? null : [p.chains[s.chain].i, p.chains[s.chain].j].map((i) => `${p.c[i].h}t${p.c[i].t}s${p.c[i].s}`).join('~') };
    } }
  return best;
}
const top = new Map(), sign = (b) => { const w = b.sol.split(' ').filter(Boolean).map((x) => [+x[0], x.slice(1)]), h = [0, ...b.own.map((_, i) => i + 1), ...new Set(w.map((x) => x[0]))], far = []; for (const i of h) for (const j of h) if (i < j) far.push((b.holes[i][0] - b.holes[j][0]) ** 2 + (b.holes[i][1] - b.holes[j][1]) ** 2); return b.want.split(' ').sort().join() + '|' + w.map((x) => x[1]).sort().join() + '|' + far.sort((x, y) => x - y).join(); };
const keep = (b, g) => { const id = sign(b); if (!top.has(id) || top.get(id).score < b.score) top.set(id, b); };
while (Date.now() < end) { let at = null, g; for (let i = 0; i < 400 && !at && Date.now() < end; i++) at = judge((g = random())); if (!at) continue; let stuck = 0; while (stuck < 90 && Date.now() < end) { const x = nudge({ h: at.holes, own: at.own }), b = judge(x); if (b && b.score >= at.score) { stuck = b.score > at.score ? 0 : stuck + 1; at = b; } else stuck++; } keep(at); }
console.error(`${process.argv[2]}: ${plates} plates, ${top.size} kept`);
for (const b of [...top.values()].sort((a, b) => b.score - a.score).slice(0, o.top)) console.log(JSON.stringify(b));
