// Puts the made levels that Chris liked into the game (`plans/liked.md`): gives each its machine, orders them, names them and writes the five
// chapters, src/chapters/{small,steady,fiddly,evenings,midnight}.ts. Run once:
//   npx esbuild plans/rough/liked.ts --bundle --platform=node --format=esm --external:prettier --outfile=node_modules/.cache/scripts/liked.mjs
//   node node_modules/.cache/scripts/liked.mjs [--write]
// Without --write it says what it would do. Then `npm run levels -- --update`, for the answers and the odds of luck.
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { readLevel, type Level } from '../../src/level';
import { LEVELS } from '../../src/levels';
import { PAINT } from '../../src/craft';
import { Dressing } from '../../src/dressing';
import type { Pool } from '../../src/pool';
import { seeded } from '../../src/random';
import { Rig } from '../../src/rig';
import { stand } from '../../src/stand';
import { Toy } from '../../src/toy';
import { Toys } from '../../src/toys';
import { TILT } from '../../src/view';
import { PLATE_THICK, TOY_ASLANT, toyScale, WIDE } from '../../src/well';
import { Works } from '../../src/works';
import type { MadeLevel, TrialFile } from '../../src/trial/content';
import { alike, finished } from '../../scripts/alike';
import { work } from '../../scripts/levels';
import { carriers, written } from '../../scripts/maker';
import { NAMES } from './liked-names';

/** Those that were tapped Good and not Seen it before, the quickest first, in the steps they fall in. Two of the 65 are the game's already. */
const STEPS: string[][] = [
  ['t-1d7ddab6', 't-7d82b60d', 't-863110aa', 't-f7bddfe9', 't-8cc95b96', 't-e8cf0dc9', 't-258d9df7', 't-0c4d8724', 't-c18491ad', 't-8818d9a6', 't-ecca8ffc', 't-dcaddc3e', 't-04b3767a'],
  ['t-ed984b75', 't-ff891a8d', 't-63c2e0a8', 't-5be11fb6', 't-2269d980', 't-f27587ab', 't-1a017928', 't-482447e2', 't-7a67a424', 't-f2ee3e27', 't-56fc6545', 't-7c926dbd', 't-360a580d'],
  ['t-9ae505ad', 't-321b3663', 't-20aab808', 't-329c4b09', 't-1a1c3f0f', 't-62fef61b', 't-d9bd5c17', 't-e09b0a26', 't-c836eed7', 't-e537371a', 't-e75b325b', 't-7366622d', 't-48a3d271'],
  ['t-6e8b5a46', 't-d7e973cf', 't-a726cf77', 't-5fdf796c', 't-bddbbb60', 't-eb933112', 't-84b80ae0', 't-ca1fc844', 't-cc6aab2b', 't-a88ae0de', 't-b48d787e', 't-0dff859f'],
  ['t-19991d7d', 't-ccc5b59c', 't-18f45763', 't-b97c1fce', 't-a0b2d8b5', 't-36c7e4b1', 't-973f1d5b', 't-f9a26fd2', 't-2a6c8220', 't-3d76390c', 't-cf19341d', 't-6dc642bb'],
];
const CHAPTERS = [
  ['small', 'the quickest there were'],
  ['steady', 'a little more to them'],
  ['fiddly', 'neither quick nor slow'],
  ['evenings', 'some time to each'],
  ['midnight', 'the longest there were'],
] as const;
/** The most levels any one thing is on, the game's own among them. */
const MOST = 6;
/** What drives nothing but its own hand, which any plate with the room can have. */
const TOYS = ['planets', 'butterfly', 'train', 'bell', 'pump', 'fish', 'carousel', 'music box', 'fan', 'owl', 'ship', 'lighthouse'] as const;

const read = (file: string) => (JSON.parse(readFileSync(file, 'utf8')) as TrialFile).steps.flatMap(({ levels }) => levels);
const made = new Map([...read('scripts/trial-first.json'), ...read('scripts/trial-second.json')].map((m) => [m.id, m]));
const what = (l: { toy: unknown; rig: { kind: string } | null }) => (l.rig?.kind ?? l.toy) as string;
const own = LEVELS.filter((l) => !Object.values(NAMES).includes(l.name));

const all = STEPS.flatMap((ids, step) =>
  ids.map((id) => {
    const m = made.get(id) as MadeLevel,
      level = readLevel({ ...m, name: id }),
      on = new Map<string, Partial<Level>>();
    for (const { with: w } of carriers(level, m.answers[0]))
      for (const kind of w.rig ? [w.rig.kind] : TOYS) on.set(kind, w.rig ? { ...w } : { ...w, toy: kind as Level['toy'] });
    on.set(what(level), {});
    return { id, step, level, answer: m.answers[0], on, done: finished(level, m.answers[0]), luck: work(level).random };
  }),
);

const dressing = new Dressing(),
  toys = new Toys(),
  still = new Rig();
