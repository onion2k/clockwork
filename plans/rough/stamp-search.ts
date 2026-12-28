// Counts the plates that a stamp over a belt could have (`plans/stamp.md`): a train is grown from the spring to the wheel that works the
// stamp, which goes steadily, and to the one that moves the belt, which ticks; or to that one alone, where the spring works the stamp.
// `npx tsx plans/rough/stamp-search.ts <one|two> <none|chain|belt> <seed> <secs> <dir>` puts what it finds in a file of <dir>, and
// `npx tsx plans/rough/stamp-search.ts count <dir>` says how many of them are properly different.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readLevel, type Fraction, type Level, type Point, type Size } from '../../src/level';
import { seeded } from '../../src/random';
import { Room } from '../../src/room';
import { answers } from '../../src/solve';
import { WAYS } from '../../src/halts';
import { chainsOf, fits, speeds, stands, wheelsOf, type Part, type Piece, type Turning } from '../../src/train';
import { PLATE } from '../../src/view';
import { alike, finished, type Thing } from '../../scripts/alike';
import { faults } from '../../scripts/levels';
import { placed } from './stamp-place';

interface Found { level: Level; answer: Piece[]; idea: string; full: number; near: number; misplaced: number; jerks: number; wrong: number; scale: number; score: number }
const PACES = new Set(['1/1', '1/2', '1/4', '2/3', '2/1', '3/1', '3/2', '4/3', '1/3', '3/4']);
const said = (f: Fraction | null) => (f ? `${f.n}/${f.d}` : '0');
const goes = (t: Turning | null) => (t ? `${said(t)}${t.beat ? `@${said(t.beat)}` : ''}` : '0');

/** The largest scale at which a stage has a place on the plate that nothing could ever be over, or nought. */
export function windowed(level: Level): number {
  const room = new Room(level);
  for (const scale of [1.1, 1, 0.9, 0.85]) {
    const w = WAYS.stamp.box.w * scale, h = (WAYS.stamp.box.top - WAYS.stamp.box.foot) * scale;
    for (let x = PLATE.x - PLATE.w / 2 + w / 2 + 6; x <= PLATE.x + PLATE.w / 2 - w / 2 - 6; x += 2)
      next: for (let y = PLATE.y - PLATE.h / 2 + h / 2 + 6; y <= PLATE.y + PLATE.h / 2 - h / 2 - 6; y += 2) {
        for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) if (room.round(x - w / 2 + (w * i) / 12, y - h / 2 + (h * j) / 8) < 0.5) continue next;
        return scale;
      }
  }
  return 0;
}

