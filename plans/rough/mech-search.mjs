// node mech-search.mjs '<json>': the best plates found, as lines of JSON. what: 'chain' | 'belt' | 'both' | 'step' (a stepper of the level's own, D apart) | 'jump' (a cog of size D with a quarter of its teeth)
import { rng, plate, trains, said, PART } from './mech-engine.mjs';
const o = { what: 'belt', seed: 1, dials: 1, free: 3, most: 4, least: 1, spare: 2, D: 2, secs: 40, wrong: 3, rate: [1, 4], jump: [1 / 8, 1 / 2], ...JSON.parse(process.argv[2]) };
const kinds = { chain: [0], belt: [1], both: [0, 1], step: o.link ? [o.link - 1] : [], jump: o.link ? [o.link - 1] : [] }[o.what], fixed = o.what === 'step', ticks = fixed || o.what === 'jump', N = o.dials, S = fixed ? 2 : 0, n = 1 + N + S + o.free;
const rnd = rng(o.seed), pick = (k) => Math.floor(rnd() * k), end = Date.now() + o.secs * 1000;
const EXTRA = []; for (let a = 0; a <= o.spare; a++) for (let b = 0; b <= o.spare; b++) for (let c = 0; c <= o.spare; c++) for (let d = 0; d <= 1; d++) if (a + b + c + d <= o.spare) EXTRA.push([a, b, c, d]);
const spread = (h) => h.every((q, i) => h.every((p, j) => i === j || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 >= 4)), ks = (h, k) => h.map((p) => p[k]);
const span = (h, k) => Math.max(...ks(h, k)) - Math.min(...ks(h, k)), mid = (h, k) => (Math.max(...ks(h, k)) + Math.min(...ks(h, k))) / 2;
const own = () => ({ t: pick(2), s: 1 + pick(3) });
const stepper = () => [{ t: pick(2), s: 1 + pick(o.into ?? 2) }, { t: pick(2), s: 1 + pick(o.outof ?? 1) }], pair = (h) => !fixed || (h[N + 1][0] - h[N + 2][0]) ** 2 + (h[N + 1][1] - h[N + 2][1]) ** 2 === o.D * o.D;
const random = () => { for (;;) { const h = []; let t = 0; while (h.length < n && t++ < 200) { const from = h[N + 1], turn = pick(4), p = fixed && h.length === N + 2 ? [from[0] + [o.D, 0, -o.D, 0][turn], from[1] + [0, o.D, 0, -o.D][turn]] : [pick(7), pick(9)]; if (p[0] >= 0 && p[1] >= 0 && p[0] < 7 && p[1] < 9 && spread([...h, p])) h.push(p); } if (h.length === n) return { h, own: Array.from({ length: N }, own), step: fixed ? stepper() : null }; } };
// A plate with a train that works on it from the start: the cogs are walked out from the spring, through the stepper where there is one, to the dials.
const WAYS = (d) => [[d, 0], [-d, 0], [0, d], [0, -d], ...(d === 5 ? [[3, 4], [4, 3], [-3, 4], [-4, 3], [3, -4], [4, -3], [-3, -4], [-4, -3]] : [])];
const walked = () => { for (;;) {
  const at = [[0, 0]], full = new Set(), mids = []; let here = 0, t = 0, s = 1, ok = true;
  const hop = (size) => { const v = WAYS(s + size), [x, y] = v[pick(v.length)], p = [at[here][0] + x, at[here][1] + y]; if (!spread([...at, p])) return (ok = false); at.push(p); here = at.length - 1; s = size; return true; };
  const walk = (k) => { for (let i = 0; i < k && ok; i++) { if (!hop(1 + pick(3))) return; mids.push(here); if (rnd() < 0.4) { t = 1 - t; s = 1 + pick(3); } } };
  let step = null, into = -1, outof = -1; const cogs = 1 + pick(3);
  if (fixed) { walk(1 + pick(2)); if (!ok) continue; const a = 1 + pick(o.into ?? 2); if (!hop(a)) continue; into = here; const ta = t; const v = WAYS(o.D), [x, y] = v[pick(4)], p = [at[here][0] + x, at[here][1] + y]; if (!spread([...at, p])) continue; at.push(p); outof = here = at.length - 1; t = pick(2); s = 1 + pick(o.outof ?? 1); step = [{ t: ta, s: a }, { t, s }]; walk(pick(3)); }
  else walk(cogs);
  const dials = [], own = []; for (let d = 0; d < N && ok; d++) { if (d) { if (!mids.length) { ok = false; break; } if (rnd() < 0.5) walk(1); } if (!ok || !hop(1 + pick(3))) break; dials.push(here); own.push({ t, s }); }
  if (!ok || dials.length < N || mids.length > o.free) continue; const h = [at[0], ...dials.map((i) => at[i]), ...(fixed ? [at[into], at[outof]] : []), ...mids.map((i) => at[i])];
  if (span(h, 0) > 6 || span(h, 1) > 8) continue; const lx = Math.min(...ks(h, 0)), ly = Math.min(...ks(h, 1)); for (const p of h) { p[0] -= lx; p[1] -= ly; }
  for (let k = 0; h.length < n && k < 60; k++) { const p = [pick(7), pick(9)]; if (spread([...h, p]) && span([...h, p], 0) <= 6 && span([...h, p], 1) <= 8) h.push(p); } if (h.length === n) return { h, own, step }; } };
