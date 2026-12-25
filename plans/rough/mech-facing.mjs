// Every small layout with two part-toothed wheels (size 2, upper tier), each on a wheel of the lower tier that the spring turns.
// 'rock': both on one dial's wheel, pushing it opposite ways. 'pair': each on a dial of its own. What fits is by the game's rules.
const GAP = 0.25, W = 8.2, H = 10.6, DIRS = (d) => [[d, 0], [-d, 0], [0, d], [0, -d], ...(d === 5 ? [[3, 4], [4, 3], [-3, 4], [-4, 3], [3, -4], [4, -3], [-3, -4], [-4, -3]] : [])];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const box = (list) => [0, 1].map((k) => Math.max(...list.map((w) => w.p[k] + w.r)) - Math.min(...list.map((w) => w.p[k] - w.r)));
const roomy = (list) => { const [w, h] = box(list); return (w <= W && h <= H) || (w <= H && h <= W); };
/** Wheels of one tier that may stand together: `pairs` are those that mesh, and no others may touch. */
const apart = (list, pairs) => list.every((a, i) => list.every((b, j) => { if (j <= i) return true; const d = far(a.p, b.p); return pairs.some(([x, y]) => (x === i && y === j) || (x === j && y === i)) ? Math.abs(d - a.r - b.r) < 1e-9 : d >= a.r + b.r + GAP; }));
const found = { rock: [], pair: [] }, seen = new Set();
function lower(J1, J2, uppers, kind, more) { // the lower tier: a1 under J1, a2 under J2, and what joins them, the spring among it
  for (const a of [1, 2, 3]) { const a1 = { p: J1.p, r: a }, a2 = { p: J2.p, r: a }, stands = uppers.filter((u) => u.axle);
    const good = (mid, pairs, spring, turns) => { const low = [a1, ...mid, a2]; if (!apart(low, pairs)) return; if (stands.some((u) => low.some((w) => far(w.p, u.p) < w.r + GAP))) return; if (uppers.some((u) => far(u.p, low[spring].p) < u.r + GAP)) return; if (!roomy([...low, ...uppers])) return;
      if (low.some((w, i) => low.some((v, j) => i < j && far(w.p, v.p) < 2)) || uppers.some((u) => low.some((w) => far(u.p, w.p) > 0.01 && far(u.p, w.p) < 2))) return;
      const all = [...low, ...uppers], x0 = Math.min(...all.map((w) => w.p[0])), y0 = Math.min(...all.map((w) => w.p[1])), key = kind + JSON.stringify([low, uppers].flat().map((w) => [w.p[0] - x0, w.p[1] - y0, w.r])) + spring; if (seen.has(key)) return; seen.add(key);
      found[kind].push({ low, uppers, spring, turns, box: box(all), wheels: low.length - 1 + 2, ...more }); };
    // one, or two, or three wheels between; the spring one of them, or hanging off one
    const step = (from, s, t) => DIRS(s + t).map((d) => add(from, d));
    for (const s of [1, 2, 3]) for (const x of step(J1.p, a, s)) { if (Math.abs(far(x, J2.p) - s - a) < 1e-9) { if (s === 1) good([{ p: x, r: 1 }], [[0, 1], [1, 2]], 1, 1); for (const z of step(x, s, 1)) good([{ p: x, r: s }, { p: z, r: 1 }], [[0, 1], [1, 3], [1, 2]], 2, 1); }
      for (const t of [1, 2, 3]) for (const y of step(x, s, t)) if (Math.abs(far(y, J2.p) - t - a) < 1e-9) { const pr = [[0, 1], [1, 2], [2, 3]]; if (s === 1) good([{ p: x, r: 1 }, { p: y, r: t }], pr, 1, -1); if (t === 1) good([{ p: x, r: s }, { p: y, r: 1 }], pr, 2, -1);
        for (const [k, q, r] of [[1, x, s], [2, y, t]]) for (const z of step(q, r, 1)) good([{ p: x, r: s }, { p: y, r: t }, { p: z, r: 1 }], [[0, 1], [1, 2], [2, 4], [k, 3]], 3, -1); } }
  } }
const O = [0, 0], j0 = +(process.argv[2] ?? 2);
for (const m of [1, 2, 3]) for (const [i, d1] of DIRS(j0 + m).slice(0, 4).entries()) for (const [j, d2] of DIRS(j0 + m).slice(0, 4).entries()) { if (j <= i) continue; const M = { p: O, r: m, axle: 1, dial: 1 }, J1 = { p: d1, r: j0 }, J2 = { p: d2, r: j0 }; if (far(d1, d2) >= 2 * j0 + 0.25) lower(J1, J2, [M, J1, J2], 'rock', { m, how: 'direct' });
  // or the second by way of a wheel between, so that the two may turn the same way
}
for (const m of [1, 2]) for (const k of [1, 2]) for (const d1 of DIRS(j0 + m).slice(0, 1)) for (const dk of DIRS(m + k).slice(0, 4)) for (const d2 of DIRS(j0 + k).slice(0, 4)) { const M = { p: O, r: m, axle: 1, dial: 1 }, J1 = { p: d1, r: j0 }, K = { p: dk, r: k, axle: 1 }, J2 = { p: add(dk, d2), r: j0 }; if (!apart([M, J1, K, J2], [[0, 1], [0, 2], [2, 3]])) continue; lower(J1, J2, [M, J1, J2, K], 'rock', { m, how: 'between' }); }
for (const m of [1, 2]) for (const n of [1, 2]) for (const d1 of DIRS(j0 + m).slice(0, 4)) for (const d2 of DIRS(j0 + n).slice(0, 4)) for (let x = 0; x <= 6; x++) for (let y = -8; y <= 8; y++) { const J1 = { p: O, r: j0 }, J2 = { p: [x, y], r: j0 }, A = { p: d1, r: m, axle: 1, dial: 1 }, B = { p: add([x, y], d2), r: n, axle: 1, dial: 1 }; if (!apart([J1, J2, A, B], [[0, 2], [1, 3]]) || !roomy([J1, J2, A, B])) continue; lower(J1, J2, [A, J1, J2, B], 'pair', { m, n }); }
// a rock wants the two pushes opposite: straight on with the wheels turning opposite ways, or through a wheel between with them turning the same way
const rocks = found.rock.filter((f) => (f.how === 'direct' ? f.turns < 0 : f.turns > 0)), steady = found.rock.length - rocks.length;
console.log('stepper of size', j0, ': rocking', rocks.length, 'both the one way', steady, 'pairs of dials', found.pair.length);
const show = (f) => JSON.stringify({ how: f.how, m: f.m, n: f.n, wheels: f.wheels, box: f.box, spring: f.spring, low: f.low.map((w) => [...w.p, w.r]), up: f.uppers.map((w) => [...w.p, w.r]) });
for (const f of rocks.sort((a, b) => a.wheels - b.wheels || a.box[0] * a.box[1] - b.box[0] * b.box[1]).slice(0, 8)) console.log('R', show(f));
for (const f of found.pair.sort((a, b) => a.wheels - b.wheels || a.box[0] * a.box[1] - b.box[0] * b.box[1]).slice(0, 6)) console.log('P', show(f));

let alone = 0; for (const m of [1, 2, 3]) for (const k of [1, 2, 3, 4]) if ((j0 + m) ** 2 + (j0 + k) ** 2 === (m + k) ** 2) { alone++; console.log('one stepper alone rocks a wheel of', m, 'with one of', k); }