interface Node { part: Part; from: Node | null; how: 'mesh' | 'stack' | 'link' | 'step' | 'spring'; kids: number }
function search(dials: 1 | 2, loop: 'none' | 'chain' | 'belt', seed: number, secs: number): Found[] {
  const random = seeded(seed), until = Date.now() + secs * 1000, out = new Map<string, Found>(), dropped = new Map<string, number>();
  const drop = (why: string) => void dropped.set(why, (dropped.get(why) ?? 0) + 1);
  const any = (n: number) => Math.floor(random() * n), pick = <T>(a: readonly T[]) => a[any(a.length)];
  let tried = 0, one = 0;
  const apart = (p: Point, all: readonly Point[]) => all.every(([u, v]) => Math.hypot(p[0] - u, p[1] - v) >= 2);
  const span = (all: readonly Point[], k: 0 | 1) => { const v = all.map((p) => p[k]); return [Math.min(...v), Math.max(...v)]; };

  const plate = () => {
    const holes: Point[] = [[0, 0]], nodes: Node[] = [{ part: { hole: 0, tier: 0, size: 1 }, from: null, how: 'spring', kids: 0 }], links: Piece[] = [];
    const wheels = dials === 2 ? 2 + any(3) : 2 + any(4);
    let step: Node | null = null, linked = loop === 'none';
    for (let n = 0, k = 0; n < wheels + dials && k < 60; k++) {
      // it goes on from the last there is, or from any, which is where it branches
      const from = random() < 0.62 ? nodes.at(-1)! : pick(nodes), { part: at } = from;
      if (from === step && from.kids) continue;
      const how = !step && from.how !== 'spring' && random() < 0.3 ? 'step' : from !== step && !linked && random() < 0.35 ? 'link' : from !== step && from.how !== 'stack' && from.how !== 'spring' && random() < 0.3 ? 'stack' : 'mesh';
      if (how === 'step' || how === 'stack') { if (nodes.some((o) => o !== from && o.part.hole === at.hole)) continue; }
      if (how === 'step') {
        if (at.tier) continue;
        nodes.push((step = { part: { hole: at.hole, tier: 1, size: 2, ticks: true }, from, how, kids: 0 })); from.kids++;
        continue;
      }
      const size = pick([1, 1, 1, 2, 2, 3] as const) as Size;
      let part: Part;
      if (how === 'stack') part = { hole: at.hole, tier: at.tier ? 0 : 1, size };
      else {
        const [x, y] = holes[at.hole], d = at.size + size;
        const [dx, dy] = how === 'mesh' ? pick(d === 5 && random() < 0.5 ? [[3, 4], [4, 3], [-3, 4], [-4, 3], [3, -4], [4, -3], [-3, -4], [-4, -3]] : [[d, 0], [-d, 0], [0, d], [0, -d]]) : [any(9) - 4, any(11) - 5];
        const p: Point = [x + dx, y + dy], [x0, x1] = span([...holes, p], 0), [y0, y1] = span([...holes, p], 1);
        if (!apart(p, holes) || x1 - x0 > 7 || y1 - y0 > 8) continue;
        holes.push(p); part = { hole: holes.length - 1, tier: at.tier, size };
        if (how === 'link') { links.push({ tier: at.tier, from: at.hole, to: part.hole }); linked = true; }
      }
      nodes.push({ part, from, how, kids: 0 }); from.kids++; n++;
    }
    if (!step || !step.kids || !linked) return null;
    const after = (n: Node | null): boolean => !!n && (n === step || after(n.from)), leaves = nodes.filter((n) => !n.kids);
    const belts = leaves.filter(after), stamps = leaves.filter((n) => !after(n) && n.how !== 'spring');
    if (belts.length !== 1 || stamps.length !== dials - 1) return null;
    const own = [...stamps, ...belts];
    if (dials === 2) {
      const way = (n: Node | null): Node[] => (n ? [...way(n.from), n] : []), [a, b] = own.map(way), shared = a.filter((n) => b.includes(n)).length - 1;
      if (shared < 1) return null;
    }
    // nothing else is on a dial's hole
    if (own.some((o) => nodes.some((n) => n !== o && n.part.hole === o.part.hole))) return null;
    // nearly all there are begin with a loop from the spring to what the partial cog is on, so the rest are looked for by themselves
    if (process.argv[7] === 'other' && step.from!.how === 'link' && step.from!.from!.how === 'spring') return null;
    const extra = dials === 2 && loop !== 'none' ? any(2) : 1 + any(3);
    for (let n = 0, k = 0; n < extra && k < 40; k++) {
      const [x, y] = pick(holes), d = 2 + any(3), [dx, dy] = pick([[d, 0], [-d, 0], [0, d], [0, -d]]), p: Point = [x + dx, y + dy], [x0, x1] = span([...holes, p], 0), [y0, y1] = span([...holes, p], 1);
      if (!apart(p, holes) || x1 - x0 > 7 || y1 - y0 > 8) continue;
      holes.push(p); n++;
    }
    const first = [0, ...own.map((o) => o.part.hole)], order = [...first, ...holes.map((_, i) => i).filter((i) => !first.includes(i))], to = (h: number) => order.indexOf(h);
    const [x0, x1] = span(holes, 0), [y0, y1] = span(holes, 1), players = nodes.filter((n) => n.how !== 'spring' && !own.includes(n));
    const sizes = [...players.filter((n) => !n.part.ticks).map((n) => n.part.size), ...Array.from({ length: any(dials === 2 && loop !== 'none' ? 2 : 3) }, () => pick([1, 1, 2, 2, 3] as const))].sort();
    const path = (n: Node): string => (n.from ? path(n.from) + (n.from.how === 'spring' ? '' : '>') + n.how : '');
    const shape = { id: 'stamp', name: 'Stamp', holes: order.map((i): Point => [holes[i][0] - x0, holes[i][1] - y0]), tray: { kind: 'parts', sizes }, chains: loop === 'none' ? 0 : 1, crossed: loop === 'belt', steps: 1, rusted: [], toy: null, rig: null };
    const mids: Point[] = [];
    for (const dx of [0, 1, -1, 2, -2]) for (const dy of [0, 2, -2, 4, -4]) mids.push([(x1 - x0) / 2 + dx, (y1 - y0) / 2 + dy]);
    const pieces: Piece[] = [...players.filter((n) => !n.part.ticks), ...players.filter((n) => n.part.ticks)].map((n) => ({ ...n.part, hole: to(n.part.hole) }));
    pieces.push(...links.map((l) => { const { tier, from, to: end } = l as { tier: 0 | 1; from: number; to: number }; return { tier, from: Math.min(to(from), to(end)), to: Math.max(to(from), to(end)) }; }));
    return { shape, own: own.map((o) => o.part), pieces, mids, idea: `${dials === 2 ? path(own[0]) + ' / ' : ''}${path(own.at(-1)!)}` };
  };

  while (Date.now() < until) {
    const made = plate();
    if (!made) continue;
    const { shape, own, pieces, mids, idea } = made;
    let level: Level | null = null, built: Piece[] = [];
    try {
      const probe = readLevel({ ...shape, middle: mids[0], dials: own.map(({ tier, size }, i) => ({ hole: i + 1, want: { n: 1, d: 1 }, tier, size })) });
      if (stands(probe)) continue;
      if (pieces.some((p) => { if (fits(probe, built, p)) return true; built = [...built, p]; return false; })) continue;
      const turning = speeds(probe, built);
      if (turning === 'locked') continue;
      const is = own.map((_, i) => turning[i + 1]);
      if (is.some((t) => !t || !PACES.has(`${Math.abs(t.n)}/${t.d}`))) continue;
      const belt = is.at(-1)!;
      if (!belt.beat || belt.beat.d !== 1 || belt.beat.n > 3 || (dials === 2 && is[0]!.beat)) continue;
      const jump = Math.abs(belt.n) / belt.d / belt.beat.n;
      if (jump > 1 || jump < 0.125) continue;
      level = readLevel({ ...shape, middle: mids[0], dials: own.map(({ tier, size }, i) => ({ hole: i + 1, want: { n: is[i]!.n, d: is[i]!.d }, tier, size, ...(is[i]!.beat && { beat: { n: is[i]!.beat!.n, d: 1 } }) })) });
    } catch { continue; }
    // whether there is room for the machine is soon known, and what every train does is not
    let scale = 0, best = level;
    for (const middle of mids) { try { const l = readLevel({ ...level, middle }); let on: Piece[] = []; if (built.some((p) => { if (fits(l, on, p)) return true; on = [...on, p]; return false; })) continue; const s = windowed(l); if (s > scale) { scale = s; best = l; } if (scale >= 1) break; } catch { /* it does not go there */ } }
    if (!scale) { drop('no room for the window'); continue; }
    level = best;
    tried++;
    const ways = new Set<string>(), all = answers(level, undefined, (t) => void ways.add(level!.dials.map((_, i) => goes(t[i + 1] as Turning | null)).join(' ')));
    if (all.length !== 1) continue;
    one++;
    const [answer] = all, wants = level.dials.map(({ want, beat }) => ({ pace: said(want), beat: beat && said(beat) })), belt = wants.at(-1)!;
    if (wheelsOf(answer).length < (dials === 2 ? 3 : 2) || (loop !== 'none' && !chainsOf(answer).length)) { drop('too little to it'); continue; }
    let full = 0, near = 0, misplaced = 0, jerks = 0, wrong = 0;
    for (const way of ways) {
      const each = way.split(' ');
      if (each.every((w) => w === '0')) continue;
      wrong++;
      const last = each.at(-1)!;
      // a full cog that has the belt at the right speed, and never stops it
      if (last !== '0' && !last.includes('@')) full++;
      if (last === belt.pace) near++;
      if (dials === 2 && each[0].includes('@') && last !== '0') jerks++;
      // the partial one where the stamp goes by jumps, or where it takes the belt along at some other speed or beat
      if ((dials === 2 && each[0].includes('@')) || (last.includes('@') && last !== `${belt.pace}@${belt.beat}`)) misplaced++;
    }
    wrong--;
    if (dials === 2 ? !jerks : !full || (!misplaced && idea.startsWith('link>step'))) { drop('there is nothing to choose'); continue; }
    if (wrong < 4) { drop('few wrong ways'); continue; }
    const [fault] = faults([level], [{ answers: all } as never]);
    if (fault) { drop(fault.replace(/[\d,]+/g, 'n').slice(0, 60)); continue; }
    const there = placed(level, answer, true);
    if (!there) { drop('no room for the machine'); continue; }
    level = there;
    scale = level.rig!.scale;
    const score = Math.min(8, wrong) + 3 * Math.min(1, full) + 1.5 * Math.min(3, misplaced) + 6 * (scale - 0.85) + (level.dials.at(-1)!.beat!.n === 2 ? 1 : 0) + (idea.startsWith('link>step') ? 0 : 2), key = `${idea} ${wants.map((w) => w.pace + w.beat)} ${answer.map((p) => ('from' in p ? 'c' : `${p.tier}${p.size}${p.ticks ? 't' : ''}`)).sort()}`, was = out.get(key);
    if (!was || was.score < score) out.set(key, { level, answer, idea, full, near, misplaced, jerks, wrong, scale, score });
  }
  console.log(`${dials} ${loop} ${seed}: ${tried} plates, ${one} with one answer, ${out.size} kept; ${[...dropped].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => `${n} ${w}`).join(', ')}`);
  return [...out.values()];
}