const start = ticks ? walked : random;
const nudge = (g) => { for (let t = 0; t < 60; t++) { const h = g.h.map((p) => [...p]), w = g.own.map((x) => ({ ...x })); let step = g.step; if (fixed && rnd() < 0.2) { const by = [pick(3) - 1, pick(3) - 1]; for (const i of [N + 1, N + 2]) h[i] = [h[i][0] + by[0], h[i][1] + by[1]]; if (rnd() < 0.5) step = stepper(); } else if (rnd() < 0.25) w[pick(N)] = own(); else { const i = pick(n); if (rnd() < 0.6) { h[i][0] += pick(3) - 1; h[i][1] += pick(3) - 1; } else h[i] = [pick(7), pick(9)]; } if (spread(h) && pair(h) && span(h, 0) <= 6 && span(h, 1) <= 8) return { h, own: w, step }; } return start(); };
let plates = 0;
/** Whether a dial's want can be read: not too fast nor slow, and where it ticks, ticks often enough to be waited for and by a jump that is seen. */
const fair = (v, t) => { if (Math.abs(v) > 4 || Math.abs(v) < 1 / 6 && !t) return false; if (!t) return true; const j = Math.abs(v) / t; return t >= o.rate[0] - 1e-9 && t <= o.rate[1] + 1e-9 && j >= o.jump[0] - 1e-9 && j <= o.jump[1] + 1e-9; };
function judge(g) {
  plates++; const middle = [mid(g.h, 0), mid(g.h, 1)], p = plate(g.h, g.own, middle, kinds, g.step, o.what === 'jump' ? { r: o.D, arcs: o.arcs ?? 1 } : 0); if (!p) return null;
  const by = new Map(), all = [];
  const { whole } = trains(p, [3, 3, 2, 2], o.most, (on, used, sp, tk) => {
    let k = '', ok = true, tick = false; for (let d = 1; d <= N; d++) { if (!fair(sp[d], tk[d])) ok = false; if (tk[d]) tick = true; k += `${said(sp[d])}${tk[d] ? `@${said(tk[d])}` : ''} `; }
    const count = [0, 0, 0, 0], parts = on.filter((i) => i >= p.F); for (const i of parts) if (p.c[i].s < PART) count[p.c[i].s - 1]++;
    const uses = ticks ? tick && (!kinds.length || used.length > 0) : used.length === kinds.length; const s = { parts, used: [...used], count, uses, cogs: count.reduce((a, b) => a + b), k, tick }; all.push(s); if (!by.has(k)) by.set(k, { ok, sols: [] }); by.get(k).sols.push(s); }, o.limit ?? 40000);
  if (!whole || !all.length) return null;
  let best = null;
  for (const [k, { ok, sols }] of by) { if (!ok || !sols.every((s) => s.uses)) continue; // nothing else will do it
    const kindsOf = new Map(sols.map((s) => [s.count.join(), s.count])), short0 = Math.min(...sols.map((s) => s.cogs));
    for (const need of kindsOf.values()) for (const e of EXTRA) { const tray = need.map((x, i) => x + e[i]), has = (s) => s.count.every((x, i) => x <= tray[i]);
      const right = sols.filter(has); if (right.length !== 1) continue; const s = right[0]; if (s.cogs < o.least) continue;
      const wrong = new Set(), pace = (q) => q.trim().split(' ').map((x) => x.split('@')[0]).join(); let near = 0, wrongs = 0; for (const [q, w] of by) if (q !== k) { const have = w.sols.filter(has).length; if (!have) continue; wrong.add(q); wrongs += have; if (pace(q) === pace(k)) near++; }
      if (wrong.size < o.wrong) continue;
      const w = s.parts.map((i) => p.c[i]), holes = new Set(w.map((x) => x.h)), stacks = w.length - holes.size, idle = o.free - holes.size, extra = e.reduce((a, b) => a + b), obvious = Math.max(0, s.cogs - short0);
      const mirror = k.trim().split(' ').map((f) => (f[0] === '-' ? f.slice(1) : `-${f}`)).join(' ') + ' ';
      const score = Math.min(wrong.size, 12) + Math.min(wrongs, 24) / 6 + s.cogs * 1.5 + stacks * 1.5 + Math.min(idle, 2) * 1.5 + obvious * 3 - extra * 0.8 + (wrong.has(mirror) ? 1.5 : 0) + Math.min(near, 2) * 2 - g.own.filter((x) => x.s === 1 && x.t === 0).length * 2;
      if (!best || score > best.score) best = { score: +score.toFixed(1), holes: g.h, own: g.own, step: g.step, middle, want: k.trim(), tray, wrong: wrong.size, wrongs, near, cogs: s.cogs, stacks, idle, obvious, mirror: wrong.has(mirror), sol: w.map((x) => `${x.h}t${x.t}${x.s === PART ? 'part' : `s${x.s}`}`).join(' '), links: s.used.map((u) => { const l = p.links[u]; return `${l.kind ? 'belt' : 'chain'} ${p.c[l.i].h}~${p.c[l.j].h}t${l.t}`; }) }; } }
  return best;
}
const top = new Map(), sign = (b) => { const far = []; b.holes.forEach((p, i) => b.holes.forEach((q, j) => i < j && far.push((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2))); return `${b.want.split(' ').sort()}|${b.sol.split(' ').map((x) => x.replace(/^\d+/, '')).sort()}|${far.sort((x, y) => x - y)}`; };
while (Date.now() < end) { let at = null, g; for (let i = 0; i < 400 && !at && Date.now() < end; i++) at = judge((g = start())); if (!at) continue; let stuck = 0; while (stuck < 90 && Date.now() < end) { const b = judge(nudge({ h: at.holes, own: at.own, step: at.step })); if (b && b.score >= at.score) { stuck = b.score > at.score ? 0 : stuck + 1; at = b; } else stuck++; } const id = sign(at); if (!top.has(id) || top.get(id).score < at.score) top.set(id, at); }
const kept = [...top.values()].sort((a, b) => b.score - a.score), good = kept.filter((b) => b.cogs >= 3 && b.wrong >= 4);
console.error(`${process.argv[2]}: ${plates} plates, ${kept.length} kept, ${good.length} with three cogs or more and four wrong ways`);
for (const b of kept.slice(0, o.top ?? 30)) console.log(JSON.stringify(b));
