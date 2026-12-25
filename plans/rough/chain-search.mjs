// node search.mjs <seed> <dials> <free holes> <most parts> <chains 0|1> <seconds>: the best puzzles found, as lines of JSON.
import { plate, trains, rng } from './chain-engine.mjs';
const [seed, dials, free, most, links, secs] = process.argv.slice(2).map(Number); const rnd = rng(seed), pick = (n) => Math.floor(rnd() * n), end = Date.now() + secs * 1000;
const EXTRA = [[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 1, 0], [0, 0, 1, 1]];
const spread = (holes) => holes.every((q, i) => holes.every((p, j) => i === j || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= 4));
const centre = (holes) => { const x = holes.map((p) => p[0]), y = holes.map((p) => p[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
const fine = (holes) => spread(holes) && Math.max(...holes.map((p) => p[0])) - Math.min(...holes.map((p) => p[0])) <= 6 && Math.max(...holes.map((p) => p[1])) - Math.min(...holes.map((p) => p[1])) <= 8;
const random = () => { for (;;) { const h = []; let t = 0; while (h.length < 1 + dials + free && t++ < 200) { const p = [pick(7), pick(9)]; if (spread([...h, p])) h.push(p); } if (h.length === 1 + dials + free) return h; } };
const nudge = (h) => { for (let t = 0; t < 60; t++) { const n = h.map((p) => [...p]); const i = pick(n.length); if (rnd() < 0.6) { n[i][0] += pick(3) - 1; n[i][1] += pick(3) - 1; } else n[i] = [pick(7), pick(9)]; if (fine(n) && JSON.stringify(n) !== JSON.stringify(h)) return n; } return random(); };
let plates = 0;
function judge(holes) {
  plates++; const middle = centre(holes), p = plate(holes, dials, middle); const by = new Map(); let n = 0;
  const whole = trains(p, [3, 3, 2, 2], most, links, (on, chain, sn, sd) => { n++; let k = ''; for (let d = 1; d <= dials; d++) { if (Math.abs(sn[d]) > 4 || sd[d] > 6) k = '-'; if (k !== '-') k += `${sn[d]}/${sd[d]} `; } const parts = on.slice(1); const count = [0, 0, 0, 0]; for (const i of parts) count[p.c[i].s - 1]++; (by.get(k) ?? by.set(k, []).get(k)).push({ parts, chain, count }); }, 60000);
  if (!whole || n < 4) return null;
  const all = [...by.values()].flat(); let best = null;
  for (const [k, sols] of by) { if (k === '-') continue;
    if (links && sols.some((s) => s.chain < 0)) continue; // a chain has to be needed, whatever cogs there are
    const least = Math.min(...sols.map((s) => s.parts.length));
    const kinds = new Map(sols.map((s) => [s.count.join(), s.count]));
    for (const need of kinds.values()) for (const e of EXTRA) { const tray = need.map((x, i) => x + e[i]); const has = (s) => s.count.every((x, i) => x <= tray[i]);
      const right = sols.filter(has); if (right.length > 2) continue; const short = Math.min(...right.map((s) => s.parts.length)); if (short < most - 2) continue;
      const wrong = new Set(); for (const [q, w] of by) if (q !== k && w.some(has)) wrong.add(q); const wrongs = all.filter(has).length - right.length; if (wrong.size < 2) continue;
      const s = right[0], w = s.parts.map((i) => p.c[i]), used = new Set(w.map((x) => x.h)), idle = holes.length - 1 - used.size, stacks = w.length - used.size;
      const extra = e.reduce((a, b) => a + b), obvious = Math.max(0, short - least);
      const score = Math.min(wrong.size, 12) + Math.min(wrongs, 24) / 6 + short * 1.5 + stacks * 1.5 + Math.min(idle, 2) * 1.5 + obvious * 3 - (right.length - 1) * 2 - extra * 0.8;
      if (!best || score > best.score) best = { score: +score.toFixed(1), holes, middle, dials, want: k.trim(), tray, chain: links, right: right.length, wrong: wrong.size, wrongs, parts: short, stacks, idle, obvious, sol: w.map((x) => `${x.h}t${x.t}s${x.s}`).join(' '), link: s.chain < 0 ? null : [p.chains[s.chain].i, p.chains[s.chain].j].map((i) => `${p.c[i].h}t${p.c[i].t}s${p.c[i].s}`).join('~') };
    } }
  return best;
}
const top = new Map(); const sign = (b) => { const w = b.sol.split(' ').map((x) => [+x[0], x.slice(1)]), h = [0, ...new Set(w.map((x) => x[0]))]; const far = []; for (const i of h) for (const j of h) if (i < j) far.push((b.holes[i][0] - b.holes[j][0]) ** 2 + (b.holes[i][1] - b.holes[j][1]) ** 2); return b.want.split(' ').sort().join() + '|' + w.map((x) => x[1]).sort().join() + '|' + far.sort((x, y) => x - y).join(); };
const keep = (b) => { const id = sign(b); if (!top.has(id) || top.get(id).score < b.score) top.set(id, b); };
while (Date.now() < end) { let at = null; for (let i = 0; i < 60 && !at && Date.now() < end; i++) at = judge(random()); if (!at) continue; let stuck = 0; while (stuck < 70 && Date.now() < end) { const b = judge(nudge(at.holes)); if (b && b.score >= at.score) { stuck = b.score > at.score ? 0 : stuck + 1; at = b; } else stuck++; } keep(at); }
console.error(`dials ${dials} free ${free} most ${most} chains ${links}: ${plates} plates, ${top.size} kept`);
for (const b of [...top.values()].sort((a, b) => b.score - a.score).slice(0, 40)) console.log(JSON.stringify(b));
