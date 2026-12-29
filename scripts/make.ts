/**
 * Makes plates, and says how those there are play. It changes nothing: what it
 * prints is pasted into a chapter by whoever chooses it, and the levels gate
 * then has its say.
 *
 *   npm run make -- --wheels 4 --link chain --spare 1 --answers 1 --room 16 --seed 2 --seconds 60 --print 3
 *   npm run make -- --wheels 3 --goals 2 --want 1/1,-1/2 --rusted 1
 *   npm run make -- --level the-long-way --seconds 60 --print 2    a new plate for a level there is
 *   npm run make -- --worst 10                               the toys that play worst
 *   npm run make -- --trial --seed 1 --workers 4             the sixty of the first trial: scripts/trial-first.json
 *   npm run make -- --twenty --seed 1                        the twenty after them: scripts/trial-second.json
 *   npm run make -- --third --seed 1                         the twenty that the page reads: src/trial/levels.json
 *
 * The trials are the three things it writes. Its pool is kept out of git, under node_modules, and is read again where it was
 * made by the same code from the same figures; `--fresh` makes it whatever is there.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { format } from 'prettier';
import { fraction, readLevel, sameFraction, type Level } from '../src/level';
import { CHAPTERS, LEVELS, PARTS } from '../src/levels';
import { seeded } from '../src/random';
import { stand } from '../src/stand';
import { chainsOf, wheelsOf } from '../src/train';
import { freeHoles } from './grade';
import { luck, percent } from './levels';
import { anyJob, jobFor, make, playing, written, type Figures, type Job, type Link, type Made } from './maker';
import { gather, TRIAL_JOBS, type Pool } from './pool';
import { choose } from './steps';
import { trialOf, twentyOf, type Trial } from './trial';
import { choose as chooseTwenty, GENTLE_AND_HARD, LOOPS, type Sought } from './twenty';

const args = new Map<string, string>();
// a name with no value after it is a switch, and is on
for (let i = 2; i < process.argv.length; i++) {
  const given = i + 1 < process.argv.length && !process.argv[i + 1].startsWith('--');
  args.set(process.argv[i].replace(/^--/, ''), given ? process.argv[i + 1] : 'yes');
  if (given) i++;
}
const number = (name: string, or: number) => Number(args.get(name) ?? or);
const seed = number('seed', 1),
  seconds = number('seconds', 30),
  print = number('print', 3),
  plays = number('plays', 100);

/** A level's figures in a line. */
const figured = (f: Figures) =>
  `worth ${f.worth.toFixed(2)}, drag ${f.drag.toFixed(1)}: ${f.parts} parts, ${f.moves.toFixed(1)} moves, ` +
  `${f.takeBacks.toFixed(1)} taken off, ${f.choices.toFixed(1)} choices, ${percent(Math.round(f.dead * 100) / 100)} dead, ` +
  `told at ${f.told.toFixed(1)}`;

const roomOf = (level: Level) => (level.rig ? `scale ${level.rig.scale}` : `room ${stand(level)!.r.toFixed(1)}`);

const described = (level: Level, f: Figures, answers: number) =>
  `${figured(f)}, luck ${percent(luck(level))}, answers ${answers}, ${roomOf(level)}`;

/**
 * The odds of luck a new plate for a level has to lie between, so that the chapters stay easy where they begin and hard
 * where they end, as `test/levels.test.ts` holds, and no plate is much the easier by luck than the one it is for.
 */
function fair(level: Level, was: number): Job['luck'] {
  const at = (id: string) => LEVELS.findIndex((l) => l.id === id),
    i = at(level.id);
  if (CHAPTERS.some(({ levels }) => levels[0].id === level.id)) return [0.16, 1];
  const hard =
    CHAPTERS.some(({ levels }) => levels.at(-1)!.id === level.id) || (i >= at('double-time') && i < at('linked'));
  const most = Math.max(2 * was, was + 0.004);
  return [0, hard ? Math.min(most, 0.018) : most];
}