/** The toy with its dials so far round, as the tests of the toys have it. */
const toyOf = (level: Level, over: number, lit: boolean) => {
  const toy = new Toy();
  toy.opened(level);
  toy.step(level.dials.map((_, i) => ({ hand: over * (i ? -1.7 : 1) })), lit ? 9 : -1);
  return toy;
};
/**
 * What is wrong with a toy where it would stand on this level, by what `test/toybox.test.ts` and `test/dressing.test.ts` ask of
 * the game's own: a lamp behind the cut edge of the plate, something out past its well, or more triangles than a phone is to draw.
 */
function wrong(level: Level): string | null {
  const at = stand(level);
  if (!at) return 'no room';
  const k = toyScale(at.r);
  const points = (pools: readonly Pool[], each: (x: number, y: number, z: number) => void) => {
    for (const { mesh, matrices, count } of pools)
      for (let n = 0; n < count; n++) {
        const m = matrices.subarray(n * 16, n * 16 + 16),
          p = mesh.positions;
        for (let i = 0; i < p.length; i += 3) {
          const to = (a: number) => m[a] * p[i] + m[4 + a] * p[i + 1] + m[8 + a] * p[i + 2] + m[12 + a];
          each((to(0) - at.x) / k, (to(1) - at.y) / k, to(2) / k + WIDE);
        }
      }
  };
  const { pools } = toys.still(level, at),
    [, ...moving] = toys.pools;
  let far = 0,
    cut = 0;
  const reach = (x: number, y: number) => void (far = Math.max(far, Math.hypot(x, y - TOY_ASLANT)));
  points(pools.slice(2, pools.length - (at.shafts.some((way) => way.length > 2) ? 2 : 1)), reach);
  for (let i = 0; i < 24; i++) {
    for (const pool of toys.pools) pool.count = 0;
    toys.write(toyOf(level, i * 0.37 - 2, true));
    points(moving, reach);
    points(toys.pools.filter((pool) => pool.finish === PAINT.lamp), (x, y, z) => {
      const under = WIDE - z - PLATE_THICK / k;
      if (under > 0) cut = Math.max(cut, Math.hypot(x, y - under * Math.tan(TILT)) - WIDE);
    });
  }
  if (cut > 0.099) return `${cut.toFixed(2)} of a lamp behind the edge`;
  if (far > WIDE + 1.199) return `${far.toFixed(1)} out`;
  // as rich as a plate gets, and with the longest number there is on its plaque, LXXXVIII, so that it is no matter where in the order it comes
  const round = dressing.still(level, 88, 132).pools;
  for (const pool of dressing.pools) pool.count = 0;
  still.opened(level);
  dressing.write(new Works(), toyOf(level, 7.3, true), still, 0, 0, 0);
  const drawn = [...round, ...dressing.pools].reduce((n, pool) => n + (pool.count * pool.mesh.indices.length) / 3, 0);
  return drawn > 68_800 ? `${Math.round(drawn)} triangles` : null;
}

/** Which each is to have: the fewest changed, by the cheapest way of sending each to a thing that has room for it yet. */
function share(): string[] {
  const kinds = [...new Set([...all.flatMap(({ on }) => [...on.keys()])])],
    room = new Map(kinds.map((k) => [k, MOST - own.filter((l) => what(l) === k).length])),
    has: (string | null)[] = all.map(() => null);
  const cost = (i: number, k: string) => (all[i].on.has(k) ? (k === what(all[i].level) ? 0 : 1) : Infinity);
  for (let i = 0; i < all.length; i++) {
    // one more each time, taking from the others what costs least to take: Bellman and Ford's way of it
    const dist = new Map<string, number>(),
      from = new Map<string, [number, string | null]>();
    for (const k of kinds) if (cost(i, k) < Infinity) (dist.set(k, cost(i, k)), from.set(k, [i, null]));
    for (let again = true; again; ) {
      again = false;
      has.forEach((k, j) => {
        if (k === null || !dist.has(k)) return;
        for (const to of kinds) {
          const d = dist.get(k)! - cost(j, k) + cost(j, to);
          if (d < (dist.get(to) ?? Infinity) - 1e-9) (dist.set(to, d), from.set(to, [j, k]), (again = true));
        }
      });
    }
    const free = kinds.filter((k) => dist.has(k) && has.filter((h) => h === k).length < room.get(k)!);
    let to: string | null = free.sort((a, b) => dist.get(a)! - dist.get(b)! || room.get(b)! - room.get(a)!)[0];
    if (!to) throw new Error(`nothing for ${all[i].id}`);
    while (to) {
      const [j, k] = from.get(to)!;
      has[j] = to;
      to = k;
    }
  }
  return has as string[];
}
console.error('dressing');
// by the name it will have, since that is what a plate is dressed by
const dressed = (i: number, k: string) => {
  const name = NAMES[all[i].id];
  return readLevel({ ...all[i].level, ...all[i].on.get(k), id: name.toLowerCase().replaceAll(' ', '-'), name });
};
const
  looked = new Map<string, string | null>();