function count(dir: string) {
  for (const what of ['one-none', 'one-chain', 'one-belt', 'two-none', 'two-chain', 'two-belt']) {
    const all = readdirSync(dir).filter((f) => f.startsWith(what)).flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Found[]).sort((a, b) => b.score - a.score);
    const good = all.filter((f) => f.full);
    /** No two that would look nearly the same when they are done, and no more than so many of an idea. */
    const differ = (of: Found[], most: number) => { const kept: { look: Thing[]; idea: string }[] = []; for (const f of of) { const look = finished(f.level, f.answer); if (kept.filter((k) => k.idea === f.idea).length < most && kept.every((k) => alike(look, k.look, true, 0.5) <= 0.5)) kept.push({ look, idea: f.idea }); } return kept.length; };
    const both = good.filter((f) => f.jerks);
    console.log(what.padEnd(10), `${all.length} good, ${good.length} with a full cog that is nearly right, of ${new Set(good.map((f) => f.idea)).size} ideas; ${differ(good, 2)} properly different at two to an idea, ${differ(good, 99)} at any; ${both.length} where the stamp can be made to jerk as well, ${differ(both, 2)} and ${differ(both, 99)} of them different`);
  }
}

const [a, b, c, d, e] = process.argv.slice(2);
if (a === 'count') count(b);
else writeFileSync(`${e}/${a}-${b}-${c}.json`, JSON.stringify(search(a === 'two' ? 2 : 1, b as 'none', Number(c), Number(d))));