/** Plates for a job, played and put best first. */
function searched(job: Job, secs: number): { made: Made; figures: Figures }[] {
  const why = new Map<string, number>(),
    until = Date.now() + secs * 1000;
  const found = make(job, seeded(seed), () => Date.now() > until, why);
  console.log(
    `${found.length} plates in ${secs} s; came to nothing: ${[...why]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${v} ${k}`)
      .join(', ')}`,
  );
  // the playing is after the search, and on no more than can be played in about as long again
  const playedBy = Date.now() + secs * 1000;
  const played: { made: Made; figures: Figures }[] = [];
  for (const made of found) {
    if (Date.now() > playedBy) break;
    played.push({ made, figures: playing(made.level, { plays, seed, answers: made.answers }) });
  }
  if (played.length < found.length) console.log(`${played.length} of them played`);
  return played.sort((a, b) => b.figures.worth - a.figures.worth);
}

const best = (of: ReturnType<typeof searched>) =>
  of
    .slice(0, print)
    .map(({ made, figures }) => `${described(made.level, figures, made.answers.length)}\n${written(made.level)}`);

/**
 * Where the pool is kept, which git does not see; where the levels go that the page reads; and where the sixty and the
 * twenty are kept that have been played, so that their tallies can still be read and they are not written over.
 */
const CACHE = 'node_modules/.cache/trial',
  LEVELS_FILE = 'src/trial/levels.json',
  FIRST_FILE = 'scripts/trial-first.json',
  SECOND_FILE = 'scripts/trial-second.json';

/** The pool for this seed: what was kept, where it was made the same way by the same code, and made afresh where not. */
async function pooled(): Promise<Pool> {
  const script = fileURLToPath(new URL('./pool-worker.mjs', import.meta.url)),
    target = number('ideas', 1500),
    batch = number('batch', 40),
    trialPlays = number('plays', 100),
    // the number of workers is left out, for it changes nothing that is made
    made = JSON.stringify([
      createHash('sha256').update(readFileSync(script)).digest('hex'),
      seed,
      target,
      batch,
      trialPlays,
    ]),
    path = `${CACHE}/pool-${seed}.json`;
  if (!args.has('fresh') && existsSync(path)) {
    const kept = JSON.parse(readFileSync(path, 'utf8')) as { made: string; pool: Pool };
    if (kept.made === made) return kept.pool;
  }
  const started = performance.now(),
    workers = number('workers', Math.max(1, availableParallelism() - 2));
  const pool = await gather({
    jobs: TRIAL_JOBS,
    seed,
    workers,
    script,
    target,
    batch,
    plays: trialPlays,
    told: (tried, passed) =>
      console.log(`${tried} ideas tried, ${passed} passed, ${((performance.now() - started) / 1000).toFixed(0)} s`),
  });
  console.log(`pool made with ${workers} workers in ${((performance.now() - started) / 1000).toFixed(0)} s`);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(path, JSON.stringify({ made, pool }));
  return pool;
}

/** What there is in the pool, by step. */
function counted({ ideas, tried }: Pool): void {
  console.log(`${ideas.length} ideas passed of ${tried} tried`);
  for (const step of [1, 2, 3]) {
    const of = ideas.filter((i) => i.step === step);
    let machine = 0,
      toy = 0,
      both = 0;
    for (const { plates } of of) {
      const rig = plates.some((p) => p.carriers.some((c) => c.with.rig)),
        other = plates.some((p) => p.carriers.some((c) => c.with.toy));
      machine += Number(rig);
      toy += Number(other);
      both += Number(rig && other);
    }
    console.log(`step ${step}: ${of.length} ideas, ${machine} with a machine, ${toy} with a toy, ${both} with both`);
  }
}

/** The levels written to their file, and a line said of each, with whatever more is to be said of it at its end. */
async function writtenOut(path: string, out: Trial, more: (level: Level, step: number, i: number) => string[]) {
  writeFileSync(path, await format(JSON.stringify(out), { parser: 'json', printWidth: 120 }));
  out.steps.forEach(({ name, levels }, s) =>
    levels.forEach((entry, i) => {
      const level = readLevel({ ...entry, name, tells: '' }),
        [answer] = entry.answers;
      console.log(
        [
          `${s + 1}`,
          String(i + 1).padStart(2),
          entry.id,
          (entry.rig?.kind ?? entry.toy)!.padEnd(10),
          `wheels ${wheelsOf(answer).length}`,
          `link ${chainsOf(answer).length ? (entry.crossed ? 'belt' : 'chain') : 'none'}`.padEnd(10),
          `rusted ${entry.rusted.length}`,
          `dials ${entry.dials.length}`,
          `off ${entry.off.toFixed(1).padStart(4)}`,
          `luck ${percent(luck(level))}`,
          ...more(level, s, i),
        ].join('  '),
      );
    }),
  );
}

const unkept = (broken: readonly { rule: string; by: number; said: string }[]) => {
  if (!broken.length) console.log('every rule kept');
  for (const { rule, by, said } of broken) console.log(`NOT KEPT ${rule}, by ${Math.round(by * 100) / 100}: ${said}`);
};

/** The pool made or read, sixty chosen from it, written and said. */
async function trial(): Promise<void> {
  const pool = await pooled();
  counted(pool);
  const { steps, broken } = choose(pool.ideas, seed);
  await writtenOut(FIRST_FILE, trialOf(steps), () => []);
  unkept(broken);
}

/** The pool made or read, twenty chosen from it that are none of those played before, written and said. */
async function twenty(sought: Sought, played: readonly string[], path: string, name: string): Promise<void> {
  const pool = await pooled();
  counted(pool);
  const before = played.flatMap((file) =>
    (JSON.parse(readFileSync(file, 'utf8')) as Trial).steps.flatMap(({ levels }) =>
      levels.map((entry) => ({ steps: 0 as const, ...entry, name: '', tells: '' })),
    ),
  );
  const { levels, broken } = chooseTwenty(pool.ideas, before, seed, undefined, sought);
  await writtenOut(path, twentyOf(levels, name), (level, _, i) => [levels[i].grade, `free ${freeHoles(level)}`]);
  unkept(broken);
}

const toys = () => PARTS[0].chapters.flatMap(({ levels }) => levels);

if (args.has('trial')) {
  await trial();
} else if (args.has('twenty')) {
  await twenty(GENTLE_AND_HARD, [FIRST_FILE], SECOND_FILE, 'Twenty more');
} else if (args.has('third')) {
  await twenty(LOOPS, [FIRST_FILE, SECOND_FILE], LEVELS_FILE, 'Gold');
} else if (args.has('worst')) {
  const all = toys().map((level) => ({ level, figures: playing(level, { plays, seed }) }));
  all.sort((a, b) => b.figures.drag - a.figures.drag);
  for (const { level, figures } of all.slice(0, number('worst', 10)))
    console.log(level.id.padEnd(22), figured(figures));
} else if (args.has('level')) {
  for (const id of args.get('level')!.split(',')) {
    const level = toys().find((l) => l.id === id);
    if (!level) throw new Error(`no toy level ${id}`);
    const job = jobFor(level),
      was = luck(level),
      old = playing(level, { plays, seed });
    console.log(`\n## ${level.name} (\`${id}\`)\n\nAs it is: ${described(level, old, job.answers)}\n`);
    const [least, most] = fair(level, was);
    // the search tries its luck fewer times than the gate does, so what it lets through is tried as often as that here
    const found = searched({ ...job, luck: [least, most] }, seconds).filter(({ made, figures }) => {
      const share = luck(made.level);
      return figures.worth > old.worth && share >= least && share <= most;
    });
    console.log(found.length ? `${found.length} play better than it.\n` : 'None plays better than it.\n');
    for (const plate of best(found)) console.log(`${plate.replace('\n', '\n\n```ts\n')}\n\`\`\`\n`);
  }
} else {
  const wants = args
    .get('want')
    ?.split(',')
    .map((w) => {
      const [n, d = '1'] = w.split('/');
      return fraction(Number(n), Number(d));
    });
  const goals = number('goals', wants?.length ?? 1) as 1 | 2;
  if (wants && (wants.length !== goals || wants.some((w) => !w.d || sameFraction(w, fraction(0, 1)))))
    throw new Error('--want takes a speed for each dial, as 1/2 or -2');
  const link = (args.get('link') ?? 'none') as Link;
  if (!['none', 'chain', 'belt'].includes(link)) throw new Error('--link is none, chain or belt');
  const job = anyJob({
    wheels: number('wheels', 3),
    link,
    rusted: number('rusted', 0),
    goals,
    wants: wants ?? null,
    answers: number('answers', 1),
    spare: number('spare', 1),
    budget: args.has('budget') ? { par: number('budget', 4), cap: number('cap', 8) } : null,
    sizes: args.has('budget') ? [1, 2, 3, 4] : [1, 2, 3],
    temptations: number('temptations', 3),
    room: number('room', 16),
    tiers: number('tiers', 1) as 1 | 2,
  });
  for (const plate of best(searched(job, seconds))) console.log(`\n${plate}`);
}
