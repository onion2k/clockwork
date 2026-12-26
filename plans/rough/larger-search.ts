// Lays a level with a small toy out afresh, so that there is room for a larger one: the same tray, the same speeds asked for,
// as many answers with as few wheels, and as hard to come on by luck. `npx tsx plans/rough/larger-search.ts <level> <seed> <secs> [least room] [build | free]`
import { readLevel, type Level, type Point, type TrainsPlan } from '../../src/level';
import { LEVELS } from '../../src/levels';
import { seeded } from '../../src/random';
import { answers } from '../../src/solve';
import { amiss } from '../../src/seat';
import { seen, stand } from '../../src/stand';
import { allWheels, chainsOf, ROOM_H, ROOM_W, stands, wheelsOf } from '../../src/train';
import { PLATE, UNIT } from '../../src/view';
import { faults, idle, luck } from '../../scripts/levels';
import odds from '../../scripts/levels-baseline.json';
import saved from '../../src/answers.json';

const [id, seed, secs, least = '16', change = ''] = process.argv.slice(2),
  was = LEVELS.find((l) => l.id === id)!,
  random = seeded(Number(seed)),
  until = Date.now() + Number(secs) * 1000,
  old = (saved as any)[id] as any[][],
  easy = (odds as any)[id] as number,
  fewest = wheelsOf(old[0]).length,
  chained = old.every((a) => chainsOf(a).length),
  tiers = new Set(wheelsOf(old[0]).map((p) => p.tier)).size;
