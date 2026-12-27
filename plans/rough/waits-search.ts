// Looks for plates where the spring waits: only the way the blue wheel turns is asked, one way in four at the most of reaching it is
// right, and the wrong ones are not told by how short they are or by what they leave in the tray (`plans/waits.md`).
// `npx tsx plans/rough/waits-search.ts <kind> <seed> <secs> <dir>` puts what it finds of one kind in <dir>/<kind><seed>.json, and
// `npx tsx plans/rough/waits-search.ts choose <dir>` chooses five of all that is there and writes src/trial/spring.json.
// The five there are came of chainOther 1, beltSame 2, beltShort 4 and beltOther 1 at 35 to 40 seconds each, and of a chainSame that an
// earlier form of this found. It goes by the clock, so that another machine, or this one when it is busy, may find others.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { inRoom, readLevel, type Level, type Point, type Size } from '../../src/level';
import { LEVELS } from '../../src/levels';
import { seeded } from '../../src/random';
import { answers } from '../../src/solve';
import { chainsOf, fits, isChain, meshes, solved, speeds, stands, wheelsOf, type Piece } from '../../src/train';
import { alike, finished } from '../../scripts/alike';
import { carriers, playing, signature, type Carrier } from '../../scripts/maker';
import { entryOf } from '../../scripts/trial';
import { ways } from '../../scripts/ways';

/** What is asked of each of the five, in their order: the loop, which way the blue wheel is to go and its tier, whether the shortest way there is the right one, and how many pieces. */
const KINDS = {
  chainOther: { crossed: false, sign: -1, tier: 1, short: false, least: 3, most: 5 },
  beltSame: { crossed: true, sign: 1, tier: 0, short: false, least: 3, most: 5 },
  chainSame: { crossed: false, sign: 1, tier: 1, short: false, least: 4, most: 5 },
  beltShort: { crossed: true, sign: 1, tier: 1, short: true, least: 3, most: 5 },
  beltOther: { crossed: true, sign: -1, tier: 1, short: false, least: 4, most: 6 },
} as const;
type Kind = keyof typeof KINDS;

interface Plate {
  holes: Point[];
  sizes: Size[];
  size: 1 | 2;
}
interface Found {
  level: Level;
  answer: Piece[];
  ways: number;
  /** How many wrong ways take as many pieces as the right one, or more. */
  full: number;
  len: number;
  score: number;
  blind: number;
  on: Carrier[];
}

const read = (file: string): any => JSON.parse(readFileSync(file, 'utf8'));
/** Every level there is or has been tried, as it looks when it is done. */
const played = [
  ...['scripts/trial-first.json', 'scripts/trial-second.json', 'src/trial/levels.json'].flatMap((file) =>
    read(file).steps.flatMap(({ levels }: any) => levels.map((l: any) => finished(readLevel({ name: 'x', ...l }), l.answers[0]))),
  ),
  ...LEVELS.map((l) => finished(l, answers(l)[0])),
];

/** All that would go on this plate next. */
function next(level: Level, on: Piece[]): Piece[] {
  const left = level.tray.kind === 'parts' ? [...level.tray.sizes] : [];
  for (const { size } of wheelsOf(on)) left.splice(left.indexOf(size), 1);
  const out: Piece[] = [...new Set(left)].flatMap((size) =>
    level.holes.flatMap((_, hole) => ([0, 1] as const).map((tier) => ({ hole, tier, size }))),
  );
  if (!chainsOf(on).length)
    level.holes.forEach((_, from) => {
      for (let to = from + 1; to < level.holes.length; to++) for (const tier of [0, 1] as const) out.push({ tier, from, to });
    });
  return out.filter((p) => !fits(level, on, p));
}

/** Of the times that anything put on anywhere first comes to turn the blue wheel, how often it is right. */
function blind(level: Level, tries: number): number {
  const random = seeded(7);
  let ran = 0,
    right = 0;
  for (let i = 0; i < tries * 20 && ran < tries; i++) {
    const on: Piece[] = [];
    for (;;) {
      const can = next(level, on);
      if (!can.length) break;
      on.push(can[Math.floor(random() * can.length)]);
      const turning = speeds(level, on);
      if (turning === 'locked') break;
      if (!turning[1]) continue;
      ran++;
      if (solved(level, on)) right++;
      break;
    }
  }
  return ran ? right / ran : 1;
}

