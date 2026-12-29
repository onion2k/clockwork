// Looks for plates where the wheel that would do it is missing, and for plates with many ways, for `plans/makedo.md`. It lists trains from the spring to
// a dial by the job they do, puts a short one and a long one for the same job on one plate, and keeps it where the long one is the only way without a
// wheel the short one takes. It writes `found-<loop>-<seed>.json` where it is run:
//   npx esbuild plans/rough/makedo-search.ts --bundle --platform=node --format=esm --external:prettier --outfile=node_modules/.cache/scripts/makedo.mjs
//   node node_modules/.cache/scripts/makedo.mjs <seed> <seconds> <none|chain|belt> [share of the time on budgets, 0.1] [rare|all]
// `rare` leaves out the three ideas that nearly all of them are. A plate that is slid afterwards has to be asked `hollow` again.
import { readLevel, type Level, type Point } from '../../src/level';
import { seeded } from '../../src/random';
import { answers } from '../../src/solve';
import { chainsOf, fits, stands, wheelsOf, type Piece } from '../../src/train';
import { faults } from '../../scripts/levels';
import { writeFileSync } from 'node:fs';

const [seed, secs, loop, bud = '0.1', skip = 'rare'] = process.argv.slice(2), random = seeded(+seed), begin = Date.now(), until = begin + +secs * 1000;
const any = (n: number) => Math.floor(random() * n), pick = <T,>(a: readonly T[]) => a[any(a.length)];
const PACES = new Set(['1/1', '1/2', '2/1', '2/3', '3/2', '3/1', '1/3', '4/1', '1/4', '3/4', '4/3']);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
type W = { at: Point; tier: 0 | 1; size: number };
interface T { wheels: W[]; chain: { tier: number; a: Point; b: Point } | null; dial: W; key: string; idea: string }
const SLANTS: Point[] = [3, -3].flatMap((x) => [4, -4].flatMap((y): Point[] => [[x, y], [y, x]]));

/** A train of so many wheels from the spring to a dial, and the job it does: where the dial is, its wheel, and how fast it goes. */
function train(k: number, wantLoop: boolean): T | null {
  let cur: W = { at: [0, 0], tier: 0, size: 1 }, n = 1, d = 1, last = 'spring', idea = '', chain: T['chain'] = null;
  const wheels: W[] = [], link = wantLoop ? any(k + 1) : -1;
  for (let i = 0; i <= k; i++) {
    const dial = i === k, size = pick([1, 1, 1, 2, 2, 3]);
    const how = i === link ? 'link' : !dial && last !== 'stack' && last !== 'spring' && random() < 0.4 ? 'stack' : 'mesh';
    let next: W;
    if (how === 'stack') next = { at: cur.at, tier: cur.tier ? 0 : 1, size };
    else {
      const far = how === 'link' ? 3 + any(5) : cur.size + size, slant: Point = [any(13) - 6, any(15) - 7];
      const [dx, dy] = how === 'link' && random() < 0.6 && Math.hypot(...slant) >= 3 ? slant : far === 5 && random() < 0.4 ? pick(SLANTS) : pick([[far, 0], [-far, 0], [0, far], [0, -far]] as Point[]);
      next = { at: [cur.at[0] + dx, cur.at[1] + dy], tier: cur.tier, size };
      if ([{ at: [0, 0] }, ...wheels].some((w) => Math.hypot(w.at[0] - next.at[0], w.at[1] - next.at[1]) < 2)) return null;
      n *= cur.size * (how === 'link' && loop !== 'belt' ? 1 : -1); d *= size;
      if (how === 'link') chain = { tier: cur.tier, a: cur.at, b: next.at };
    }
    idea += how[0]; last = how; cur = next; if (!dial) wheels.push(next);
  }
  const g = gcd(n, d); n /= g; d /= g;
  if (!PACES.has(`${Math.abs(n)}/${d}`) || wheels.some((w) => w.at[0] === cur.at[0] && w.at[1] === cur.at[1])) return null;
  const xs = [0, cur.at[0], ...wheels.map((w) => w.at[0])], ys = [0, cur.at[1], ...wheels.map((w) => w.at[1])];
  if (Math.max(...xs) - Math.min(...xs) > 7 || Math.max(...ys) - Math.min(...ys) > 8) return null;
  return { wheels, chain, dial: cur, idea, key: `${cur.at} ${cur.tier}${cur.size} ${n}/${d}` };
}

