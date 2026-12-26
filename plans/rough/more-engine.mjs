// The rough engine of mech-engine.mjs with wheels that are rusted on, in place of the stepper: for plans/more.md.
export const GAP = 0.25, W = 8.2, H = 10.6, PART = 5;
export const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seg = (px, py, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const side = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
const meet = (a, b) => side(...a, b[0], b[1]) * side(...a, b[2], b[3]) < 0 && side(...b, a[0], a[1]) * side(...b, a[2], a[3]) < 0;
const segseg = (a, b) => (meet(a, b) ? 0 : Math.min(seg(a[0], a[1], b), seg(a[2], a[3], b), seg(b[0], b[1], a), seg(b[2], b[3], a)));
/** Outer tangents, or with `cross` the inner two, which cross. */
export function runs([ax, ay], ra, [bx, by], rb, cross) {
  const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, k = (cross ? ra + rb : ra - rb) / L, q = Math.sqrt(1 - k * k), far = cross ? -rb : rb;
  return [1, -1].map((s) => { const nx = k * ux - s * q * uy, ny = k * uy + s * q * ux; return [ax + ra * nx, ay + ra * ny, bx + far * nx, by + far * ny]; });
}
/**
 * own: the dials' wheels {t,s}. rust: the rusted ones, in the holes after the dials'. kinds: which links there may be, of 0 (chain) and 1 (belt).
 * Null where the plate will not do.
 */
export function plate(holes, own, middle, kinds, rust) {
  const step = null, jumper = 0, K = rust.length;
  const n = holes.length, N = own.length, F = 1 + N + K, d2 = holes.map((a) => holes.map((b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
  const near = (a, b, r) => d2[a][b] < (r + GAP) ** 2, inside = (h, r) => Math.abs(holes[h][0] - middle[0]) + r <= W / 2 + 1e-9 && Math.abs(holes[h][1] - middle[1]) + r <= H / 2 + 1e-9;
  const cog = (a) => a.s < PART, touch = (a, b) => a.t === b.t && a.s < 9 && b.s < 9 && d2[a.h][b.h] === (a.r + b.r) ** 2;
  const clashes = (a, b) => (a.h === b.h ? a.t === b.t : (a.t === b.t && !touch(a, b) && near(a.h, b.h, a.r + b.r)) || (near(a.h, b.h, a.r) && b.t >= a.t) || (near(a.h, b.h, b.r) && a.t >= b.t));
  const part = (h, t, s) => ({ h, t, s, r: s === PART ? jumper.r : s }), c = [part(0, 0, 1), ...own.map(({ t, s }, i) => part(i + 1, t, s)), ...rust.map(({ t, s }, i) => part(i + 1 + N, t, s))], blocks = [];
  const axles = (p) => { for (let k = 0; k <= N; k++) if (k !== p.h && near(p.h, k, p.r)) return false; return true; };
  for (const [i, p] of [...c, ...blocks].entries()) { if (!inside(p.h, p.r) || (i && !axles(p))) return null; for (const [j, q] of [...c, ...blocks].entries()) { if (j >= i || (p.s === 9 && q.s === 9)) continue; if (clashes(p, q) || (j === 0 && touch(p, q))) return null; } }
  for (let h = 1 + N; h < n; h++) { let any = h < F; for (let t = h < F ? 1 : 0; t < 2; t++) for (let s = 1; s <= 4 && !(h < F && c[h].t); s++) { const p = part(h, t, s); if (!inside(h, p.r) || !axles(p)) continue; if (c.slice(0, F).some((q) => clashes(p, q)) || blocks.some((q) => clashes(p, q))) continue; c.push(p); any = true; } if (!any) return null; }
  const m = c.length, row = (f) => c.map((a, i) => Uint8Array.from(c, (b, j) => (i !== j && f(a, b) ? 1 : 0))), clash = row(clashes), touching = row(touch), links = [];
  for (const kind of kinds) for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    const a = c[i], b = c[j]; if (a.t !== b.t || a.h === b.h || !cog(a) || !cog(b) || clash[i][j] || touching[i][j]) continue;
    const r = runs(holes[a.h], a.s, holes[b.h], b.s, kind === 1), off = (h) => Math.min(seg(...holes[h], r[0]), seg(...holes[h], r[1])), bad = new Uint8Array(m);
    let ok = true; for (let k = 0; k <= N && ok; k++) if (k !== a.h && k !== b.h && off(k) < GAP) ok = false; for (const q of blocks) if (q.t === a.t && q.h !== a.h && q.h !== b.h && off(q.h) < q.r + GAP) ok = false;
    for (let k = 0; k < m; k++) { if (k === i || k === j) continue; const p = c[k]; if (clash[i][k] || clash[j][k] || touching[i][k] || touching[j][k]) bad[k] = 1; else if (p.h !== a.h && p.h !== b.h) { const o = off(p.h); if ((p.t === a.t && o < p.r + GAP) || (p.t >= a.t && o < GAP)) bad[k] = 1; } }
    for (let k = 0; k < F && ok; k++) if (bad[k]) ok = false;
    if (ok) links.push({ i, j, bad, kind, t: a.t, r });
  }
  const by = c.map(() => []); links.forEach((x, k) => { by[x.i].push(k); by[x.j].push(k); });
  const apart = (x, y) => x.t !== y.t || (![y.i, y.j].includes(x.i) && ![y.i, y.j].includes(x.j) && x.r.every((a) => y.r.every((b) => segseg(a, b) >= GAP)));
  return { holes, N, F, step, arcs: jumper ? jumper.arcs : 0, middle, c, m, clash, touching, links, by, apart };
}
const EPS = 1e-9, eq = (a, b) => Math.abs(a - b) < EPS;
/** Every train with no part idle that turns every dial: at most `most` cogs, one of each kind of link. tell(parts on, links on, speed by hole, ticks by hole). */
export function trains(p, stock, most, tell, limit = 60000) {
  const { c, m, clash, touching, links, by, N, F, step, arcs, apart } = p, nH = p.holes.length, sp = new Float64Array(nH), tk = new Float64Array(nH), up = new Uint8Array(nH), via = new Int32Array(nH).fill(-1), from = new Int32Array(m).fill(-1);
  const on = [0], used = [], left = [0, ...stock, 1], out = new Uint8Array(m), lout = new Uint8Array(links.length), need = new Uint8Array(m); let cogs = 0, steps = 0, over = false; up[0] = 1; sp[0] = 1; via[0] = 0;
  // what a part passes on to another it touches: [speed, ticks], or null where it cannot turn it
  const pass = (a, b) => { const x = c[a], y = c[b];
    return [(-sp[x.h] * x.r) / y.r, tk[x.h]]; };
  const minimal = () => { need.fill(0); let k = 0; for (let d = 1; d <= N; d++) { let x = via[d]; while (x > 0 && !need[x]) { need[x] = 1; if (x >= F) k++; const w = from[x]; if (w <= 0) break; if (via[c[w].h] !== w && !need[w]) { need[w] = 1; if (w >= F) k++; } x = via[c[w].h]; } } need[0] = 1; let free = 0; for (const i of on) if (i >= F) free++; return k === free && used.every((u) => need[links[u].i] && need[links[u].j] && (from[links[u].i] === links[u].j || from[links[u].j] === links[u].i)); };
  // a newly turned part turns the level's own wheels it touches, and they others; false where anything is turned twice, which is a lock or a part too many
  const spread = (i, turned) => {
    // the rusted wheel in the hole that i has newly turned goes round with it
    const h = c[i].h, q = [i]; if (i !== h && h > N && h < F && !on.includes(h)) { if (used.some((u) => links[u].bad[h])) return false; from[h] = i; on.push(h); turned.push(-1 - h); q.push(h); for (const k of on) if (k !== h && k !== i && touching[k][h]) return false; }
    for (const a of q) for (let d = 1; d < F; d++) { if (d === a || !touching[a][d]) continue; if (up[d]) { if (from[a] !== d && from[d] !== a) return false; continue; } const v = pass(a, d); if (!v || used.some((u) => links[u].bad[d])) return false; up[d] = 1; [sp[d], tk[d]] = v; via[d] = d; from[d] = a; on.push(d); turned.push(d); q.push(d); for (const k of on) if (k !== a && k !== d && touching[k][d]) return false; } return true; };
  const back = (turned) => { while (turned.length) { on.pop(); const d = turned.pop(); if (d >= 0) { up[d] = 0; via[d] = -1; } } };
  const put = (i, w, v, link) => { // part i goes on, turned by w (or on an axle that turns, w its first wheel), with v its motion where its axle is newly turned
    const x = c[i], own = i < F; on.push(i); if (!own) { left[x.s]--; if (x.s < PART) cogs++; } if (v) { up[x.h] = 1; [sp[x.h], tk[x.h]] = v; via[x.h] = i; } from[i] = w; if (link >= 0) used.push(link);
    const turned = []; if (spread(i, turned)) go(); back(turned);
    if (link >= 0) used.pop(); on.pop(); if (!own) { left[x.s]++; if (x.s < PART) cogs--; } if (v) { up[x.h] = 0; via[x.h] = -1; } };
  const go = () => {
    if (++steps > limit) { over = true; return; }
    let all = true; for (let d = 1; d <= N; d++) if (!up[d]) all = false; if (all && minimal()) tell(on, used, sp, tk);
    const undone = [], lun = [];
    if (links.length && used.length < 2) for (const k of [...on]) for (const q of by[k]) {
      const e = links[q], i = e.i === k ? e.j : e.i, x = c[i]; if (over || lout[q] || i === 0 || c[k].s === PART || x.s === PART || up[x.h] || out[i] || used.some((u) => links[u].kind === e.kind || !apart(links[u], e) || links[u].bad[i])) continue;
      if (i >= F && (left[x.s] <= 0 || cogs >= most)) continue; if (on.some((z) => (z !== k && e.bad[z]) || clash[z][i])) continue;
      put(i, k, [((e.kind ? -1 : 1) * sp[c[k].h] * c[k].s) / x.s, tk[c[k].h]], q); lout[q] = 1; lun.push(q); }
    for (let i = F; i < m && !over; i++) {
      const x = c[i]; if (out[i] || left[x.s] <= 0 || (x.s < PART && cogs >= most)) continue; let bad = false, w = -1, touches = 0; for (const k of on) { if (k === i || clash[k][i]) { bad = true; break; } if (touching[k][i]) { touches++; w = k; } } if (bad || used.some((u) => links[u].bad[i])) continue;
      if (up[x.h]) { if (touches) continue; put(i, via[x.h], null, -1); } else { if (touches !== 1) continue; const v = pass(w, i); if (!v) continue; put(i, w, v, -1); }
      out[i] = 1; undone.push(i); }
    for (const i of undone) out[i] = 0; for (const q of lun) lout[q] = 0;
  };
  go(); return { whole: !over };
}
/** A figure as a fraction in lowest terms. */
export const frac = (v) => { for (let d = 1; d <= 96; d++) { const n = Math.round(v * d); if (Math.abs(v * d - n) < 1e-7) return [n, d]; } return [NaN, 1]; };
export const said = (v) => { const [n, d] = frac(v); return d === 1 ? `${n}` : `${n}/${d}`; };

/** How large a box of 43 by 35 there is room for on the plate, as a share of that: clear of every wheel there could be, and every chain. */
export function room(p) {
  const { c, links, middle: [mx, my], holes } = p, round = [];
  for (const { h, t, r } of c) { const [x, y] = holes[h]; round.push([x, y, r + 0.15], [x, y + (t ? 0.5 : 0.26), r + 0.08]); }
  for (const [x, y] of holes) round.push([x, y, 0.45]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) round.push([mx + a * 3.7, my + b * 4.9, 0.35], [mx + a * 2.86, my + b * 4.9, 0.4], [mx + a * 3.7, my + b * 4.06, 0.4]);
  for (const { r, t } of links) for (const [ax, ay, bx, by] of r) for (let i = 0; i <= 12; i++) round.push([ax + ((bx - ax) * i) / 12, ay + ((by - ay) * i) / 12 + (t ? 0.45 : 0.21), 0.25]);
  const fits = (x, y, w, h) => round.every(([a, b, r]) => Math.hypot(Math.max(0, Math.abs(a - x) - w), Math.max(0, Math.abs(b - y) - h)) >= r);
  for (const k of [1.2, 1.1, 1, 0.9, 0.8, 0.7, 0.62]) { const w = 2.15 * k, h = 1.75 * k; for (let x = mx - 4.05 + w; x <= mx + 4.05 - w + 1e-9; x += 0.3) for (let y = my - 5.25 + h; y <= my + 5.25 - h + 1e-9; y += 0.3) if (!(Math.abs(x - mx) < w + 1 && y - h < my - 4.95) && fits(x, y, w, h)) return k; }
  return 0;
}
