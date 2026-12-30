// Builds a train that works, outward from the spring, puts its holes on a plate, and asks what else could be done with the same tray.
// MODE=dog: the spring's wheel on one tier and then the other, and blue has to go one way and then back. MODE=goats: two partial cogs, a goal in the train beyond each.
import { fits, speeds, stands, isChain, type Piece, type Part } from '../../src/train';
import { inRoom, type Level, type Size, type Tier } from '../../src/level';
import { writeFileSync } from 'node:fs';
const { MODE, LOOP, OUT } = process.env as Record<string, string>, SECS = Number(process.env.SECS), dogs = MODE === 'dog';
let a = Number(process.env.SEED);
const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (n: number) => Math.floor(rnd() * n), pick = <T,>(l: readonly T[]) => l[int(l.length)];
const flip = <T extends { tier: Tier }>(p: T): T => ({ ...p, tier: (1 - p.tier) as Tier });
const str = (f: any) => (f ? `${f.n}/${f.d}${f.beat ? `b${f.beat.n}/${f.beat.d}` : ''}` : '-');
type W = { x: number; y: number; tier: Tier; size: Size; ticks?: true; dial?: true; up?: number };
const ways = (d: number) => [[d, 0], [-d, 0], [0, d], [0, -d], ...(d === 5 ? [[3, 4], [4, 3], [-3, 4], [-4, 3], [3, -4], [4, -3], [-3, -4], [-4, -3]] : [])];
const H = 10.6, WIDE = 8.2;
const found = new Map<string, any>(); const why: Record<string, number> = {}; let built = 0, laid = 0, sole = 0;
/** Whether this wheel can stand with those there are, going by what fits on a plate: `chained` are those with a loop round them, which may be in nobody's teeth. */
const clear = (all: W[], w: W, chained: Set<W>, own: Set<W>) => {
  for (const o of all) {
    const d2 = (o.x - w.x) ** 2 + (o.y - w.y) ** 2;
    if (!d2) { if (o.tier === w.tier || own.has(o) || own.has(w)) return false; continue; }
    if (o.tier === w.tier) { const r = o.size + w.size; if (d2 === r * r) { if (chained.has(o) || chained.has(w)) return false; } else if (d2 < (r + 0.25) ** 2) return false; }
    // no wheel over an axle that comes up as far as it, and none that comes up through one
    if (d2 < (w.size + 0.25) ** 2 && (o.tier >= w.tier || own.has(o))) return false;
    if (d2 < (o.size + 0.25) ** 2 && (w.tier >= o.tier || own.has(w))) return false;
  }
  const xs = [...all, w]; if (Math.max(...xs.map((q) => q.x + q.size)) - Math.min(...xs.map((q) => q.x - q.size)) > WIDE) return false;
  return Math.max(...xs.map((q) => q.y + q.size)) - Math.min(...xs.map((q) => q.y - q.size)) <= H;
};
const meshed = (all: W[], w: W) => all.some((o) => o !== w && o.tier === w.tier && (o.x - w.x) ** 2 + (o.y - w.y) ** 2 === (o.size + w.size) ** 2);
const more = LOOP === 'none' ? 0 : 1; const end = Date.now() + SECS * 1000;
while (Date.now() < end) {
  const red: W = { x: 0, y: 0, tier: 0, size: 1 }, up: W = { x: 0, y: 0, tier: 1, size: 1 }, ws: W[] = [], all: W[] = dogs ? [red, up] : [red], own = new Set<W>(all), chained = new Set<W>(); let ch: [W, W] | null = null; const dial: W[] = []; let dead = false;
  /** One more wheel on the end of a train: in the teeth of this one, on its axle, or a loop's length away. `join` has it reach what is there already. */
  const next = (from: W, join: W[] | null, last: boolean): W | null => {
    for (let go = 0; go < (join ? 60 : 14); go++) {
      const size = (1 + int(4)) as Size, loop = LOOP !== 'none' && !ch && rnd() < 0.7 && !from.ticks && !(dogs && (from === red || from === up)) && !meshed(all, from);
      let w: W;
      if (loop) { const to = join && rnd() < 0.7 ? pick(join) : null; w = { x: to ? to.x : from.x + int(9) - 4, y: to ? to.y : from.y + int(11) - 5, tier: from.tier, size }; }
      else if (from !== red && from !== up && !from.ticks && (chained.has(from) || rnd() < (more ? 0.5 : 0.35))) w = { x: from.x, y: from.y, tier: (1 - from.tier) as Tier, size };
      else { if (chained.has(from)) return null; const [dx, dy] = pick(ways(from.size + size)); w = { x: from.x + dx, y: from.y + dy, tier: from.tier, size }; }
      if (loop && (w.x - from.x) ** 2 + (w.y - from.y) ** 2 < (from.size + w.size + 0.25) ** 2) continue;
      if (loop) { chained.add(from); chained.add(w); }
      const ok = clear(all, w, chained, own) && (!join || join.some((o) => (o.x === w.x && o.y === w.y) || (o.tier === w.tier && (o.x - w.x) ** 2 + (o.y - w.y) ** 2 === (o.size + w.size) ** 2)));
      if (!ok) { if (loop) { chained.delete(from); chained.delete(w); } continue; }
      if (loop) ch = [from, w]; if (last) { w.dial = true; own.add(w); dial.push(w); } ws.push(w); all.push(w); return w;
    }
    return null;
  };
  const grow = (from: W, n: number, last: boolean) => { let at: W | null = from; for (let i = 0; i < n && at; i++) at = next(at, null, last && i === n - 1); if (!at) dead = true; return at!; };
  if (dogs) {
    grow(red, 1 + int(3) + more, true); if (dead) continue; const out = [...ws];
    const back = grow(up, int(3 + more), false); if (dead || !next(back, out, false)) continue;
  } else {
    const joint = grow(red, int(3), false); if (dead) continue; const one = rnd() < 0.5 && joint !== red ? joint : grow(joint, 1 + int(2), false); if (dead) continue; const two = grow(rnd() < 0.5 ? joint : red, 1 + int(2), false); if (dead) continue;
    for (const u of [one, two]) { if (u.tier || dead) { dead = true; break; } const s: W = { x: u.x, y: u.y, tier: 1, size: 2, ticks: true }; if (!clear(all, s, chained, own) || meshed(all, s)) { dead = true; break; } ws.push(s); all.push(s); grow(s, more ? 1 + int(4) : rnd() < 0.7 ? 1 : 2, true); }
    if (dead || dial.length < 2) continue;
  }
  built++;
  // its holes: the spring's, the goals', and the rest; and now and then one more that it has no use for
  const xs: [number, number][] = [[0, 0]], at = (w: W) => { let i = xs.findIndex(([x, y]) => x === w.x && y === w.y); if (i < 0) { xs.push([w.x, w.y]); i = xs.length - 1; } return i; };
  dial.forEach(at); if (xs.length !== 1 + dial.length) continue; ws.forEach(at);
  if (rnd() < 0.35) { const [x, y] = pick(xs), [dx, dy] = pick(ways(2 + int(4))); if (!xs.some((h) => h[0] === x + dx && h[1] === y + dy)) xs.push([x + dx, y + dy]); }
  if (xs.length > 1 + dial.length + 4 + (dogs ? 0 : more) || new Set(ws.map((w) => `${w.x},${w.y},${w.tier}`)).size !== ws.length || ws.some((w) => w.x === 0 && w.y === 0)) continue;
  if (xs.some(([x, y], i) => xs.some(([u, v], j) => j < i && Math.hypot(x - u, y - v) < 2))) continue; // the reader's rule, which two of the first ten broke
  if (ws.some((w) => !w.dial && dial.some((d) => d.x === w.x && d.y === w.y))) continue;
  const box = (k: 0 | 1) => { const r = [{ x: 0, y: 0, size: 1 }, ...ws]; return [Math.min(...r.map((w) => (k ? w.y : w.x) - w.size)), Math.max(...r.map((w) => (k ? w.y : w.x) + w.size))]; };
  const [x0, x1] = box(0), [y0, y1] = box(1); if (x1 - x0 > WIDE || y1 - y0 > H) continue;
  const middle: [number, number] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const dials = dial.map((w) => ({ hole: at(w), tier: w.tier, size: w.size, want: { n: 1, d: 1 } }));
  const base: any = { id: 'x', holes: xs, dials, rusted: [], chains: LOOP === 'none' ? 0 : 1, crossed: LOOP === 'belt', middle, steps: dogs ? 0 : 2, tray: { kind: 'parts', sizes: [] } };
  const lvl: Level = dogs ? { ...base, rusted: [{ hole: 0, tier: 1, size: 1 }] } : base, high: Level = { ...base, dials: dials.map(flip) };
  if (stands(lvl) || dials.some((d) => !inRoom(middle, xs[d.hole], d.size))) continue;
  const mine: Part[] = ws.filter((w) => !w.dial).map((w) => ({ hole: at(w), tier: w.tier, size: w.size, ...(w.ticks ? { ticks: true as const } : {}) })).sort((p, q) => Number(!!p.ticks) - Number(!!q.ticks));
  const loop: Piece | null = ch ? (() => { const [p, q] = [at(ch![0]), at(ch![1])]; return { tier: ch![0].tier, from: Math.min(p, q), to: Math.max(p, q) }; })() : null;
  if (LOOP !== 'none' && !loop) { why.none = (why.none ?? 0) + 1; continue; }
  const answer: Piece[] = loop ? [...mine, loop] : mine; { const bad = answer.map((p, i) => fits(lvl, answer.slice(0, i), p)).find(Boolean); if (bad) { why[bad] = (why[bad] ?? 0) + 1; continue; } }
  laid++;
  const outcome = (on: Piece[]) => { const s = speeds(base, on); if (s === 'locked') return null; if (!dogs) return dials.map((d) => s[d.hole]); const t = speeds(high, on.map(flip)); return t === 'locked' ? null : [s[1], t[1]]; };
  const v = outcome(answer); if (!v || !v[0] || !v[1]) continue;
  if (dogs ? v[0].n * v[1].n > 0 : !(v[0].beat && v[1].beat && str(v[0].beat) === str(v[1].beat))) continue;
  if (v.some((q: any) => Math.abs(q.n) > 4 * q.d || Math.abs(q.n) * 4 < q.d) || (!dogs && (v[0].beat!.n < v[0].beat!.d || v[0].beat!.n > 2 * v[0].beat!.d))) continue;
  // nothing in it that it would do as well without
  const good = (o: any) => o && o[0] && o[1] && (dogs ? o[0].n * v[0]!.n > 0 && o[1].n * v[1]!.n > 0 : str(o[0]) === str(v[0]) && str(o[1]) === str(v[1])), exact = (o: any) => o && str(o[0]) === str(v[0]) && str(o[1]) === str(v[1]);
  // everything that could be done with that tray
  const left = [0, 0, 0, 0, 0]; let steps = 0; for (const w of mine) if (w.ticks) steps++; else left[w.size]++;
  const wrong = new Set<string>(); let half = new Set<string>(), many = false, right = 0, exacts = 0, seen = 0, lo = Infinity, hi = -Infinity; const least = (on: Piece[]) => on.length === answer.length && on.every((p) => answer.some((q) => JSON.stringify(q) === JSON.stringify(p) || (isChain(p) === isChain(q) && !isChain(p) && !isChain(q) && p.hole === q.hole && p.tier === q.tier && p.size === q.size && !!p.ticks === !!q.ticks)));
  const say = (on: Piece[]) => { seen++; const o = outcome(on); if (!o) return; if (good(o)) { if (!least(on)) right++; if (right) many = true; return; } if (exact(o)) exacts++; if (o[0] || o[1]) { const k = o.map(str).join(' '); wrong.add(k); if (str(o[0]) === str(v[0]) || str(o[1]) === str(v[1])) half.add(k); } };
  const slots: [number, Tier][] = []; for (let h = 1 + dials.length; h < xs.length; h++) for (const t of [0, 1] as Tier[]) slots.push([h, t]);
  const mineOwn: Part[] = [{ hole: 0, tier: 0, size: 1 }, ...(dials as any)];
  const go = (k: number, on: Part[]) => {
    if (many || seen > 40000) return;
    if (k === slots.length) { say(on); if (loop) { const w = [...mineOwn, ...on]; for (const p of w) for (const q of w) { if (p.hole >= q.hole || p.tier !== q.tier || (dogs && p.hole === 0) || p.ticks || q.ticks) continue; const c = { tier: p.tier, from: p.hole, to: q.hole }; if (!fits(lvl, on, c)) say([...on, c]); } } return; }
    go(k + 1, on); const [hole, tier] = slots[k];
    for (const size of [1, 2, 3, 4] as Size[]) if (left[size]) { const p = { hole, tier, size }; if (!fits(lvl, on, p)) { lo = Math.min(lo, xs[hole][1] - size); hi = Math.max(hi, xs[hole][1] + size); left[size]--; go(k + 1, [...on, p]); left[size]++; } }
    if (steps && tier === 1) { const p: Part = { hole, tier, size: 2, ticks: true }; if (!fits(lvl, on, p)) { steps--; go(k + 1, [...on, p]); steps++; } }
  };
  go(0, []); { const k = many ? 'many' : seen > 40000 ? 'big' : wrong.size < 4 ? 'few' : 'ok'; why[k] = (why[k] ?? 0) + 1; if (k !== 'ok') continue; } sole++;
  for (const d of [{ hole: 0, size: 1 }, ...dials]) { lo = Math.min(lo, xs[d.hole][1] - d.size); hi = Math.max(hi, xs[d.hole][1] + d.size); }
  const tray = `${mine.filter((w) => !w.ticks).map((w) => w.size).sort()}${loop ? (LOOP === 'belt' ? '+belt' : '+chain') : ''}`, sig = `${tray} ${v.map(str).join(' ')} ${dials.map((d) => `${d.tier}${d.size}`).sort()}`;
  const old = found.get(sig), rec = { sig, tray, out: v.map(str), wrong: wrong.size, half: half.size, spare: xs.length - new Set([0, ...dials.map((d) => d.hole), ...mine.map((w) => w.hole)]).size, tall: hi - lo, pieces: answer.length, holes: xs, dials: dials.map(({ hole, tier, size }) => ({ hole, tier, size })), answer };
  if (!old || rec.tall < old.tall - 0.01 || (rec.tall === old.tall && rec.wrong > old.wrong)) found.set(sig, rec);
}
writeFileSync(OUT, JSON.stringify([...found.values()])); console.log(JSON.stringify({ MODE, LOOP, built, laid, sole, different: found.size, why }));