const FREE = [1, 1, 2, 2, 3, 3], found: any[] = [], budgets: any[] = [], seen = new Set<string>(), why: Record<string, number> = {}, many: Record<string, number> = {};
const no = (w: string) => void (why[w] = (why[w] ?? 0) + 1);

/** All of these trains on one plate, and each as pieces of it; or null where there is no room, or one of them does not go on. */
function plate(ts: readonly T[]) {
  const l = ts[0], holes: Point[] = [[0, 0], l.dial.at];
  const hole = (p: Point) => { let i = holes.findIndex((h) => h[0] === p[0] && h[1] === p[1]); if (i < 0) { holes.push(p); i = holes.length - 1; } return i; };
  const on = ts.map((t): Piece[] => {
    const w: Piece[] = t.wheels.map((x) => ({ hole: hole(x.at), tier: x.tier, size: x.size as 1 }));
    if (t.chain) { const a = hole(t.chain.a), b = hole(t.chain.b); w.push({ tier: t.chain.tier as 0, from: Math.min(a, b), to: Math.max(a, b) }); }
    return w;
  });
  if (holes.length > 9 || holes.some((a, i) => holes.some((b, j) => j < i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 2))) return no('holes too near'), null;
  const xs = holes.map((h) => h[0]), ys = holes.map((h) => h[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  if (w > 7 || h > 8) return no('too wide'), null;
  const [n, d] = l.key.split(' ').at(-1)!.split('/').map(Number), free = loop === 'none' ? 0 : 1;
  const shape = (tray: any, chains: number, middle: Point) => readLevel({ id: 'x', name: 'X', holes: holes.map((p): Point => [p[0] - x0, p[1] - y0]), dials: [{ hole: 1, want: { n, d }, tier: l.dial.tier, size: l.dial.size }], middle, tray, chains, crossed: loop === 'belt' && chains === 1, steps: 0, rusted: [], toy: 'bell', rig: null } as any);
  for (const dx of [0, 1, -1]) for (const dy of [0, 2, -2, 4, -4]) {
    try {
      const v = shape({ kind: 'parts', sizes: FREE }, free, [w / 2 + dx, h / 2 + dy]);
      if (stands(v)) continue;
      if (on.every((ps) => { let b: Piece[] = []; return ps.every((p) => { if (fits(v, b, p)) return false; b = [...b, p]; return true; }); })) return { shape, on, v, free };
    } catch { /* it does not go there */ }
  }
  return no('does not fit'), null;
}

// what each job can be done by, for two fifths of the time, and then pairs of them
const pot = new Map<string, Map<string, T[]>>(); let trains = 0, pairs = 0;
while (Date.now() - begin < +secs * 400) {
  trains++;
  const k = pick([1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5, 5]), t = train(k, loop !== 'none' && random() < 0.5);
  if (!t) continue;
  const of = pot.get(t.key) ?? pot.set(t.key, new Map()).get(t.key)!, id = `${t.wheels.length}${t.idea}`, a = of.get(id) ?? of.set(id, []).get(id)!;
  if (a.length >= 7 || a.some((x) => JSON.stringify(x) === JSON.stringify(t)) || !plate([t])) continue;
  a.push(t);
}
for (const k of Object.keys(why)) delete why[k];
const jobs = [...pot.values()].map((m) => { const all = [...m.values()].flat(); return { all, short: all.filter((t) => t.wheels.length <= 3), long: all.filter((t) => t.wheels.length >= 3) }; }).filter((e) => e.short.length && e.long.length);
const sizesOf = (ps: readonly Piece[]) => wheelsOf(ps).map((p) => p.size as number).sort();
const lacks = (need: number[], have: number[]) => { const h = [...have], out: number[] = []; for (const z of need) { const i = h.indexOf(z); if (i < 0) out.push(z); else h.splice(i, 1); } return out; };
const COMMON = skip === 'rare' ? /^(lsmmm|mmmsl|m+)$/ : /^$/;
while (Date.now() < until) {
  const e = pick(jobs);
  if (random() < +bud) {
    const ts = [pick(e.short), pick(e.long), pick(e.all), ...(random() < 0.5 ? [pick(e.all)] : [])], p = plate(ts);
    if (!p) continue;
    const fewest = Math.min(...ts.map((t) => t.wheels.length)), b = p.shape({ kind: 'budget', par: fewest + 1, cap: Math.min(6, fewest + 3) }, p.free, p.v.middle), id = 'b' + JSON.stringify([b.holes, b.dials]);
    if (seen.has(id)) continue;
    seen.add(id);
    const all = answers(b), best = all.length ? wheelsOf(all[0]).length : 0;
    if (all.length < 10 || best < 2 || all.filter((a) => wheelsOf(a).length === best).length > 2) continue;
    const n: Record<number, number> = {};
    for (const a of all) n[wheelsOf(a).length] = (n[wheelsOf(a).length] ?? 0) + 1;
    const level = { ...b, tray: { ...b.tray, par: best + 1 } } as Level;
    if (!faults([level], [{ answers: all } as never]).length) budgets.push({ level, best, atBest: n[best], ways: all.length, n, answer: all[0], idea: ts.map((t) => t.idea).join(' ') });
    continue;
  }
  const l = pick(e.long), s = pick(e.short);
  if (l.wheels.length - s.wheels.length < 2 || COMMON.test(l.idea) || (many[l.idea] ?? 0) > 60) continue;
  pairs++;
  const p = plate([l, s]);
  if (!p) continue;
  const [long] = p.on, sizes = sizesOf(long);
  let level = p.shape({ kind: 'parts', sizes }, l.chain ? 1 : 0, p.v.middle);
  const id = JSON.stringify([level.holes, level.dials, sizes, level.chains]);
  if (seen.has(id)) continue;
  seen.add(id);
  const own = answers(level);
  if (own.length !== 1) { no(own.length ? 'more ways than one' : 'none'); continue; }
  const free = answers(p.v, wheelsOf(own[0]).length - 1);
  if (!free.length) { no('no shorter way'); continue; }
  const best = wheelsOf(free[0]).length, takes = wheelsOf(own[0]).length;
  if (takes - best < 2) { no('only one more'); continue; }
  let spare = 0;
  for (const z of [1, 2, 3].sort(() => random() - 0.5)) { const t = { ...level, tray: { kind: 'parts', sizes: [...sizes, z].sort() } } as Level; if (answers(t).length === 1) { level = t; spare = z; break; } }
  if (faults([level], [{ answers: own } as never]).length) { no('faults'); continue; }
  const shortest = free.filter((f) => wheelsOf(f).length === best), tray = (level.tray as any).sizes as number[], each = shortest.map((f) => ({ sizes: lacks(sizesOf(f), tray), loop: chainsOf(f).length > level.chains }));
  if (!spare || each.some((x) => x.loop || x.sizes.length !== 1 || x.sizes[0] !== each[0].sizes[0])) { no('lacks more than one'); continue; }
  many[l.idea] = (many[l.idea] ?? 0) + 1;
  found.push({ level, answer: own[0], best, takes, lack: each[0].sizes, lackLoop: false, ways: shortest.length, spare, idea: l.idea, short: s.idea, way: free[0] });
}
writeFileSync(`found-${loop}-${seed}.json`, JSON.stringify({ found, budgets }));
console.log(loop, seed, 'jobs', jobs.length, 'trains', trains, 'pairs', pairs, 'missing', found.length, 'budgets', budgets.length, JSON.stringify(why), JSON.stringify(many));