/** Works from one plate to the next, mostly to a better one, and keeps each that is all that is asked. */
function search(kind: Kind, seed: number, secs: number): Found[] {
  const want = KINDS[kind],
    random = seeded(seed),
    until = Date.now() + secs * 1000,
    seen = new Set<string>(),
    out: Omit<Found, 'on' | 'blind'>[] = [];
  const any = (n: number) => Math.floor(random() * n),
    pick = <T,>(a: readonly T[]) => a[any(a.length)],
    STEPS = [2, 3, 4].flatMap((d): Point[] => [[d, 0], [-d, 0], [0, d], [0, -d]]);
  const beside = (holes: Point[]): Point => {
    const [x, y] = pick(holes),
      [dx, dy] = random() < 0.9 ? pick(STEPS) : [any(7) - 3, any(7) - 3];
    return [x + dx, y + dy];
  };
  const good = (holes: Point[]) =>
    holes.every(([x, y], i) => x >= 0 && y >= 0 && x <= 6 && y <= 8 && holes.every(([u, v], j) => j <= i || Math.hypot(x - u, y - v) >= 2));
  const begin = (): Plate => {
    for (;;) {
      const holes: Point[] = [[any(7), any(9)]];
      for (let k = 0; k < 80 && holes.length < 7; k++) {
        const p = beside(holes);
        if (good([...holes, p])) holes.push(p);
      }
      const size = random() < 0.7 ? 1 : 2;
      if (holes.length === 7) return { holes: holes.sort(() => random() - 0.5), sizes: Array.from({ length: 4 }, () => (random() < 0.65 ? 1 : 2)), size };
    }
  };
  const change = ({ holes: h, sizes: s, size }: Plate): Plate | null => {
    const holes = [...h],
      sizes = [...s],
      what = random();
    if (what < 0.45) holes[any(holes.length)] = beside(holes);
    else if (what < 0.6) holes.push(beside(holes));
    else if (what < 0.72) holes.splice(2 + any(holes.length - 2), 1);
    else if (what < 0.82) sizes.push(pick([1, 1, 2] as const));
    else if (what < 0.9) sizes.splice(any(sizes.length), 1);
    else if (what < 0.97) sizes[any(sizes.length)] = pick([1, 2] as const);
    else size = size === 1 ? 2 : 1;
    if (holes.length < 5 || holes.length > 9 || sizes.length < 2 || sizes.length > 5 || !good(holes)) return null;
    return { holes, sizes: sizes.sort(), size };
  };
  /** How far a plate is from what is asked, and the plate as a level where that is nothing. */
  const off = ({ holes, sizes, size }: Plate): [number, Omit<Found, 'on' | 'blind' | 'answer'>?] => {
    const [xs, ys] = [0, 1].map((k) => holes.map((p) => p[k])),
      [lx, ly] = [Math.min(...xs), Math.min(...ys)],
      [w, h] = [Math.max(...xs) - lx, Math.max(...ys) - ly];
    let level: Level;
    try {
      level = readLevel({
        id: 'waits', name: 'Waits', holes: holes.map(([x, y]) => [x - lx, y - ly]), middle: [w / 2, h / 2],
        dials: [{ hole: 1, want: { n: want.sign, d: size }, tier: want.tier, size }],
        tray: { kind: 'parts', sizes }, chains: 1, crossed: want.crossed, rusted: [], waits: true, toy: 'bell', rig: null,
      });
    } catch {
      return [99];
    }
    if (stands(level) || level.holes.some((p) => !inRoom(level.middle, p, 1)) || !inRoom(level.middle, level.holes[1], size)) return [99];
    const all = ways(level),
      right = all.filter((x) => x.right),
      wrong = all.filter((x) => !x.right);
    if (!right.length || !wrong.length || all.length > 200) return [30];
    const odd = all.filter(({ turns }) => {
      return Math.abs(turns.n) !== 1 || turns.d !== size;
    }).length;
    const len = Math.min(...right.map((x) => x.on.length)),
      least = Math.min(...wrong.map((x) => x.on.length)),
      full = wrong.filter((x) => x.on.length >= len).length,
      used = new Set([0, 1, ...all.flatMap((x) => wheelsOf(x.on).map((p) => p.hole))]).size;
    const sum =
      2 * (right.length - 1) + 2 * Math.min(1, odd) + 0.3 * odd + Math.max(0, 5 - all.length) +
      2 * Math.max(0, want.least - len, len - want.most) + 2 * Math.max(0, want.short ? len - least : least - len + 1) +
      1.5 * (holes.length - used) + Math.max(0, 2 - full) + 0.7 * Math.max(0, 5 - h) + 0.7 * Math.max(0, 4 - w);
    const large = sizes.filter((s) => s === 2).length + size - 1,
      score = Math.min(6, full) + 1.5 * Math.min(2, large) + 0.3 * Math.min(12, all.length) + new Set(wrong.map((x) => x.on.length)).size;
    return sum ? [sum] : [0, { level, ways: all.length, full, len, score }];
  };
  while (Date.now() < until) {
    let at = begin(),
      [now] = off(at);
    for (let k = 0; k < 900 && Date.now() < until; k++) {
      const to = change(at);
      if (!to) continue;
      const [far, found] = off(to);
      if (far <= now || random() < Math.exp((now - far) / (1.6 * (1 - k / 900) + 0.15))) [at, now] = [to, far];
      if (!found) continue;
      const all = answers(found.level);
      if (all.length !== 1 || seen.has(signature(found.level, all[0]))) continue;
      seen.add(signature(found.level, all[0]));
      out.push({ ...found, answer: all[0] });
    }
  }
  // what takes the time is standing a machine on one, so the likeliest are tried first
  const fresh = out
    .filter((f) => !played.some((p) => alike(finished(f.level, f.answer), p, true, 0.5) > 0.5))
    .map((f) => ({ ...f, blind: blind(f.level, 120) }))
    .sort((a, b) => b.score - 12 * b.blind - a.score + 12 * a.blind);
  const kept: Found[] = [],
    stop = Date.now() + 25_000;
  for (const f of fresh) {
    if (Date.now() > stop || kept.length >= 30) break;
    const on = carriers(f.level, f.answer).filter((c) => c.with.rig);
    if (on.length) kept.push({ ...f, on });
  }
  console.log(`${kind} ${seed}: ${out.length} found, ${fresh.length} unlike any there has been, ${kept.length} with a machine`);
  return kept;
}

