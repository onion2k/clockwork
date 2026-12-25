// A fast, rough engine for searching: wheels as in src/train.ts, and a chain joining two wheels on one tier.
export const GAP = 0.25, W = 8.2, H = 10.6;
export const rng = (seed) => { let s = (seed * 2654435761 + 1) >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy); t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
/** The two straight runs of a chain round circles of radius ra and rb. */
export function runs(a, ra, b, rb) {
  const D = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / D, uy = (b[1] - a[1]) / D, c = (ra - rb) / D, s = Math.sqrt(1 - c * c);
  return [1, -1].map((k) => { const nx = c * ux - k * s * uy, ny = c * uy + k * s * ux; return [a[0] + ra * nx, a[1] + ra * ny, b[0] + rb * nx, b[1] + rb * ny]; });
}
/** Everything about a plate that does not depend on what is on it. Hole 0 is the spring, holes 1..dials the dials. */
export function plate(holes, dials, middle) {
  const n = holes.length, d2 = holes.map((a) => holes.map((b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
  const near = (a, b, r) => d2[a][b] < (r + GAP) ** 2;
  const c = [{ h: 0, t: 0, s: 1 }]; // the spring's wheel is part 0
  for (let h = 1; h < n; h++) for (let t = 0; t < 2; t++) for (let s = 1; s <= 4; s++) {
    if (Math.abs(holes[h][0] - middle[0]) + s > W / 2 + 1e-9 || Math.abs(holes[h][1] - middle[1]) + s > H / 2 + 1e-9) continue;
    if (t === 0 && near(h, 0, s + 1) && d2[h][0] !== (s + 1) ** 2) continue;
    let ok = !near(h, 0, 1); for (let k = 0; k <= dials && ok; k++) if (k !== h && near(h, k, s)) ok = false;
    if (ok) c.push({ h, t, s });
  }
  const m = c.length, mesh = c.map(() => []), clash = c.map(() => new Uint8Array(m));
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { if (i === j) continue; const a = c[i], b = c[j];
    const me = a.t === b.t && d2[a.h][b.h] === (a.s + b.s) ** 2; if (me) mesh[i].push(j);
    if (a.h === b.h ? a.t === b.t : (a.t === b.t && !me && near(a.h, b.h, a.s + b.s)) || (near(a.h, b.h, a.s) && b.t >= a.t) || (near(a.h, b.h, b.s) && a.t >= b.t)) clash[i][j] = 1; }
  const meshes = mesh.map((l) => { const u = new Uint8Array(m); for (const j of l) u[j] = 1; return u; });
  // chains: every pair on a tier far enough apart, whose runs clear the axles that always stand; and what each clashes with
  const chains = [];
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { const a = c[i], b = c[j]; if (a.t !== b.t || a.h === b.h || clash[i][j] || meshes[i][j]) continue;
    const r = runs(holes[a.h], a.s, holes[b.h], b.s), off = (h) => Math.min(...r.map((x) => seg(holes[h][0], holes[h][1], ...x)));
    let ok = true; for (let k = 0; k <= dials && ok; k++) if (k !== a.h && k !== b.h && off(k) < GAP) ok = false;
    if (ok && a.t === 0 && a.h !== 0 && b.h !== 0 && off(0) < 1 + GAP) ok = false;
    if (!ok) continue;
    const bad = new Uint8Array(m); for (let k = 0; k < m; k++) { if (k === i || k === j) continue; const p = c[k];
      if (clash[i][k] || clash[j][k] || meshes[i][k] || meshes[j][k]) bad[k] = 1; else if (p.h !== a.h && p.h !== b.h) { const o = off(p.h); if ((p.t === a.t && o < p.s + GAP) || (p.t >= a.t && o < GAP)) bad[k] = 1; } }
    chains.push({ i, j, bad }); }
  const by = c.map(() => []); chains.forEach((x, k) => { by[x.i].push(k); by[x.j].push(k); });
  return { holes, dials, middle, c, m, mesh, meshes, clash, chains, by };
}
/** Every train that turns every dial with no part idle, up to `most` parts, using up to `links` chains: told to `tell(parts, chain, speeds)`. */
export function trains(p, stock, most, links, tell, limit = 400000) {
  const { c, m, mesh, clash, chains, by, dials } = p, nH = p.holes.length;
  const sn = new Int32Array(nH), sd = new Int32Array(nH), via = new Int32Array(nH).fill(-1); // via: the part an axle was first turned by
  const from = new Int32Array(m).fill(-1), on = [0], left = [0, ...stock], out = new Uint8Array(m), cout = new Uint8Array(chains.length);
  sn[0] = sd[0] = 1; via[0] = 0; let chain = -1, steps = 0, over = false;
  const needed = new Uint8Array(m);
  const minimal = () => { needed.fill(0); let k = 0; const need = (h) => { let x = via[h]; while (x > 0 && !needed[x]) { needed[x] = 1; k++; const w = from[x]; if (w > 0 && !needed[w]) { needed[w] = 1; k++; } if (w <= 0) return; if (via[c[w].h] === w) { needed[w] = 0; k--; x = w; } else x = via[c[w].h]; } }; for (let d = 1; d <= dials; d++) need(d); return k === on.length - 1; };
  const go = () => {
    if (++steps > limit) { over = true; return; }
    let all = true; for (let d = 1; d <= dials; d++) if (!sd[d]) { all = false; break; }
    if (all && minimal()) tell(on, chain, sn, sd);
    if (on.length - 1 >= most) return;
    const undone = [], cun = [];
    for (let i = 1; i < m && !over; i++) {
      const x = c[i]; if (out[i] || left[x.s] <= 0) continue;
      let bad = false; for (const k of on) if (clash[k][i] || k === i) { bad = true; break; } if (bad) continue;
      if (chain >= 0 && chains[chain].bad[i]) continue;
      let n = 0, d = 0, w = -1; if (sd[x.h]) { n = sn[x.h]; d = sd[x.h]; w = via[x.h]; }
      const had = d; let locked = false;
      for (const k of on) if (p.meshes[k][i]) { const y = c[k]; let a = -sn[y.h] * y.s, b = sd[y.h] * x.s; const g = gcd(Math.abs(a), b); a /= g; b /= g; if (!d) { n = a; d = b; w = k; } else if (a !== n || b !== d) { locked = true; break; } }
      if (locked || !d) continue;
      on.push(i); left[x.s]--; if (!had) { sn[x.h] = n; sd[x.h] = d; via[x.h] = i; } from[i] = w;
      go();
      on.pop(); left[x.s]++; if (!had) { sd[x.h] = 0; via[x.h] = -1; }
      out[i] = 1; undone.push(i);
    }
    if (links && chain < 0) for (const k of [...on]) for (const q of by[k]) {
      if (cout[q] || over) continue; const e = chains[q], i = e.i === k ? e.j : e.i, x = c[i]; if (i === 0 || left[x.s] <= 0 || sd[x.h] || out[i] === 2) continue;
      let bad = false; for (const z of on) if (z !== k && e.bad[z]) { bad = true; break; } if (bad) continue; for (const z of on) if (clash[z][i]) { bad = true; break; } if (bad) continue;
      const y = c[k]; let a = sn[y.h] * y.s, b = sd[y.h] * x.s; const g = gcd(Math.abs(a), b);
      on.push(i); left[x.s]--; sn[x.h] = a / g; sd[x.h] = b / g; via[x.h] = i; from[i] = k; chain = q; go();
      chain = -1; on.pop(); left[x.s]++; sd[x.h] = 0; via[x.h] = -1; cout[q] = 1; cun.push(q);
    }
    for (const i of undone) out[i] = 0; for (const q of cun) cout[q] = 0;
  };
  go(); return !over;
}
