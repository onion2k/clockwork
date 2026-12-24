// A rough solver, to find out whether the rules make puzzles. Lengths are in wheel sizes: a wheel of size n reaches n.
export const GAP = 0.25, W = 8.2, H = 10.6; // teeth clear of each other by this; the plate's room for wheels
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const frac = (n, d) => { const g = gcd(n, d) || 1, s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const show = (f) => (f[1] === 1 ? `${f[0]}` : `${f[0]}/${f[1]}`);

/** level: { holes: [[x,y]...], spring: 0, dials: [{ at, want:[n,d] }], tray: [n1,n2,n3,n4] } ; hole 0 is the spring, with a 1 on the lower tier. */
export function rig(level) {
  const N = level.holes.length, D = level.holes.map((a) => level.holes.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])));
  const dial = new Set(level.dials.map((d) => d.at)), box = level.box;
  const fits = (at, h, t, s) => {
    if (h === 0 || at[h][t]) return false;
    const [x, y] = level.holes[h];
    if (box && (x - s < box[0] - 1e-9 || x + s > box[2] + 1e-9 || y - s < box[1] - 1e-9 || y + s > box[3] + 1e-9)) return false;
    for (let k = 0; k < N; k++) {
      if (k === h) continue;
      const d = D[h][k], o = at[k][t];
      if (o) { const g = d - o - s; if (Math.abs(g) > 1e-9 && g < GAP) return false; }
      // an arbor passes every tier up to its highest wheel, and a dial's passes both
      const tall = !k || dial.has(k) || at[k][1] ? 2 : at[k][0] ? 1 : 0;
      if (t < tall && d < s + GAP) return false;
      // and this wheel's own arbor may not come up through another
      const mine = dial.has(h) || at[h][1] || t === 1 ? 2 : 1;
      for (let q = 0; q < mine; q++) if (at[k][q] && d < at[k][q] + GAP) return false;
    }
    return true;
  };
  /** The speed of every arbor, null where still, or false when the train is locked. */
  const turn = (at) => {
    const v = Array(N).fill(null), todo = [0]; v[0] = [1, 1];
    while (todo.length) {
      const h = todo.pop();
      for (let t = 0; t < 2; t++) if (at[h][t]) for (let k = 0; k < N; k++) {
        if (k === h || !at[k][t] || Math.abs(D[h][k] - at[h][t] - at[k][t]) > 1e-9) continue;
        const s = frac(-v[h][0] * at[h][t], v[h][1] * at[k][t]);
        if (!v[k]) { v[k] = s; todo.push(k); } else if (!same(v[k], s)) return false;
      }
    }
    return v;
  };
  const empty = () => level.holes.map((_, i) => (i ? [0, 0] : [1, 0]));
  const won = (at) => { const v = turn(at); return !!v && level.dials.every((d) => v[d.at] && same(v[d.at], d.want)); };
  return { N, D, fits, turn, empty, won };
}
const key = (at) => at.map((p) => p.join('')).join('|');
const copy = (at) => at.map((p) => [...p]);
export const partsOf = (at) => at.flatMap((p, h) => p.map((s, t) => ({ h, t, s }))).filter((p) => p.s && p.h);

/** Every train that turns all the dials, each part needed for it, from a tray (counts of sizes 1-4) and at most `most` parts. */
export function trains(level, tray, most) {
  const r = rig(level), seen = new Set(), out = new Map(), goal = level.dials.map((d) => d.at);
  const turnsAll = (at) => { const v = r.turn(at); return v && goal.every((g) => v[g]) ? v : null; };
  const go = (at, left, n) => {
    const v = r.turn(at); if (!v) return;
    if (goal.every((g) => v[g])) {
      const needed = partsOf(at).every((p) => { const c = copy(at); c[p.h][p.t] = 0; const u = turnsAll(c); return !u || goal.some((g) => !same(u[g], v[g])); });
      if (needed) out.set(key(at), { at: copy(at), read: goal.map((g) => v[g]), parts: partsOf(at) });
    }
    if (n >= most) return;
    for (let h = 0; h < r.N; h++) if (v[h]) for (let t = 0; t < 2; t++) {
      if (at[h][t]) { for (let k = 1; k < r.N; k++) { const s = Math.round(r.D[h][k] - at[h][t]); if (s < 1 || s > 4 || !left[s - 1] || Math.abs(r.D[h][k] - at[h][t] - s) > 1e-9) continue; add(at, left, n, k, t, s); } }
      else if (h) for (let s = 1; s <= 4; s++) if (left[s - 1]) add(at, left, n, h, t, s);
    }
  };
  const add = (at, left, n, h, t, s) => {
    if (!r.fits(at, h, t, s)) return;
    const c = copy(at); c[h][t] = s; const k = key(c); if (seen.has(k)) return; seen.add(k);
    const l = [...left]; l[s - 1]--; go(c, l, n + 1);
  };
  go(r.empty(), tray, 0);
  return [...out.values()];
}
/** How often someone placing parts at random, wherever they fit, has it solved before they run out of places. */
export function luck(level, tries, rnd) {
  const r = rig(level); let hit = 0;
  for (let i = 0; i < tries; i++) {
    const at = r.empty(), left = [...level.tray];
    for (;;) {
      const can = []; for (let s = 1; s <= 4; s++) if (left[s - 1]) for (let h = 1; h < r.N; h++) for (let t = 0; t < 2; t++) if (r.fits(at, h, t, s)) can.push([h, t, s]);
      if (!can.length) break;
      const [h, t, s] = can[Math.floor(rnd() * can.length)]; at[h][t] = s; left[s - 1]--;
      if (r.won(at)) { hit++; break; }
    }
  }
  return hit / tries;
}
export const random = (seed) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
export const count = (sizes) => sizes.reduce((c, s) => (c[s - 1]++, c), [0, 0, 0, 0]);
