// Chooses the levels whose machine stands beside the plate (`plans/full.md`) out of what `stamp-search.ts` found and left in `<folder>/whole` and `<folder>/open`:
// each solved one way, run and spoilt by whole wheels alone, laid out in the middle of its plate, and no two more than half alike.
// `npx tsx plans/rough/beside-choose.ts <folder>` lists them, few pieces first, and writes `<folder>/kept.json`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { alike, finished } from '../../scripts/alike';
import { luck, needless } from '../../scripts/levels';
import { answers } from '../../src/solve';
import { allWheels } from '../../src/train';
import { readLevel, ROOM_H, ROOM_W } from '../../src/level';
import { stopping } from '../../src/chapters/stopping';
import { beside } from '../../src/chapters/making';
import file from '../../src/answers.json';
const F = `${process.argv[2]}/`;
const had = stopping.filter((l) => (file as any)[l.id]).map((l) => finished(l, (file as any)[l.id][0]));
const all = ['whole', 'open'].flatMap((d) => readdirSync(F + d).flatMap((f) => { const x = JSON.parse(readFileSync(F + d + '/' + f, 'utf8')); return (Array.isArray(x) ? x : []) as any[]; })).filter((f) => f.level.dials.length === 1);
const loop = (l: any) => (l.chains ? (l.crossed ? 'belt' : 'chain') : 'none');
const ready = all.flatMap((c) => {
  const { want, beat, tier, size, hole } = c.level.dials[0]; let rig: any; try { rig = beside('hen')([hole, want.n, want.d, tier, size] as any, beat.n); } catch { return []; }
  const on = allWheels(c.level, c.answer), box = [0, 1].map((i) => [Math.min(...on.map((p: any) => c.level.holes[p.hole][i] - p.size)), Math.max(...on.map((p: any) => c.level.holes[p.hole][i] + p.size))]), mid = box.map(([a, b]) => (a + b) / 2);
  const tries: any[] = []; for (let dx = -1; dx <= 1; dx += 0.5) for (let dy = -1; dy <= 1; dy += 0.5) tries.push([mid[0] + dx, mid[1] + dy]); tries.sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]));
  for (const middle of tries) try { const level = readLevel({ ...c.level, middle, rig: { ...rig, at: undefined } }); return [{ ...c, level, reach: ((box[0][1] - box[0][0]) * (box[1][1] - box[1][0])) / (ROOM_W * ROOM_H), look: finished(level, c.answer) }]; } catch (e) { if (process.env.WHY) console.log(String(e)); }
  return [];
});
console.log(all.length, 'found', ready.length, 'with room on an easel');
const ok = (r: any) => { const a = answers(r.level); return a.length === 1 && !needless(r.level).length && (!r.level.chains || !answers({ ...r.level, chains: 0 }).length); };
const kept: any[] = []; const few = (r: any) => Math.max(4, r.answer.length); ready.sort((a, b) => few(a) - few(b) || (few(a) === 4 ? a.answer.length - b.answer.length : 0) || b.reach + b.score / 60 - a.reach - a.score / 60);
for (const r of ready) if (kept.filter((k) => k.idea === r.idea).length < 4 && [...had, ...kept.map((k) => k.look)].every((k) => alike(r.look, k, true, 0.5) <= 0.5) && ok(r)) { const l = r.level.dials[0]; kept.push({ ...r, n: r.answer.length, loop: loop(r.level), want: `${l.want.n}/${l.want.d}@${l.beat.n}`, odds: luck(r.level) }); }
kept.sort((a, b) => a.n - b.n || a.loop.localeCompare(b.loop) || b.reach - a.reach);
kept.forEach((k, i) => console.log(i, k.n, k.loop, k.want, 'reach', k.reach.toFixed(2), 'odds', k.odds.toFixed(3), 'holes', k.level.holes.length, 'spare', k.level.tray.sizes.length + 1 + k.level.chains - k.n, 'wrong', k.wrong, k.idea));
writeFileSync(F + 'kept.json', JSON.stringify(kept.map(({ look, ...k }) => k)));
