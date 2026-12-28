// Puts a drawing into a level that had a toy or a machine (`plans/full.md`): the chains, teeth and levers to it on its easel, and stones where the
// right rake leaves room for them. `npx tsx plans/rough/full-place.ts <dealt.json> <out dir> <id> [seconds] [salt]` tries for one level that long.
// Of each level the file has `level`, as the game reads it, on the plate it is to have, and `drawing`: `sort` (round, long or picture), a `key`, and
// for a rake `loops`, `out` and `rakes`, or `pitch` for a long bed.
import { readFileSync, writeFileSync } from 'node:fs';
import { Drawing, likeness } from '../../src/drawing';
import { resembles } from '../../src/draughtsman';
import { BOARD, leverOf, readLevel, SLATE, type DraughtsmanPlan, type Level } from '../../src/level';
import { EASEL_ROOM } from '../../src/room';
import { amiss, eyesOf, inTheWay, jammed, seat } from '../../src/seat';
import { EASEL } from '../../src/view';
import { misdrawn } from '../../scripts/levels';
import { seeded } from '../../src/random';
const [dealt, out, id, secs = '12', salt = '0'] = process.argv.slice(2), it = JSON.parse(readFileSync(dealt, 'utf8')).find((d: any) => d.id === id), { level, drawing } = it;
const random = seeded([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7) + Number(salt) * 101);
const pick = <T>(of: readonly T[]): T => of[Math.floor(random() * of.length)], range = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => Math.round((from + i * by) * 100) / 100);
const want = level.dials[0].want.n / level.dials[0].want.d, turn = range(0, 355, 5), found: { worth: number; rig: any }[] = [], why = new Map<string, number>();
const say = (w: string) => { const k = w.replace(/[-\d./]+/g, '#'); why.set(k, (why.get(k) ?? 0) + 1); };
const pens = (drawing.rakes ?? []).map(([swing, , across]: any) => ({ swing, dye: 'white', across: !!across }));
const seen = (rig: any, worth: number) => { let l: Level; try { l = readLevel({ ...level, toy: null, rig }); } catch (e) { return say(String(e)); } const bad = amiss(l); bad.forEach(say); if (!bad.length) found.push({ worth, rig }); };
const until = Date.now() + Number(secs) * 1000;
if (drawing.sort === 'picture') {
  const pairs: [number[], number[]][] = [];
  for (const a of range(6, 24, 1)) for (const b of range(6, 24, 1)) for (const [c, d] of [[10, 12], [10, 10], [12, 14], [8, 10]]) if (Math.abs((Math.abs(want) * a) / b - c / d) < 1e-9) pairs.push([[c, d], [a, b]]);
  const lever = (chain: number[]) => ({ from: pick([1, -1]), long: -pick(range(50, 66, 1)), short: pick(range(5, 9, 0.5)), bent: pick(turn), off: pick([1, -1]) * pick(range(10, 22, 0.5)), chain });
  const scale = 1.25;
  const could = (of: any, which: 0 | 1) => { const { roller, axle } = leverOf({ across: of, up: of } as unknown as DraughtsmanPlan, which), [x, y] = roller(0), over = which ? of.from * 5 : 0, room = EASEL_ROOM.round(EASEL.x + over + x * scale, EASEL.y + y * scale);
    return room > 4.4 && Math.max(Math.abs(x) - BOARD.w / 2, Math.abs(y) - BOARD.h / 2) * scale > 7 && Math.abs(axle[0] * scale + over) < EASEL.w / 2 - 6 && Math.abs(axle[1]) * scale < EASEL.h / 2 - 8; };
  const one = (chain: number[], which: 0 | 1) => { for (;;) { const of = lever(chain); if (could(of, which)) return of; } };
  const bases = new Map<string, any>();
  const wrong = (across: any, up: any) => { const rig = { kind: 'draughtsman', scale, easel: true, picture: drawing.key, dye: drawing.dye, across, up }; let l: Level; try { l = readLevel({ ...level, toy: null, rig }); } catch { return { rig, bad: 99, all: [] as string[] }; }
    const key = across.from + ' ' + up.from; if (!bases.has(key)) bases.set(key, seat(l)!); const base = bases.get(key)!, plan = l.rig as DraughtsmanPlan, all = jammed(plan, { ...base, eyes: eyesOf(plan, base.middles[0]) }, EASEL, EASEL_ROOM); return { rig, bad: all.length, all }; };
  while (Date.now() < until && !found.length) {
    const [a, b] = pick(pairs); let at = [one(a, 0), one(b, 1)], now = wrong(at[0], at[1]);
    for (let still = 0; still < 60 && now.bad && Date.now() < until; still++) {
      const which = pick([0, 1] as const), was = at[which], next = pick([0, 1, 2]) === 0 ? one(was.chain, which) : { ...was, long: Math.max(-66, Math.min(-50, was.long + pick([-3, -1, 0, 1, 3]))), short: Math.max(5, Math.min(10, was.short + pick([-0.5, 0, 0.5]))), bent: (was.bent + pick([-15, -5, 0, 5, 15]) + 360) % 360, off: was.off + pick([-1.5, -0.5, 0, 0.5, 1.5]) }, with_ = [...at]; with_[which] = next;
      const then = wrong(with_[0], with_[1]); if (then.bad <= now.bad) { if (then.bad < now.bad) still = 0; at = with_; now = then; } }
    now.all.forEach(say); if (!now.bad) seen(now.rig, scale); }
} else if (drawing.sort === 'long') {
  const tall = 32; while (Date.now() < until) {
    const scale = pick([1.02, 1.05]), spring = pick([[20, 12], [18, 12], [24, 16], [16, 10], [20, 14], [16, 12], [18, 10]]), pinion = pick([10, 12, 14]), goes = (spring[0] / spring[1]) * Math.PI * 2 * (pinion / 16) * 10, crank = { chain: [pick([6, 8, 10, 12, 16, 18, 20, 24, 30, 36]), pick([6, 8, 10, 12, 16, 20])], arm: [pick([8, 9, 10, 12, 15, 18]), pick([6, 8, 9, 10])] }, loops = (Math.abs(want) * crank.chain[0] * crank.arm[0]) / (crank.chain[1] * crank.arm[1]);
    if (Math.abs(goes / loops / drawing.pitch - 1) > 0.03) continue;
    const toward = pick([90, -90]), out = pick([-1, 1]) * pick(range(16, 20, 0.5)), along = pick(range(-24, 24, 1));
    seen({ kind: 'roll', scale, easel: true, spring, wide: 76, tall, along, pinion, cranks: [{ ...crank, toward, out, pens }] }, scale * 4 - Math.abs(goes - 60) / 30 - (toward > 0 ? 0 : 0.5) - (Math.abs(out - along) < 14 ? 0.5 : 0) - (out > 0 ? 3 : 0)); if (found.length > 25) break; }
} else {
  const { loops, out } = drawing, way = Math.sign(loops) === Math.sign(want) ? 1 : -1; while (Date.now() < until) {
    const scale = pick([1.3, 1.32, 1.34]), spring = pick([[36, 8], [30, 8], [36, 10], [24, 8], [28, 8], [24, 10], [20, 8]]), teeth = pick([12, 14, 16, 18, 20, 24]), turns = (spring[0] * teeth) / (spring[1] * SLATE.teeth); if (turns < 0.6 || turns > 1.35) continue;
    const need = Math.abs((loops * turns) / want), all: any[] = []; for (const a of [8, 10, 12, 14, 16, 18, 20, 24, 30, 36]) for (const b of [6, 8, 9, 10, 12, 16, 18]) for (const c of [6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20]) for (const e of [6, 7, 8, 9, 10, 12]) if (Math.abs((a * c) / (b * e) - need) < 1e-9) all.push({ chain: [a, b], arm: [c, e] }); if (!all.length) continue;
    const crank = { ...pick(all), toward: pick(turn), out, pens }, rig = { kind: 'slate', scale, easel: true, spring, rim: { teeth, toward: pick(turn), by: way > 0 ? pick(turn) : null }, sponge: pick(turn), cranks: [crank] };
    seen(rig, scale * 4 + Math.cos(((rig.rim.toward - 235) * Math.PI) / 180) + Math.cos(((crank.toward - 70) * Math.PI) / 180) - 2 * Math.abs(turns - 0.95)); if (found.length > 25) break; }
}
found.sort((a, b) => b.worth - a.worth);
/** Stones where the right rake leaves the room, no two of a size and none too regular. */
const stoned = (rig: any): any => {
  const l = readLevel({ ...level, toy: null, rig }), draw = new Drawing(l.rig as any, l), crank = draw.cranks[0], round = rig.kind === 'slate', long = round ? Math.PI * 2 : crank.stones, marks: number[][] = [];
  drawing.rakes.forEach(([, wide]: any, k: number) => { for (let i = 0; i < 1440; i++) { const [x, y] = crank.painted(crank.plan.pens[k], (i / 1440) * long); marks.push([x, y, wide / 2]); } });
  const near = (d: number) => (round ? d : d - Math.round(d / long) * long), clear = (x: number, y: number, stones: any[]) => { let least = round ? SLATE.r - 0.85 - Math.hypot(x, y) : 32 / 2 - 1.55 - Math.abs(y); for (const [u, v, w] of marks) least = Math.min(least, Math.hypot(near(u - x), v - y) - w - 0.35); for (const s of stones) least = Math.min(least, Math.hypot(near(s.x - x), s.y - y) - s.r - 0.8); return least; };
  const spots: number[][] = round ? range(-23, 23, 1).flatMap((x) => range(-23, 23, 1).map((y) => [x, y])) : range(0, Math.min(long, 130) - 1, 1.5).flatMap((x) => range(-13, 13, 1).map((y) => [x, y])), open = spots.map(([x, y]) => [x, y, clear(x, y, [])]).filter((s) => s[2] >= 1.7), stones: any[] = [];
  let middle: any = {}; const mid = round ? clear(0, 0, []) : 0; if (mid >= 3.2) middle = { middle: mid >= 4.6 ? pick(['lantern', 'tree', 'tree']) : 'lantern', reach: 0 };
  // a lantern stands higher the wider it is, and past this it comes up over the face of the board
  if (middle.middle) middle.reach = Math.min(middle.middle === 'lantern' ? 3.6 : 6, Math.floor(mid * 10) / 10);
  const most = round ? pick([3, 3, 4, 5]) : Math.min(6, Math.max(2, Math.round(long / 14)));
  for (let tries = 0; tries < 400 && stones.length < most; tries++) { let best: any = null; for (let k = 0; k < 6; k++) { if (!open.length) break; const [x, y, room] = pick(open); if (round && middle.middle && Math.hypot(x, y) < middle.reach + 2) continue; const r0 = Math.min(room, clear(x, y, stones), middle.middle ? Math.hypot(x, y) - middle.reach - 1 : 99); if (r0 < 1.7) continue; const apart = Math.min(12, ...stones.map((s) => Math.hypot(near(s.x - x), s.y - y))); const worth = r0 + apart * 0.35; if (!best || worth > best.worth) best = { x, y, r: r0, worth }; } if (best) stones.push({ x: best.x, y: best.y, r: Math.floor(Math.min(5, best.r * (0.78 + random() * 0.22)) * 10) / 10 }); }
  return { ...rig, made: 'sand', garden: { stones: stones.filter((s) => s.r >= 1.5), ...middle }, cranks: [{ ...rig.cranks[0], pens: undefined, rakes: drawing.rakes.map(([swing, wide, across]: any) => ({ swing, wide, ...(across && { across: true }) })) }] };
};
let done: any = null, said: string[] = [];
for (const { rig } of found.slice(0, 6)) { const r = drawing.sort === 'picture' ? rig : stoned(rig), l = readLevel({ ...level, toy: null, rig: r }); said = [...amiss(l), ...misdrawn(l)]; if (!said.length) { done = { rig: r }; break; } }
writeFileSync(`${out}/${id}.json`, JSON.stringify(done && { id, rig: done.rig }));
console.log(id.padEnd(18), drawing.key.padEnd(9), String(level.dials[0].want.n + '/' + level.dials[0].want.d).padEnd(5), found.length, 'found', done ? 'ok, stones ' + (done.rig.garden?.stones.length ?? '-') + ' ' + (done.rig.garden?.middle ?? '') : 'NO ' + said.slice(0, 3).join('; ') + ' ' + JSON.stringify([...why].sort((a, b) => b[1] - a[1]).slice(0, 4)));
