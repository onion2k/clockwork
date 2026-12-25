// The rough engine of dial-engine.mjs, for plates where a dial may be a differential: two wheels of its own, one to a tier, that turn apart, and
// a hand that goes at the middle of their speeds, one that stands still counting as nothing. An axle is a hole, but for the upper wheel of a
// differential, which has one of its own, numbered after the holes.
import { GAP, H, W, runs } from './chain-engine.mjs';
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy); t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
/** `own` is a list to each dial of its wheels, { t, s }: one, or a lower and an upper. Part 0 is the spring's, parts 1 to O the dials' own. */
export function plate(holes, own, middle) {
  const n = holes.length, D = own.length, d2 = holes.map((a) => holes.map((b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
  const near = (a, b, r) => d2[a][b] < (r + GAP) ** 2, inside = (h, s) => Math.abs(holes[h][0] - middle[0]) + s <= W / 2 + 1e-9 && Math.abs(holes[h][1] - middle[1]) + s <= H / 2 + 1e-9;
  const mesh2 = (a, b) => a.t === b.t && d2[a.h][b.h] === (a.s + b.s) ** 2;
  const clashes = (a, b) => (a.h === b.h ? a.t === b.t : (a.t === b.t && !mesh2(a, b) && near(a.h, b.h, a.s + b.s)) || (near(a.h, b.h, a.s) && b.t >= a.t) || (near(a.h, b.h, b.s) && a.t >= b.t));
  let extra = n; const c = [{ h: 0, t: 0, s: 1, x: 0 }], sides = own.map((ws, i) => ws.map(({ t, s }) => { c.push({ h: i + 1, t, s, x: ws.length > 1 && t ? extra++ : i + 1 }); return c.length - 1; })), O = c.length - 1;
  const axles = (p) => { for (let k = 0; k <= D; k++) if (k !== p.h && near(p.h, k, p.s)) return false; return true; };
  for (let i = 1; i <= O; i++) { if (!inside(c[i].h, c[i].s) || !axles(c[i])) return null; for (let j = 0; j < i; j++) if (clashes(c[i], c[j]) || (j === 0 && mesh2(c[i], c[j]))) return null; }
  for (let h = D + 1; h < n; h++) { let any = false; for (let t = 0; t < 2; t++) for (let s = 1; s <= 4; s++) { const p = { h, t, s, x: h }; if (!inside(h, s) || !axles(p)) continue; let ok = true; for (let i = 0; i <= O && ok; i++) if (clashes(p, c[i])) ok = false; if (ok) { c.push(p); any = true; } } if (!any) return null; }
  const m = c.length, clash = c.map((a, i) => Uint8Array.from(c, (b, j) => (i !== j && clashes(a, b) ? 1 : 0))), meshes = c.map((a, i) => Uint8Array.from(c, (b, j) => (i !== j && mesh2(a, b) ? 1 : 0)));
  const chains = [];
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { const a = c[i], b = c[j]; if (a.t !== b.t || a.h === b.h || clash[i][j] || meshes[i][j]) continue;
    const r = runs(holes[a.h], a.s, holes[b.h], b.s), off = (h) => Math.min(...r.map((x) => seg(holes[h][0], holes[h][1], ...x))); let ok = true;
    for (let k = 0; k <= D && ok; k++) if (k !== a.h && k !== b.h && off(k) < GAP) ok = false;
    const bad = new Uint8Array(m); for (let k = 0; k < m; k++) { if (k === i || k === j) continue; const p = c[k]; if (clash[i][k] || clash[j][k] || meshes[i][k] || meshes[j][k]) bad[k] = 1; else if (p.h !== a.h && p.h !== b.h) { const o = off(p.h); if ((p.t === a.t && o < p.s + GAP) || (p.t >= a.t && o < GAP)) bad[k] = 1; } }
    for (let k = 0; k <= O && ok; k++) if (bad[k]) ok = false;
    if (ok) chains.push({ i, j, bad }); }
  const by = c.map(() => []); chains.forEach((x, k) => { by[x.i].push(k); by[x.j].push(k); });
  return { holes, D, O, sides, X: extra, middle, c, m, meshes, clash, chains, by };
}
/** Every train that turns every dial by one of its wheels at least, with no part idle, of up to `most` parts, with a chain where `links`. */
export function trains(p, stock, most, links, tell, limit = 60000) {
  const { c, m, clash, meshes, chains, by, D, O, X, sides } = p;
  const sn = new Int32Array(X), sd = new Int32Array(X), via = new Int32Array(X).fill(-1), from = new Int32Array(m).fill(-1);
  const on = [0], left = [0, ...stock], out = new Uint8Array(m), cout = new Uint8Array(chains.length), needed = new Uint8Array(m);
  let chain = -1, steps = 0, over = false, count = 0, locks = 0; sn[0] = sd[0] = 1; via[0] = 0;
  const minimal = () => { needed.fill(0); let k = 0; for (let d = 1; d <= O; d++) { if (!sd[c[d].x]) continue; let x = via[c[d].x]; while (x > 0 && !needed[x]) { needed[x] = 1; if (x > O) k++; const w = from[x]; if (w <= 0) break; if (via[c[w].x] !== w && !needed[w]) { needed[w] = 1; if (w > O) k++; } x = via[c[w].x]; } } return k === count; };
  const speed = (y, x, sign) => { let a = sign * sn[y.x] * y.s, b = sd[y.x] * x.s; const g = gcd(Math.abs(a), b); return [a / g, b / g]; };
  const spread = (i, turned) => { const q = [i]; for (const a of q) for (let d = 1; d <= O; d++) { if (d === a || !meshes[a][d]) continue; const e = c[d].x, [x, y] = speed(c[a], c[d], -1); if (sd[e]) { if (sn[e] !== x || sd[e] !== y) return false; } else { sn[e] = x; sd[e] = y; via[e] = d; from[d] = a; on.push(d); turned.push(d); q.push(d); for (const k of on) if (k !== a && k !== d && meshes[k][d]) { const [u, v] = speed(c[k], c[d], -1); if (u !== x || v !== y) return false; } } } return true; };
  const back = (turned) => { for (let k = turned.length; k--;) { on.pop(); const e = c[turned[k]].x; sd[e] = 0; via[e] = -1; } };
  const go = () => {
    if (++steps > limit) { over = true; return; }
    let all = true; for (let d = 0; d < D; d++) if (!sides[d].some((i) => sd[c[i].x])) { all = false; break; }
    if (all && minimal()) tell(on, chain, sn, sd);
    const undone = [], cun = [];
    if (links && chain < 0) for (const k of [...on]) for (const q of by[k]) { if (cout[q] || over) continue; const e = chains[q], i = e.i === k ? e.j : e.i; if (i < 1 || i > O || sd[c[i].x]) continue; if (on.some((z) => z !== k && e.bad[z])) continue;
      const [a, b] = speed(c[k], c[i], 1), z = c[i].x; on.push(i); sn[z] = a; sd[z] = b; via[z] = i; from[i] = k; chain = q; go(); chain = -1; on.pop(); sd[z] = 0; via[z] = -1; cout[q] = 1; cun.push(q); }
    if (count < most) {
      for (let i = O + 1; i < m && !over; i++) { const x = c[i]; if (out[i] || left[x.s] <= 0) continue; let bad = false; for (const k of on) if (clash[k][i] || k === i) { bad = true; break; } if (bad || (chain >= 0 && chains[chain].bad[i])) continue;
        let n = 0, d = 0, w = -1; if (sd[x.h]) { n = sn[x.h]; d = sd[x.h]; w = via[x.h]; } const had = d; let locked = false; from[i] = -1;
        for (const k of on) if (meshes[k][i]) { const [a, b] = speed(c[k], x, -1); if (!d) { n = a; d = b; w = k; } else if (a !== n || b !== d) { locked = true; break; } }
        if (locked) { locks++; continue; } if (!d) continue;
        on.push(i); count++; left[x.s]--; if (!had) { sn[x.h] = n; sd[x.h] = d; via[x.h] = i; } from[i] = w; const turned = []; if (spread(i, turned)) go(); else locks++; back(turned);
        on.pop(); count--; left[x.s]++; if (!had) { sd[x.h] = 0; via[x.h] = -1; } out[i] = 1; undone.push(i); }
      if (links && chain < 0) for (const k of [...on]) for (const q of by[k]) { if (cout[q] || over) continue; const e = chains[q], i = e.i === k ? e.j : e.i, x = c[i]; if (i <= O || left[x.s] <= 0 || sd[x.h] || out[i]) continue; if (on.some((z) => (z !== k && e.bad[z]) || clash[z][i])) continue;
        const [a, b] = speed(c[k], x, 1); on.push(i); count++; left[x.s]--; sn[x.h] = a; sd[x.h] = b; via[x.h] = i; from[i] = k; chain = q; go(); chain = -1; on.pop(); count--; left[x.s]++; sd[x.h] = 0; via[x.h] = -1; cout[q] = 1; cun.push(q); }
    }
    for (const i of undone) out[i] = 0; for (const q of cun) cout[q] = 0;
  };
  go(); return { whole: !over, locks };
}
/** What each dial's hand does, as text: '0' where its two wheels cancel. */
export function hands(p, sn, sd) {
  return p.sides.map((ws) => { let n = 0, d = 1; for (const i of ws) { const x = p.c[i].x; if (sd[x]) { n = n * sd[x] + sn[x] * d; d *= sd[x]; } } d *= ws.length; const g = gcd(Math.abs(n), d) || 1; return n ? `${n / g}/${d / g}` : '0'; });
}
