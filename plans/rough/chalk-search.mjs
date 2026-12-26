// node chalk-search.mjs '<json>': plates with one large bare round, or a strip right across, for a drawing machine; as lines of JSON.
// dials: 1 or 2; link: null | 'chain' | 'belt'; strip: how tall a strip, in place of a round; room: the least the round is, in wheel sizes; goals: the speeds liked
import { rng, plate, trains, said } from './more-engine.mjs';
const o = { dials: 1, link: null, seed: 1, free: 3, most: 3, least: 1, cogs: 9, spare: 1, secs: 45, wrong: 3, room: 2.9, strip: 0, tall: 5, sizes: 3, goals: null, top: 10, ...JSON.parse(process.argv[2]) };
const kinds = { chain: [0], belt: [1] }[o.link] ?? [], D = o.dials, n = 1 + D + o.free, F = 1 + D;
const rnd = rng(o.seed), pick = (k) => Math.floor(rnd() * k), end = Date.now() + o.secs * 1000;
const EXTRA = []; for (let a = 0; a <= o.spare; a++) for (let b = 0; b <= o.spare; b++) for (let c = 0; c <= o.spare; c++) if (a + b + c <= o.spare) EXTRA.push([a, b, c, 0]);
const spread = (h) => h.every((q, i) => h.every((p, j) => i === j || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= 4)), ks = (h, k) => h.map((p) => p[k]);
const span = (h, k) => Math.max(...ks(h, k)) - Math.min(...ks(h, k)), mid = (h, k) => (Math.max(...ks(h, k)) + Math.min(...ks(h, k))) / 2;
const wheel = () => ({ t: pick(2), s: 1 + pick(Math.min(2, o.sizes)) }), slide = () => [(pick(7) - 3) / 2, (pick(2) ? 1 : -1) * (2 + pick(5) / 2)], spot = () => [pick(7), pick(o.tall)];
const random = () => { for (;;) { const h = []; let t = 0; while (h.length < n && t++ < 200) { const p = spot(); if (spread([...h, p])) h.push(p); } if (h.length === n) return { h, own: Array.from({ length: D }, wheel), by: slide() }; } };
const nudge = (g) => { for (let t = 0; t < 60; t++) { const h = g.h.map((p) => [...p]), own = g.own.map((x) => ({ ...x })); let by = g.by; const q = rnd(); if (q < 0.15) own[pick(D)] = wheel(); else if (q < 0.4) by = [by[0] + (pick(3) - 1) / 2, by[1] + (pick(3) - 1) / 2]; else { const i = pick(n); if (rnd() < 0.6) { h[i][0] += pick(3) - 1; h[i][1] += pick(3) - 1; } else h[i] = spot(); } if (spread(h) && span(h, 0) <= 7 && span(h, 1) <= 9) return { h, own, by }; } return random(); };
/** The largest round, or how much of the strip, there is: clear of every wheel there could be, of what it hides, and of every chain. */
function open(p) {
  const { c, links, middle: [mx, my], holes } = p, round = [];
  for (const { h, t, r } of c) { const [x, y] = holes[h]; round.push([x, y, r + 0.15], [x, y + (t ? 0.5 : 0.26), r + 0.08]); }
  for (const [x, y] of holes) round.push([x, y, 0.45]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) round.push([mx + a * 3.7, my + b * 4.9, 0.35], [mx + a * 2.86, my + b * 4.9, 0.4], [mx + a * 3.7, my + b * 4.06, 0.4]);
  for (const { r, t } of links) for (const [ax, ay, bx, by] of r) for (let i = 0; i <= 12; i++) round.push([ax + ((bx - ax) * i) / 12, ay + ((by - ay) * i) / 12 + (t ? 0.45 : 0.21), 0.25]);
  // a box of this shape, `room` wide at the least
  if (o.box) { const [W, H] = o.box.map((v) => v / 2); let best = [0, 0, 0]; const try1 = (x, y) => { let k = Math.min((4.05 - Math.abs(x - mx)) / W, (5.25 - Math.abs(y - my)) / H, 1.1); for (const [a, b, q] of round) { if (k <= best[2]) return; const u = (Math.abs(a - x) - q) / W, v = (Math.abs(b - y) - q) / H; k = Math.min(k, Math.max(u, v)); } if (k > best[2]) best = [x, y, k]; };
    for (let x = mx - 2; x <= mx + 2.01; x += 0.25) for (let y = my - 3.4; y <= my + 3.41; y += 0.25) try1(x, y); for (const s of [0.12, 0.05]) { const [x, y] = best; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) try1(x + i * s, y + j * s); } return [best[0], best[1], best[2] * W * 2]; }
  if (o.strip) { let best = [0, 0, 0]; for (let y = my - 5; y <= my + 5.25 - o.strip; y += 0.1) { const tall = round.reduce((m, [, b, r]) => (b + r <= y ? m : Math.min(m, b - r - y)), my + 4.6 - y); if (tall > best[2]) best = [mx, y + tall / 2, tall]; } return best; }
  let best = [0, 0, 0];
  const at = (x, y) => { let r = Math.min(4.05 - Math.abs(x - mx), 5.25 - Math.abs(y - my), Math.hypot(Math.max(0, Math.abs(x - mx) - 1), Math.max(0, y - (my - 4.75))) - 0.15); for (const [a, b, q] of round) { if (r <= best[2]) return; r = Math.min(r, Math.hypot(a - x, b - y) - q); } if (r > best[2]) best = [x, y, r]; };
  for (let x = mx - 1.8; x <= mx + 1.81; x += 0.3) for (let y = my - 3; y <= my + 3.01; y += 0.3) at(x, y);
  for (const s of [0.15, 0.07, 0.03]) { const [x, y] = best; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) at(x + i * s, y + j * s); }
  return best;
}
const GOALS = o.goals ?? ['1', '-1', '1/2', '-1/2', '2', '-2', '1/4', '-1/4', '4', '-4'], likes = () => ({ want: GOALS[pick(GOALS.length)], ...Object.fromEntries(['wrong', 'cogs', 'stacks', 'obvious', 'idle'].map((k) => [k, 0.4 + rnd() * 1.2])) }); let L = likes();
let plates = 0; const fair = (v) => Math.abs(v) <= 4 && Math.abs(v) >= 1 / 6 - 1e-9;
function judge(g) {
  plates++; const middle = [mid(g.h, 0) + g.by[0], mid(g.h, 1) + g.by[1]], p = plate(g.h, g.own, middle, kinds, []); if (!p) return null;
  const free = open(p), least = o.strip || o.room; if (free[2] < 0.7 * least) return null;
  const by = new Map(), short = -Math.max(0, least - free[2]) * 9;
  const { whole } = trains(p, [3, 3, o.sizes > 2 ? 2 : 0, 0], o.most, (on, used, sp) => {
    const k = Array.from({ length: D }, (_, i) => said(sp[i + 1])).join(' '), count = [0, 0, 0, 0], parts = on.filter((i) => i >= F); for (const i of parts) count[p.c[i].s - 1]++;
    if (!by.has(k)) by.set(k, { ok: Array.from({ length: D }, (_, i) => sp[i + 1]).every(fair), sols: [] }); by.get(k).sols.push({ parts, used: [...used], count, cogs: parts.length }); }, o.limit ?? 30000);
  if (!whole || !by.size) return null;
  let best = null;
  for (const [k, { ok, sols }] of by) { if (!ok || (o.only && !o.only.includes(k))) continue; if (kinds.length && !sols.every((s) => s.used.length)) continue;
    const kindsOf = new Map(sols.map((s) => [s.count.join(), s.count])), short0 = Math.min(...sols.map((s) => s.cogs));
    for (const need of kindsOf.values()) for (const e of EXTRA) { const tray = need.map((x, i) => x + e[i]), has = (s) => s.count.every((x, i) => x <= tray[i]);
      const right = sols.filter(has); if (right.length !== 1) continue; const s = right[0]; if (s.cogs < o.least || s.cogs > o.cogs) continue;
      const wrong = new Set(); let wrongs = 0; for (const [q, w] of by) if (q !== k) { const have = w.sols.filter(has).length; if (!have) continue; wrong.add(q); wrongs += have; }
      const w = s.parts.map((i) => p.c[i]), holes = new Set(w.map((x) => x.h)), stacks = w.length - holes.size, idle = o.free - [...holes].filter((h) => h >= F).length, extra = e.reduce((a, b) => a + b), obvious = Math.max(0, s.cogs - short0);
      const mirror = D === 1 && wrong.has(k[0] === '-' ? k.slice(1) : `-${k}`);
      const hard = Math.min(wrong.size, 8) + Math.min(wrongs, 24) / 6 + s.cogs * 1.5 + stacks * 1.5 + Math.min(idle, 2) * 1.2 + Math.min(obvious, 2) * 3 - extra * 0.8 + (mirror ? 2 : 0);
      const score = (Math.min(wrong.size, 8) + Math.min(wrong.size, 3) * 4 + Math.min(wrongs, 24) / 6) * L.wrong + s.cogs * 1.5 * L.cogs + stacks * 1.5 * L.stacks + Math.min(idle, 2) * 1.2 * L.idle + Math.min(obvious, 2) * 3 * L.obvious - extra * 0.8 + (mirror ? 2 : 0) + (k === L.want ? 5 : 0) + short;
      if (!best || score > best.score) best = { score, holes: g.h, own: g.own, by: g.by, middle, link: o.link, want: k, tray, wrong: wrong.size, wrongs, speeds: [...wrong].slice(0, 9).join(' '), cogs: s.cogs, stacks, idle, obvious, mirror, extra, hard: +hard.toFixed(1), free: free.map((v) => +v.toFixed(2)), sol: w.map((x) => `${x.h}t${x.t}s${x.s}`).join(' '), links: s.used.map((u) => { const l = p.links[u]; return `${l.kind ? 'belt' : 'chain'} ${p.c[l.i].h}~${p.c[l.j].h}t${l.t}`; }) }; } }
  return best;
}
const top = new Map(), sign = (b) => { const far = []; b.holes.forEach((p, i) => b.holes.forEach((q, j) => i < j && far.push((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2))); return `${b.want}|${b.sol.split(' ').map((x) => x.replace(/^\d+/, '')).sort()}|${far.sort((x, y) => x - y)}`; };
while (Date.now() < end) { let at = null; L = likes(); for (let i = 0; i < 600 && !at && Date.now() < end; i++) at = judge(random()); if (!at) continue; let stuck = 0; while (stuck < 110 && Date.now() < end) { const b = judge(nudge({ h: at.holes, own: at.own, by: at.by })); if (b && b.score >= at.score) { stuck = b.score > at.score ? 0 : stuck + 1; at = b; } else stuck++; } if (at.free[2] < (o.strip || o.room) || at.wrong < o.wrong) continue; const id = sign(at); if (!top.has(id) || top.get(id).hard < at.hard) top.set(id, at); }
const kept = [...top.values()].sort((a, b) => b.hard - a.hard);
console.error(`${process.argv[2]}: ${plates} plates, ${kept.length} kept`);
for (const b of kept.slice(0, o.top)) console.log(JSON.stringify(b));
