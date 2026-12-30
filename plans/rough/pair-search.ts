// Looks for the plates of `plans/pair.md`, which have two wheels to bring right: ones where either can be right while the other turns and is wrong,
// where what makes one right by itself is mostly part of the answer, that are no more than half the same as any level or day, and that use most of the plate. The first plates a job comes to seldom show a wheel that is
// wrong, so each is then tried with a wheel more in its tray or a hole more or less, and is kept as whatever shows the most.
//   npx esbuild plans/rough/pair-search.ts --bundle --platform=node --format=esm --external:prettier --outfile=node_modules/.cache/scripts/pair.mjs
//   node node_modules/.cache/scripts/pair.mjs find <wheels> <none|chain|belt> <spare holes> <seed> <seconds>   writes found-pair-<wheels>-<loop>-<seed>.json
//   node node_modules/.cache/scripts/pair.mjs choose <file>...   says which six go best together: a chain, a chain, none and a belt, a chain, a belt
// It finds a few a minute on each core. It is run where the levels are as they were, or what it finds is half the same as the six there are.
import { readFileSync, writeFileSync } from 'node:fs';
import { alike, finished } from '../../scripts/alike';
import { faults, lopsided } from '../../scripts/levels';
import { anyJob, make, written } from '../../scripts/maker';
import answersOf from '../../src/answers.json';
import { readDays } from '../../src/days';
import days from '../../src/days/days.json';
import { sameFraction, type Level } from '../../src/level';
import { LEVELS } from '../../src/levels';
import { seeded } from '../../src/random';
import { answers } from '../../src/solve';
import { allWheels, ROOM_H, ROOM_W, wheelsOf, type Piece } from '../../src/train';

interface Found { level: Level; answer: readonly Piece[]; blue: number; yellow: number; both: number; wheels: number; loop: string; text: string }
const HALF = 0.5;
const [what, ...given] = process.argv.slice(2);
if (what === 'find') find();
else choose();

/** How many trains there are on its plate where only the blue wheel is right with the yellow going, only the yellow, and neither with both going. */
function look(level: Level) {
  let blue = 0, yellow = 0, both = 0;
  const all = answers(level, undefined, (turning) => {
    const goes = level.dials.map(({ hole }) => turning[hole]), right = level.dials.map(({ want }, i) => !!goes[i] && sameFraction(goes[i]!, want));
    if (right[0] && !right[1] && goes[1]) blue++;
    else if (right[1] && !right[0] && goes[0]) yellow++;
    else if (goes[0] && goes[1] && !right[0]) both++;
  });
  const some = (n: number) => Math.log(1 + Math.min(12, n));
  return { all, blue, yellow, both, score: some(blue) + some(yellow) + 3 * +(blue > 0 && yellow > 0) + 0.4 * some(both) };
}

/** How much of the plate the wheels of its answer go over, or nothing where they are all to one side. */
function used(level: Level, answer: readonly Piece[]): number {
  const on = allWheels(level, answer);
  const [w, h] = ([0, 1] as const).map((i) => {
    const lo = Math.min(...on.map((p) => level.holes[p.hole][i] - p.size)), hi = Math.max(...on.map((p) => level.holes[p.hole][i] + p.size));
    return Math.abs((hi + lo) / 2 - level.middle[i]) > 1 ? 0 : hi - lo;
  });
  return (w * h) / (ROOM_W * ROOM_H);
}