/** Whether it may have it, looked at once. */
const may = (i: number, k: string) => {
  const key = `${i} ${k}`;
  if (!looked.has(key)) {
    looked.set(key, TOYS.includes(k as any) ? wrong(dressed(i, k)) : null);
    if (looked.get(key)) console.error(`  ${NAMES[all[i].id]} is not to have the ${k}: ${looked.get(key)}`);
  }
  return !looked.get(key);
};
let has = share();
for (;;) {
  const not = has.flatMap((k, i) => (may(i, k) ? [] : [i]));
  if (!not.length) break;
  for (const i of not) all[i].on.delete(has[i]);
  has = share();
}
// one that is changed can have any toy as well as any other: the one that is on fewest, and not in its own chapter if that can be
const theirs = (k: string) => own.filter((l) => what(l) === k).length + has.filter((h) => h === k).length,
  beside = (k: string, i: number) => has.filter((h, j) => h === k && j !== i && all[j].step === all[i].step).length;
all.forEach(({ level, on }, i) => {
  if (has[i] === what(level) || !TOYS.includes(has[i] as any)) return;
  has[i] = '';
  has[i] = [...TOYS].filter((k) => on.has(k) && theirs(k) < MOST).sort((a, b) => beside(a, i) - beside(b, i) || theirs(a) - theirs(b)).find((k) => may(i, k))!;
});
console.error('ordering');
const loop = (l: Level) => (l.crossed ? 'belt' : l.chains ? 'chain' : 'wheels') + (l.rusted.length ? ' rust' : '');

/** Which two of them are nearly one another. */
const near = all.map((a) => all.map((b) => a !== b && alike(a.done, b.done, true) > 0.8));

/** How far an order is from what is asked of it: no thing twice running, no loop three times, none near one it is nearly, easy first and hard last. */
function amiss(order: number[], before: number[]): number {
  const line = [...before.slice(-6), ...order];
  let n = 0;
  line.forEach((a, i) => {
    if (i && has[a] === has[line[i - 1]]) n += 100;
    if (i > 1 && has[a] === has[line[i - 2]]) n += 10;
    if (i && loop(all[a].level) === loop(all[line[i - 1]].level)) n += 3;
    for (let j = Math.max(0, i - 6); j < i; j++) if (near[a][line[j]]) n += 30;
  });
  if (all[order[0]].luck <= 0.15) n += 20 * (0.15 - all[order[0]].luck) + 2;
  if (all[order.at(-1)!].luck >= 0.02) n += 20 * all[order.at(-1)!].luck + 2;
  return n;
}
const random = seeded(4);
let last: number[] = [];
const orders = STEPS.map((_, step) => {
  let order = all.flatMap((a, i) => (a.step === step ? [i] : [])),
    least = amiss(order, last);
  for (let t = 0; t < 40000; t++) {
    const next = [...order],
      a = Math.floor(random() * next.length),
      b = Math.floor(random() * next.length);
    [next[a], next[b]] = [next[b], next[a]];
    const n = amiss(next, last);
    if (n <= least) (order = next), (least = n);
  }
  last = order;
  return { order, least };
});

const levels = orders.map(({ order }, step) =>
  order.map((i) => ({ i, level: dressed(i, has[i]) })),
);
levels.forEach((its, step) => {
  console.log(`${CHAPTERS[step][0]}: amiss ${orders[step].least.toFixed(1)}`);
  for (const { i, level } of its) {
    const { answer, luck } = all[i];
    console.log(
      `  ${level.name.padEnd(22)} ${all[i].id}  ${loop(level).padEnd(11)} ${String(answer.length).padStart(2)} on, ${level.dials.length} dial, ${what(level)}${what(level) === what(all[i].level) ? '' : ` (was ${what(all[i].level)})`}, luck ${(luck * 100).toFixed(1)}`,
    );
  }
});
const often = new Map<string, number>();
for (const l of [...own, ...levels.flatMap((its) => its.map(({ level }) => level))]) if (what(l)) often.set(what(l), (often.get(what(l)) ?? 0) + 1);
console.log([...often].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
console.log(`changed: ${all.filter((a, i) => has[i] !== what(a.level)).length}`);

if (process.argv.includes('--write'))
  for (const [step, [file, says]] of CHAPTERS.entries()) {
    const text = levels[step].map(({ level }) => written(level)).join('\n'),
      words = ['BELT', 'CHAIN', 'chain(', 'level(', 'parts(', 'rust(', 'stage(', 'teeth('].filter((w) => text.includes(w)).map((w) => w.replace('(', ''));
    const source = `/** Of the levels that a script made and Chris liked, ${says}: nothing new, and all there is in any order (\`plans/liked.md\`). */
import type { Level } from '../level';
import { ${words.join(', ')} } from './making';

export const ${file}: readonly Level[] = [
${text}
];
`;
    writeFileSync(`src/chapters/${file}.ts`, await format(source, { parser: 'typescript', singleQuote: true, printWidth: 120 }));
  }
