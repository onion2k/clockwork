// node more-search.mjs '<json>': the best plates found, as lines of JSON, each with room on it for a machine. link: null | 'chain' | 'belt'; rust: how many wheels are rusted on
import { rng, plate, trains, said, room } from './more-engine.mjs';
const o = { link: null, rust: 0, seed: 1, free: 3, most: 4, least: 1, cogs: 9, spare: 1, secs: 40, wrong: 3, room: 0.8, top: 12, ...JSON.parse(process.argv[2]) };
const kinds = { chain: [0], belt: [1] }[o.link] ?? [], K = o.rust, n = 2 + K + o.free, F = 2 + K;
const rnd = rng(o.seed), pick = (k) => Math.floor(rnd() * k), end = Date.now() + o.secs * 1000;
const EXTRA = []; for (let a = 0; a <= o.spare; a++) for (let b = 0; b <= o.spare; b++) for (let c = 0; c <= o.spare; c++) for (let d = 0; d <= 1; d++) if (a + b + c + d <= o.spare) EXTRA.push([a, b, c, d]);
const spread = (h) => h.every((q, i) => h.every((p, j) => i === j || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= 4)), ks = (h, k) => h.map((p) => p[k]);
const span = (h, k) => Math.max(...ks(h, k)) - Math.min(...ks(h, k)), mid = (h, k) => (Math.max(...ks(h, k)) + Math.min(...ks(h, k))) / 2;
const wheel = () => ({ t: pick(2), s: 1 + pick(3) }), slide = () => [(pick(13) - 6) / 2, (pick(17) - 8) / 2];
const random = () => { for (;;) { const h = []; let t = 0; while (h.length < n && t++ < 200) { const p = [pick(7), pick(9)]; if (spread([...h, p])) h.push(p); } if (h.length === n) return { h, own: [wheel()], rust: Array.from({ length: K }, wheel), by: slide() }; } };
const nudge = (g) => { for (let t = 0; t < 60; t++) { const h = g.h.map((p) => [...p]), own = g.own.map((x) => ({ ...x })), rust = g.rust.map((x) => ({ ...x })); let by = g.by; const q = rnd(); if (q < 0.12) own[0] = wheel(); else if (K && q < 0.3) rust[pick(K)] = wheel(); else if (q < 0.45) by = [by[0] + (pick(3) - 1) / 2, by[1] + (pick(3) - 1) / 2]; else { const i = pick(n); if (rnd() < 0.6) { h[i][0] += pick(3) - 1; h[i][1] += pick(3) - 1; } else h[i] = [pick(7), pick(9)]; } if (spread(h) && span(h, 0) <= 6 && span(h, 1) <= 8) return { h, own, rust, by }; } return random(); };
// each climb is after a speed of its own and likes one thing more than another, so that they do not all come to one plate
const GOALS = ['1', '-1', '1/2', '-1/2', '2', '-2', '1/3', '-1/3', '1/4', '-1/4', '3/2', '-3/2', '2/3', '-2/3', '3/4', '-3/4'], likes = () => ({ want: GOALS[pick(GOALS.length)], ...Object.fromEntries(['wrong', 'cogs', 'stacks', 'obvious', 'rusty', 'idle'].map((k) => [k, 0.4 + rnd() * 1.2])) }); let L = likes();
let plates = 0; const fair = (v) => Math.abs(v) <= 3 && Math.abs(v) >= 1 / 6 - 1e-9;
function judge(g) {
  plates++; const middle = [mid(g.h, 0) + g.by[0], mid(g.h, 1) + g.by[1]], p = plate(g.h, g.own, middle, kinds, g.rust); if (!p) return null;
  const by = new Map();
  const { whole } = trains(p, [3, 3, 2, 2], o.most, (on, used, sp) => {
    const k = said(sp[1]), count = [0, 0, 0, 0], parts = on.filter((i) => i >= F); for (const i of parts) count[p.c[i].s - 1]++;
    if (!by.has(k)) by.set(k, { ok: fair(sp[1]), sols: [] }); by.get(k).sols.push({ parts, used: [...used], count, cogs: parts.length, rusty: on.filter((i) => i > 1 && i < F).length }); }, o.limit ?? 30000);
  if (!whole || !by.size) return null;
  let best = null;
  for (const [k, { ok, sols }] of by) { if (!ok) continue; if (kinds.length && !sols.every((s) => s.used.length)) continue; // nothing else will do it
    const kindsOf = new Map(sols.map((s) => [s.count.join(), s.count])), short0 = Math.min(...sols.map((s) => s.cogs));
    for (const need of kindsOf.values()) for (const e of EXTRA) { const tray = need.map((x, i) => x + e[i]), has = (s) => s.count.every((x, i) => x <= tray[i]);
      const right = sols.filter(has); if (right.length !== 1) continue; const s = right[0]; if (s.cogs < o.least || s.cogs > o.cogs) continue;
      const wrong = new Set(); let wrongs = 0; for (const [q, w] of by) if (q !== k) { const have = w.sols.filter(has).length; if (!have) continue; wrong.add(q); wrongs += have; }
      
      const w = s.parts.map((i) => p.c[i]), holes = new Set(w.map((x) => x.h)), stacks = w.length - holes.size + w.filter((x) => x.h < F).length, idle = o.free - [...holes].filter((h) => h >= F).length, extra = e.reduce((a, b) => a + b), obvious = Math.max(0, s.cogs - short0);
      const mirror = wrong.has(k[0] === '-' ? k.slice(1) : `-${k}`);
      const score = (Math.min(wrong.size, 8) + Math.min(wrong.size, 3) * 2 + Math.min(wrongs, 24) / 6) * L.wrong + s.cogs * 1.5 * L.cogs + stacks * 1.5 * L.stacks + Math.min(idle, 2) * 1.2 * L.idle + Math.min(obvious, 2) * 3 * L.obvious - extra * 0.8 + (mirror ? 2 : 0) + s.rusty * 2.5 * L.rusty + s.used.length + (k === L.want ? 5 : 0);
      if (!best || score > best.score) best = { score, holes: g.h, own: g.own, rust: g.rust, by: g.by, middle, link: o.link, want: k, tray, wrong: wrong.size, wrongs, cogs: s.cogs, stacks, idle, obvious, mirror, rusty: s.rusty, extra, hard: 0, sol: w.map((x) => `${x.h}t${x.t}s${x.s}`).join(' '), links: s.used.map((u) => { const l = p.links[u]; return `${l.kind ? 'belt' : 'chain'} ${p.c[l.i].h}~${p.c[l.j].h}t${l.t}`; }) }; } }
  if (!best) return null; best.room = room(p); best.score = +(best.score + 4 * Math.min(best.room, 1.1) - Math.max(0, o.room - best.room) * 20).toFixed(1); return best;
}
const top = new Map(), sign = (b) => { const far = []; b.holes.forEach((p, i) => b.holes.forEach((q, j) => i < j && far.push((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2))); return `${b.want}|${b.sol.split(' ').map((x) => x.replace(/^\d+/, '')).sort()}|${far.sort((x, y) => x - y)}`; };
while (Date.now() < end) { let at = null; L = likes(); for (let i = 0; i < 400 && !at && Date.now() < end; i++) at = judge(random()); if (!at) continue; let stuck = 0; while (stuck < 90 && Date.now() < end) { const b = judge(nudge({ h: at.holes, own: at.own, rust: at.rust, by: at.by })); if (b && b.score >= at.score) { stuck = b.score > at.score ? 0 : stuck + 1; at = b; } else stuck++; } if (at.room < o.room || at.wrong < o.wrong) continue; at.hard = +(Math.min(at.wrong, 8) + Math.min(at.wrongs, 24) / 6 + at.cogs * 1.5 + at.stacks * 1.5 + Math.min(at.idle, 2) * 1.2 + Math.min(at.obvious, 2) * 3 - at.extra * 0.8 + (at.mirror ? 2 : 0) + at.rusty * 2.5).toFixed(1); const id = sign(at); if (!top.has(id) || top.get(id).hard < at.hard) top.set(id, at); }
const kept = [...top.values()].sort((a, b) => b.hard - a.hard);
console.error(`${process.argv[2]}: ${plates} plates, ${kept.length} kept`);
for (const b of kept.slice(0, o.top)) console.log(JSON.stringify(b));