const pick = <T,>(a: readonly T[]) => a[Math.floor(random() * a.length)],
  STEPS: Point[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const wrongs = (level: Level, most?: number) => {
  const speeds = new Set<string>();
  const got = answers(level, most, (t) => speeds.add(level.dials.map(({ hole }) => (t[hole] ? `${t[hole]!.n}/${t[hole]!.d}` : '0')).join(' ')));
  return { got, speeds: speeds.size };
};
const before = wrongs(was).speeds, why: Record<string, number> = {}, tried = new Set<string>(), found: any[] = [];
const no = (w: string) => void (why[w] = (why[w] ?? 0) + 1);
/** What turns what in the train that solves it now: from which hole to which, and how far, or nought for a chain, which may be any length. */
const on = allWheels(was, old[0]),
  joins: [number, number, number][] = on.flatMap((p, i) =>
    on.slice(i + 1).flatMap((q): [number, number, number][] => {
      const [[x, y], [u, v]] = [was.holes[p.hole], was.holes[q.hole]];
      return p.tier === q.tier && p.hole !== q.hole && Math.hypot(x - u, y - v) === p.size + q.size ? [[p.hole, q.hole, p.size + q.size]] : [];
    }),
  );
for (const { from, to } of chainsOf(old[0])) joins.push([from, to, 0]);
const SLANTS: Point[] = [3, -3].flatMap((x) => [4, -4].flatMap((y): Point[] => [[x, y], [y, x]]));
/**
 * How large what is on a plate can be, and the level with it so: a toy finds its own place, and two trains are put where
 * there is the most room, turned about in steps of a sixteenth, as large as nothing is wrong with.
 */
function largest(level: Level): { level: Level; r: number } | null {
  if (!level.rig) {
    const at = stand(level);
    return at && { level, r: at.r };
  }
  const { red, blue, scale } = was.rig as TrainsPlan,
    ats = [...red, ...blue].map((w) => w.at),
    mid: Point = [(red.at(-1)!.at[0] + blue.at(-1)!.at[0]) / 2, (red.at(-1)!.at[1] + blue.at(-1)!.at[1]) / 2],
    room = seen(level);
  for (let tries = 0, k = room.widest(); tries < 6; tries++, k = room.widest()) {
    const [x, y] = room.at(k),
      at: Point = [level.middle[0] + (x - PLATE.x) / UNIT, level.middle[1] + (y - PLATE.y) / UNIT],
      free = room.free[k];
    if (free < 13) return null;
    for (const size of [1, 0.95, 0.9, 0.85, 0.8])
      for (let turn = 0; turn < 32; turn++) {
        const a = (turn % 16) * (Math.PI / 8), c = (Math.cos(a) * size) / scale, q = (Math.sin(a) * size) / scale;
        const moved = ats.map(([u, v]): Point => {
          const [dx, dy] = [(u - mid[0]) * (turn < 16 ? 1 : -1), v - mid[1]];
          return [+(at[0] + dx * c - dy * q).toFixed(2), +(at[1] + dx * q + dy * c).toFixed(2)];
        });
        const rig = { ...was.rig!, scale: size, red: red.map((w, i) => ({ ...w, at: moved[i] })), blue: blue.map((w, i) => ({ ...w, at: moved[red.length + i] })) };
        try {
          const tried = readLevel({ ...level, rig } as never);
          if (!amiss(tried).length) return { level: tried, r: size * 18 };
        } catch { continue; }
      }
    for (let i = 0; i < room.free.length; i++) if (Math.hypot(room.at(i)[0] - x, room.at(i)[1] - y) < 6) room.free[i] = -Infinity;
  }
  return null;
}
/**
 * Another train altogether, of the same tray: as many wheels as the best answer has, put on one after another, each in the
 * teeth of one that is there, on the shaft of one, or at the other end of the chain, with the dials' own at the ends of it.
 * What comes back is where the holes are, or nothing where the dials do not go as they should.
 */
function built(sizes: readonly number[] | null): Point[] | null {
  type On = { hole: number; tier: number; size: number };
  const bag = sizes ? [...sizes] : wheelsOf(old[0]).map(() => pick([1, 1, 2, 2, 3] as const)),
    at: Point[] = [[0, 0]], turn = [1], there: On[] = [{ hole: 0, tier: 0, size: 1 }];
  let chain = chained;
  const beside = (from: On, size: number, linked: boolean): Point => {
    const far = linked ? pick([4, 5, 5, 6, 6, 7, 8]) : from.size + size,
      [dx, dy] = far === 5 && random() < 0.35 ? pick(SLANTS) : pick(STEPS).map((v) => v * far),
      [x, y] = at[from.hole];
    turn.push((turn[from.hole] * from.size * (linked ? 1 : -1)) / size);
    return [x + dx, y + dy];
  };
  const mids: number[] = [];
  for (let k = 0; k < fewest; k++) {
    const size = bag.splice(Math.floor(random() * bag.length), 1)[0],
      single = mids.filter((h) => there.filter((o) => o.hole === h).length === 1);
    if (single.length && random() < 0.4) {
      const hole = pick(single);
      there.push({ hole, tier: 1 - there.find((o) => o.hole === hole)!.tier, size });
      continue;
    }
    const from = pick(there), linked = chain && random() < 0.3;
    if (linked) chain = false;
    at.push(beside(from, size, linked));
    mids.push(at.length - 1);
    there.push({ hole: at.length - 1, tier: from.tier, size });
  }
  const ends: Point[] = [];
  for (const { want, tier, size } of was.dials) {
    const could = there.flatMap((from) => [false, true].filter((l) => !l || chain).map((linked) => ({ from, linked })))
      .filter(({ from, linked }) => from.tier === tier && Math.abs((turn[from.hole] * from.size * (linked ? 1 : -1)) / size - want.n / want.d) < 1e-9);
    if (!could.length) return null;
    const { from, linked } = pick(could);
    if (linked) chain = false;
    ends.push(beside(from, size, linked));
    turn.pop();
  }
  if (chain || at.length + ends.length > was.holes.length) return null;
  return [at[0], ...ends, ...at.slice(1)];
}
let n = 0,
  widest = 0;
while (Date.now() < until) {
  n++;
  // the last to be tried, where the parts there are allow of nothing: as many of them, and of other sizes
  const tray = (change === 'free' && was.tray.kind === 'parts'
    ? { kind: 'parts', sizes: was.tray.sizes.map(() => pick([1, 1, 1, 2, 2, 3] as const)).sort() }
    : was.tray) as Level['tray'];
  let put: (Point | undefined)[] = was.holes.map(() => undefined);
  if (change) {
    const found = built(tray.kind === 'parts' ? tray.sizes : null);
    if (!found) continue;
    put = put.map((_, i) => found[i]);
  } else {
    // the train that solves it is bent another way at each wheel, with every wheel in the teeth it was in, so that it
    // solves it still; and the holes that are there to mislead go a whole wheel or two off another
    put[0] = [0, 0];
    for (let again = true; again; ) {
      again = false;
      for (const [a, b, long] of joins) {
        if (!put[a] === !put[b]) continue;
        const [from, to] = put[a] ? [a, b] : [b, a],
          [x, y] = put[from]!,
          far = long || pick([4, 5, 6, 7]),
          [dx, dy] = far === 5 && random() < 0.35 ? pick(SLANTS) : pick(STEPS).map((v) => v * far);
        put[to] = [x + dx, y + dy];
        again = true;
      }
    }
  }
  const holes: Point[] = [];
  put.forEach((p, i) => {
    const near = put.filter((q) => q);
    while (!p) {
      const [x, y] = pick(near)!, [dx, dy] = pick(STEPS), k = pick([2, 2, 3, 3, 4, 4, 5, 6]);
      p = [x + dx * k, y + dy * k];
    }
    holes[i] = p;
  });
  if (holes.some(([x, y], i) => holes.some(([u, v], j) => j < i && Math.hypot(x - u, y - v) < 2))) continue;
  const own = (i: number) => (i === 0 ? 1 : (was.dials.find((d) => d.hole === i)?.size ?? 1)),
    span = (k: 0 | 1) => [Math.min(...holes.map((p, i) => p[k] - own(i))), Math.max(...holes.map((p, i) => p[k] + own(i)))];
  const [[x0, x1], [y0, y1]] = [span(0), span(1)];
  if (x1 - x0 > ROOM_W || y1 - y0 > ROOM_H) continue;
  const key = JSON.stringify([tray, holes.map(([x, y]) => [x - holes[0][0], y - holes[0][1]])]);
  if (tried.has(key)) continue;
  tried.add(key);
  const [cx, cy] = [Math.round(x0 + x1) / 2, Math.round(y0 + y1) / 2];
  let best: { level: Level; r: number } | null = null;
  if (was.rig) {
    // the trains take longer to find a place for than the answers do to count
    try {
      const bare = { ...readLevel({ ...was, tray, holes, middle: [cx, cy], rig: null, toy: 'bell' } as never), toy: null, rig: was.rig };
      if (stands(bare)) { no('stands'); continue; }
      if (answers(bare, fewest - 1).length) { no('fewest first'); continue; }
      const many = answers(bare).length;
      if (many !== old.length) { no(`${many} answers first`); continue; }
      if (Math.max(...seen(bare).free) < 14) { no('no room'); continue; }
    } catch { continue; }
  }
  // the plate may lie a little to one side of them, for the room
  for (const dx of [0, -0.5, 0.5, -1, 1]) for (const dy of [0, -1, 1, -2, 2]) {
    // one that is nowhere near is not looked at any longer
    if ((dx || dy) && !(best && best.r > 0.7 * Number(least))) break;
    let level: Level;
    try { level = readLevel({ ...was, tray, holes, middle: [cx + dx, cy + dy], ...(was.rig ? { rig: null, toy: 'bell' } : {}) } as never); } catch { continue; }
    if (stands(level)) continue;
    if (was.rig) level = { ...level, toy: null, rig: was.rig };
    const at = largest(level);
    if (at && at.r > (best?.r ?? 0) + 0.2) best = at;
  }
  widest = Math.max(widest, best?.r ?? 0);
  if (!best || best.r < Number(least)) { no('room'); continue; }
  const { level, r } = best;
  if (idle([level]).length) { no('idle'); continue; }
  if (answers(level, fewest - 1).length) { no('fewest'); continue; }
  const { got, speeds } = wrongs(level);
  if (was.tray.kind === 'budget' ? got.length > old.length + 2 || !got.length : got.length !== old.length) { no(got.length ? 'answers' : 'none'); continue; }
  if (wheelsOf(got[0]).length !== fewest) { no('fewest'); continue; }
  if (chained && got.some((a) => !chainsOf(a).length)) { no('no chain'); continue; }
  if (new Set(wheelsOf(got[0]).map((p) => p.tier)).size < tiers) { no('tiers'); continue; }
  if (speeds < before * 0.6) { no('few wrong'); continue; }
  const share = luck(level, 1500);
  if (share > easy * 1.6 + 0.004 || share < easy * 0.5 - 0.004) { no('luck'); continue; }
  const bad = faults([level], [{ answers: got, random: share }]);
  if (bad.length) { no(bad[0].replace(/[-\d.]+/g, '#').slice(0, 70)); continue; }
  // what it covers when it is done, so that a puzzle is not all in one corner
  const w = allWheels(level, got[0]).map((p) => [...level.holes[p.hole], p.size]);
  const box = ((Math.max(...w.map((p) => p[0] + p[2])) - Math.min(...w.map((p) => p[0] - p[2]))) * (Math.max(...w.map((p) => p[1] + p[2])) - Math.min(...w.map((p) => p[1] - p[2])))) / (ROOM_W * ROOM_H);
  found.push({ worth: r / 18 + (got.length >= old.length ? 0.2 : 0) + 0.3 * box - Math.abs(share - easy) * 4 + 0.1 * Math.min(1.5, speeds / before), r: +r.toFixed(1), box: +box.toFixed(2), answers: got.length, ...(change === 'free' ? { tray: (tray as any).sizes } : {}), wrong: speeds, share, middle: level.middle, holes, ...(level.rig ? { rig: level.rig } : {}), answer: got[0].map((p: any) => ('hole' in p ? `${p.hole}.${p.tier}.${p.size}` : `c${p.tier}.${p.from}-${p.to}`)).join(' ') });
}
found.sort((a, b) => b.worth - a.worth);
for (const f of found.slice(0, 5)) console.log(id, JSON.stringify(f));
console.error(`${id} ${seed}: ${n} tried, ${found.length} good, the most room ${widest.toFixed(1)}; was ${was.rig ? `scale ${was.rig.scale}` : `r ${stand(was)?.r.toFixed(1)}`}, luck ${easy}, ${before} speeds, ${old.length} answers;`, Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${v} ${k}`).join(' | '));
