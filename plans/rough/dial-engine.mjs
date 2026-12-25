// The rough engine of chain-engine.mjs, for plates whose dials come with their wheels: those are there from the start and never in the tray.
import { GAP, H, W, runs } from './chain-engine.mjs';
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy); t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
/** Part 0 is the spring's, parts 1 to dials the dials' own; null where those cannot stand together, or touch, or a hole can take nothing. */
export function plate(holes, own, middle) {
  const n = holes.length, D = own.length, d2 = holes.map((a) => holes.map((b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
  const near = (a, b, r) => d2[a][b] < (r + GAP) ** 2, inside = (h, s) => Math.abs(holes[h][0] - middle[0]) + s <= W / 2 + 1e-9 && Math.abs(holes[h][1] - middle[1]) + s <= H / 2 + 1e-9;
  const mesh2 = (a, b) => a.t === b.t && d2[a.h][b.h] === (a.s + b.s) ** 2;
  const clashes = (a, b) => (a.h === b.h ? a.t === b.t : (a.t === b.t && !mesh2(a, b) && near(a.h, b.h, a.s + b.s)) || (near(a.h, b.h, a.s) && b.t >= a.t) || (near(a.h, b.h, b.s) && a.t >= b.t));
  const c = [{ h: 0, t: 0, s: 1 }, ...own.map(({ t, s }, i) => ({ h: i + 1, t, s }))];
  const axles = (p) => { for (let k = 0; k <= D; k++) if (k !== p.h && near(p.h, k, p.s)) return false; return true; }; // the level's own axles stand through both tiers
  for (let i = 1; i <= D; i++) { if (!inside(i, c[i].s) || !axles(c[i])) return null; for (let j = 0; j < i; j++) if (clashes(c[i], c[j]) || (j === 0 && mesh2(c[i], c[j]))) return null; }
  for (let h = D + 1; h < n; h++) { let any = false; for (let t = 0; t < 2; t++) for (let s = 1; s <= 4; s++) { const p = { h, t, s }; if (!inside(h, s) || !axles(p)) continue; let ok = true; for (let i = 0; i <= D && ok; i++) if (clashes(p, c[i])) ok = false; if (ok) { c.push(p); any = true; } } if (!any) return null; }
  const m = c.length, clash = c.map((a, i) => Uint8Array.from(c, (b, j) => (i !== j && clashes(a, b) ? 1 : 0))), meshes = c.map((a, i) => Uint8Array.from(c, (b, j) => (i !== j && mesh2(a, b) ? 1 : 0)));
  const chains = [];
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { const a = c[i], b = c[j]; if (a.t !== b.t || a.h === b.h || clash[i][j] || meshes[i][j]) continue;
    const r = runs(holes[a.h], a.s, holes[b.h], b.s), off = (h) => Math.min(...r.map((x) => seg(holes[h][0], holes[h][1], ...x))); let ok = true;
    for (let k = 0; k <= D && ok; k++) if (k !== a.h && k !== b.h && off(k) < GAP) ok = false;
    const bad = new Uint8Array(m); for (let k = 0; k < m; k++) { if (k === i || k === j) continue; const p = c[k]; if (clash[i][k] || clash[j][k] || meshes[i][k] || meshes[j][k]) bad[k] = 1; else if (p.h !== a.h && p.h !== b.h) { const o = off(p.h); if ((p.t === a.t && o < p.s + GAP) || (p.t >= a.t && o < GAP)) bad[k] = 1; } }
    for (let k = 0; k <= D && ok; k++) if (bad[k]) ok = false;
    if (ok) chains.push({ i, j, bad }); }
  const by = c.map(() => []); chains.forEach((x, k) => { by[x.i].push(k); by[x.j].push(k); });
  return { holes, D, middle, c, m, meshes, clash, chains, by };
}
/** Every train that turns every dial with no part idle, of up to `most` parts, with a chain where `links`; and how many tries locked. */
export function trains(p, stock, most, links, tell, limit = 60000) {
  const { c, m, clash, meshes, chains, by, D } = p, nH = p.holes.length;
  const sn = new Int32Array(nH), sd = new Int32Array(nH), via = new Int32Array(nH).fill(-1), from = new Int32Array(m).fill(-1);
  const on = [0], left = [0, ...stock], out = new Uint8Array(m), cout = new Uint8Array(chains.length), needed = new Uint8Array(m);
  let chain = -1, steps = 0, over = false, count = 0, locks = 0; sn[0] = sd[0] = 1; via[0] = 0;
  const minimal = () => { needed.fill(0); let k = 0; for (let d = 1; d <= D; d++) { let x = via[d]; while (x > 0 && !needed[x]) { needed[x] = 1; if (x > D) k++; const w = from[x]; if (w <= 0) break; if (via[c[w].h] !== w && !needed[w]) { needed[w] = 1; k++; } x = via[c[w].h]; } } return k === count; };
  const speed = (y, x, sign) => { let a = sign * sn[y.h] * y.s, b = sd[y.h] * x.s; const g = gcd(Math.abs(a), b); return [a / g, b / g]; };
  // the dials that a newly turned part turns in their turn; false where two routes disagree
  const spread = (i, turned) => { const q = [i]; for (const a of q) for (let d = 1; d <= D; d++) { if (d === a || !meshes[a][d]) continue; const [x, y] = speed(c[a], c[d], -1); if (sd[d]) { if (sn[d] !== x || sd[d] !== y) return false; } else { sn[d] = x; sd[d] = y; via[d] = d; from[d] = a; on.push(d); turned.push(d); q.push(d); for (const k of on) if (k !== a && k !== d && meshes[k][d]) { const [u, v] = speed(c[k], c[d], -1); if (u !== x || v !== y) return false; } } } return true; };
  const back = (turned) => { for (let k = turned.length; k--;) { on.pop(); const d = turned[k]; sd[d] = 0; via[d] = -1; } };
  const go = () => {
    if (++steps > limit) { over = true; return; }
    let all = true; for (let d = 1; d <= D; d++) if (!sd[d]) { all = false; break; }
    if (all && minimal()) tell(on, chain, sn, sd);
    const undone = [], cun = [];
    if (links && chain < 0) for (const k of [...on]) for (const q of by[k]) { if (cout[q] || over) continue; const e = chains[q], i = e.i === k ? e.j : e.i; if (i < 1 || i > D || sd[c[i].h]) continue; if (on.some((z) => z !== k && e.bad[z])) continue;
      const [a, b] = speed(c[k], c[i], 1); on.push(i); sn[i] = a; sd[i] = b; via[i] = i; from[i] = k; chain = q; go(); chain = -1; on.pop(); sd[i] = 0; via[i] = -1; cout[q] = 1; cun.push(q); }
    if (count < most) {
      for (let i = D + 1; i < m && !over; i++) { const x = c[i]; if (out[i] || left[x.s] <= 0) continue; let bad = false; for (const k of on) if (clash[k][i] || k === i) { bad = true; break; } if (bad || (chain >= 0 && chains[chain].bad[i])) continue;
        let n = 0, d = 0, w = -1; if (sd[x.h]) { n = sn[x.h]; d = sd[x.h]; w = via[x.h]; } const had = d; let locked = false; from[i] = -1;
        for (const k of on) if (meshes[k][i]) { const [a, b] = speed(c[k], x, -1); if (!d) { n = a; d = b; w = k; } else if (a !== n || b !== d) { locked = true; break; } }
        if (locked) { locks++; continue; } if (!d) continue;
        on.push(i); count++; left[x.s]--; if (!had) { sn[x.h] = n; sd[x.h] = d; via[x.h] = i; } from[i] = w; const turned = []; if (spread(i, turned)) go(); else locks++; back(turned);
        on.pop(); count--; left[x.s]++; if (!had) { sd[x.h] = 0; via[x.h] = -1; } out[i] = 1; undone.push(i); }
      if (links && chain < 0) for (const k of [...on]) for (const q of by[k]) { if (cout[q] || over) continue; const e = chains[q], i = e.i === k ? e.j : e.i, x = c[i]; if (i <= D || left[x.s] <= 0 || sd[x.h] || out[i]) continue; if (on.some((z) => (z !== k && e.bad[z]) || clash[z][i])) continue;
        const [a, b] = speed(c[k], x, 1); on.push(i); count++; left[x.s]--; sn[x.h] = a; sd[x.h] = b; via[x.h] = i; from[i] = k; chain = q; go(); chain = -1; on.pop(); count--; left[x.s]++; sd[x.h] = 0; via[x.h] = -1; cout[q] = 1; cun.push(q); }
    }
    for (const i of undone) out[i] = 0; for (const q of cun) cout[q] = 0;
  };
  go(); return { whole: !over, locks };
}