/** The way from the spring's wheel to the blue one: by teeth, up or down a shaft, or by the loop. */
function route(level: Level, answer: readonly Piece[]): string {
  const [loop] = chainsOf(answer),
    left = [...wheelsOf(answer), level.dials[0]];
  let at = { hole: 0, tier: 0, size: 1 } as (typeof left)[number],
    out = '';
  const looped = (p: typeof at) => loop && p.tier === at.tier && loop.tier === p.tier && Math.min(p.hole, at.hole) === loop.from && Math.max(p.hole, at.hole) === loop.to;
  while (left.length) {
    const i = left.findIndex((p) => p.hole === at.hole || looped(p) || meshes(level, at, p)),
      p = left[i];
    out += p.hole === at.hole ? 'S' : looped(p) ? 'L' : 'T';
    left.splice(i, 1);
    at = p;
  }
  return out;
}

/** The best five, one of each kind, by five different ways, with five different machines, and none of them like another. */
async function choose(dir: string) {
  const pools = (Object.keys(KINDS) as Kind[]).map((kind) =>
    readdirSync(dir)
      .filter((f) => f.startsWith(kind))
      .sort()
      .flatMap((f) => read(`${dir}/${f}`) as Found[])
      .map((f) => {
        const share = blind(f.level, 300),
          spare = (f.level.tray as any).sizes.length - wheelsOf(f.answer).length,
          large = wheelsOf(f.answer).filter((p) => p.size > 1).length + f.level.dials[0].size - 1;
        return {
          ...f, share, things: finished(f.level, f.answer), route: route(f.level, f.answer),
          worth: f.score - spare - 30 * share + 0.5 * (f.level.holes.length - 6) + 2.5 * Math.min(2, large) - 1.5 * Math.max(0, spare - 1),
        };
      })
      .sort((a, b) => b.worth - a.worth)
      .slice(0, 30),
  );
  type Option = (typeof pools)[number][number] & { with?: Carrier['with'] };
  let best: Option[] = [],
    most = -Infinity;
  const go = (got: Option[], worth: number) => {
    // not where the best of each that is left would come to no more than there is
    if (worth + pools.slice(got.length).reduce((sum, [f]) => sum + f.worth, 0) <= most) return;
    if (got.length === pools.length) {
      if (worth > most) [best, most] = [got, worth];
      return;
    }
    for (const f of pools[got.length]) {
      if (got.some((g) => g.route === f.route || alike(g.things, f.things, true, 0.5) > 0.5)) continue;
      for (const c of f.on)
        if (!got.some((g) => g.with!.rig!.kind === c.with.rig!.kind)) go([...got, { ...f, with: c.with }], worth + f.worth);
    }
  };
  go([], 0);
  const levels = best.map((f) => {
    const level = { ...f.level, ...f.with!, name: 'Waits', tells: '' };
    console.log(f.with!.rig!.kind.padEnd(8), f.route.padEnd(5), `${f.ways} ways, ${f.full} wrong as full, ${f.len} pieces, blind ${f.share.toFixed(2)}`);
    return { ...entryOf({ level, answers: [f.answer], off: playing(level, { plays: 300, seed: 1 }).takeBacks } as any), waits: true };
  });
  if (levels.length < 5) throw new Error('there are not five');
  const file = { steps: [{ name: 'The spring waits', levels }] };
  writeFileSync('src/trial/spring.json', await format(JSON.stringify(file), { parser: 'json', printWidth: 120 }));
}

const [what, ...rest] = process.argv.slice(2);
if (what === 'choose') await choose(rest[0]);
else writeFileSync(`${rest[2]}/${what}${rest[0]}.json`, JSON.stringify(search(what as Kind, Number(rest[0]), Number(rest[1]))));