function find() {
  const [wheels, link, spare, seed, seconds] = given, random = seeded(+seed), begin = Date.now(), until = begin + +seconds * 1000;
  const job = anyJob({ wheels: +wheels, link: link as 'none', rusted: 0, goals: 2, room: 0, spare: +spare, temptations: 3, sizes: [1, 2, 3] });
  // half of the time to find them in, and half to make them better in
  const first = make(job, random, () => Date.now() > begin + +seconds * 500);
  const there = [
    ...LEVELS.map((l) => finished(l, (answersOf as unknown as Record<string, Piece[][]>)[l.id][0])),
    ...readDays(days as never).map(({ level, answers: a }) => finished(level, a[0] as Piece[])),
  ];
  const out: Found[] = [];
  for (const { level: from } of first) {
    if (Date.now() > until) break;
    let level = from, now = look(from);
    if (now.all.length !== 1) continue;
    const answer = now.all[0];
    for (let n = 0; n < 26; n++) {
      const next = changed(level, answer, random);
      if (!next) continue;
      const then = look(next);
      if (then.all.length !== 1 || then.all[0].length !== answer.length || then.score < now.score) continue;
      if (faults([next], [{ answers: then.all, random: 0 }]).length) continue;
      level = next;
      now = then;
    }
    // the gate asks this of a level whose machine has three parts, and there is no machine yet
    if (lopsided({ ...level, rig: { parts: [] } as never }).length || used(level, now.all[0]) < 0.6) continue;
    const mine = finished(level, now.all[0]);
    if (there.some((o) => alike(mine, o, true, HALF) > HALF)) continue;
    out.push({ level, answer: now.all[0], blue: now.blue, yellow: now.yellow, both: now.both, wheels: wheelsOf(now.all[0]).length, loop: link, text: written(level) });
  }
  writeFileSync(`found-pair-${wheels}-${link}-${seed}.json`, JSON.stringify(out));
  console.log(`${first.length} laid out, and ${out.length} of them kept`);
}

/** The plate with other wheels to spare in its tray, or with the last hole that its answer has no use for gone, or with one more. */
function changed(level: Level, answer: readonly Piece[], random: () => number): Level | null {
  const any = (n: number) => Math.floor(random() * n), which = random(), { holes, middle } = level;
  if (which < 0.35) {
    const spare = Array.from({ length: 1 + any(2) }, () => 1 + any(3));
    return { ...level, tray: { kind: 'parts', sizes: [...wheelsOf(answer).map((p) => p.size), ...spare].sort() as never } };
  }
  if (which < 0.5) return allWheels(level, answer).some((p) => p.hole === holes.length - 1) ? null : { ...level, holes: holes.slice(0, -1) };
  if (holes.length >= 10) return null;
  const from = holes[any(holes.length)], [dx, dy] = [[1, 0], [0, 1], [0.6, 0.8], [0.8, 0.6]][any(4)], far = 2 + any(4), way = () => (random() < 0.5 ? -1 : 1);
  const half = (v: number) => Math.round(v * 2) / 2, x = half(from[0] + way() * dx * far), y = half(from[1] + way() * dy * far);
  if (holes.some(([a, b]) => Math.hypot(a - x, b - y) < 1.9)) return null;
  if (Math.abs(x - middle[0]) + 1 > ROOM_W / 2 || Math.abs(y - middle[1]) + 1 > ROOM_H / 2) return null;
  return { ...level, holes: [...holes, [x, y]] };
}

function choose() {
  const all = given.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')) as Found[]), looks = all.map((x) => finished(x.level, x.answer));
  const of = (wheels: number, loop: string) => all.flatMap((x, i) => (x.wheels === wheels && x.loop === loop ? [i] : []));
  const some = (n: number) => Math.log(1 + Math.min(8, n)), good = (i: number) => some(all[i].blue) + some(all[i].yellow) + some(all[i].both) / 2;
  const places = [of(3, 'chain'), of(4, 'chain'), of(4, 'none'), of(4, 'belt'), of(5, 'chain'), of(5, 'belt')], ways: [number, number[]][] = [];
  const go = (on: number[]) => {
    if (on.length === places.length) ways.push([on.reduce((s, i) => s + good(i), 0), on]);
    else for (const i of places[on.length]) if (on.every((j) => alike(looks[i], looks[j], true, HALF) <= HALF)) go([...on, i]);
  };
  go([]);
  ways.sort((a, b) => b[0] - a[0]);
  console.log(`${ways.length} ways of choosing six`);
  for (const i of ways[0]?.[1] ?? []) console.log(all[i].text);
}
