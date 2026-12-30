/** The levels, their answers, and the gate that holds both: each way it can fail is made to happen. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alike, finished } from '../scripts/alike';
import {
  changes,
  drawingOf,
  faults,
  hollow,
  homeAgain,
  idle,
  misdrawn,
  needless,
  narrow,
  loopAgainst,
  luck,
  named,
  work,
  type Answers,
  type Figures,
  lopsided,
  type Fits,
  type Randoms,
  unmet,
} from '../scripts/levels';
import {
  FILMS,
  fetchTurns,
  fraction,
  guideOf,
  HALTS,
  BILLS,
  isDrawn,
  isTrio,
  isTurner,
  onEasel,
  PLAYS,
  readLevel,
  RUNNERS,
  STAGES,
  TOYS,
  TRIOS,
  TURNERS,
  type DrawnPlan,
  type FetchPlan,
  type HaltPlan,
  type Level,
  type Size,
} from '../src/level';
import { SPRING_SPEED } from '../src/motion';
import { seeded } from '../src/random';
import { runOf } from '../src/shuttle';
import type { Part } from '../src/levels';
import { answers } from '../src/solve';
import { contentOf, type TrialFile } from '../scripts/tried';
import tried from '../scripts/trial-stamp.json';
import { allRight, allWheels, facesOf, fits, ROOM_H, ROOM_W, solved, speeds, wheelsOf, type Piece } from '../src/train';
import { LACKING, level as plate, PLENTY } from './plates';
import { LONG } from './helpers';

// Loaded inside each test and not at the top: a level the reader refuses would otherwise stop this file from loading,
// which fails no test, and the mutation gate would count it as let through.
const load = async () => (await import('../src/levels')).LEVELS;
const chapters = async () => (await import('../src/levels')).CHAPTERS;
/** Those of the last part that have a machine that has to stop, and one wheel that ticks. */
const shiftsOf = (parts: readonly Part[]): Level[] =>
  parts[2].chapters.filter(({ name }) => SHIFTS.includes(name)).flatMap(({ levels }) => levels);

const file = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Answers;
/** The odds of solving each by luck, as the levels gate has worked them out and holds them, exactly. */
const odds = JSON.parse(readFileSync('scripts/levels-baseline.json', 'utf8')) as Randoms;

/** The chapters that bring a thing in, those that are about the tray (plans/makedo.md), and those that are drawn after the first, which bring in nothing. */
const TAUGHT = ['Wheels', 'The chain', 'Rusted on', 'All together', 'First drawings', 'Zen garden'],
  /** The one with two wheels to bring right on every plate (plans/pair.md), which brings in no piece. */
  PAIRED = ['Two at once'],
  /** The one whose spring's wheel changes over on every plate (plans/chapters.md), and somebody runs out and home by it. */
  ERRANDS = ['There and back'],
  TRAYED = ['As you like', 'Make do'],
  DRAWN = ['Doodles', 'Steady hand', 'Flourishes', 'Fine lines', 'Finishing touches'],
  /** Those with a wheel that ticks, each with every machine that has to stop once (plans/fewer.md). */
  SHIFTS = ['The early shift', 'The day shift', 'The late shift'],
  /** The one with two wheels that tick on every plate, and two rows that take turns by them (plans/chapters.md). */
  TAKING = ['Taking turns'];

describe('the levels', LONG, () => {
  /** Each level's name, how many answers it has, and the wheels in the best of them. */
  const TABLE: Record<string, [name: string, answers: number, best: number][]> = {
    Wheels: [
      ['The gap', 1, 1],
      ['Odd and even', 1, 2],
      ['Piggyback', 1, 2],
      ['Up and over', 1, 3],
      ['Low and high', 1, 3],
      ['Which on which', 1, 4],
      ['Anything goes', 10, 2],
      ['Opposite ways', 1, 3],
      ['Left over', 1, 3],
      ['Double time', 1, 4],
      ['Five in hand', 1, 5],
      ['Half and whole', 1, 5],
      ['Fair wind', 1, 5],
    ],
    'The chain': [
      ['Linked', 1, 0],
      ['Two for one', 1, 3],
      ['Second helping', 1, 4],
      ['The long way', 1, 5],
      ['Last of all', 1, 6],
    ],
    'Rusted on': [
      ['Stuck fast', 1, 2],
      ['On top of it', 1, 2],
      ['Set in its ways', 1, 2],
      ['Any old how', 1, 3],
      ['Red dust', 1, 4],
      ['Cold shoulder', 1, 3],
      ['Left out in the rain', 1, 4],
    ],
    'All together': [
      ['Crossed over', 1, 0],
      ['The other way about', 1, 3],
      ['Hand in hand', 1, 2],
      ['Both sides', 1, 4],
      ['Tight corner', 1, 3],
      ['The last word', 1, 3],
    ],
    'Two at once': [
      ['Strike up', 1, 3],
      ['Flip side', 1, 4],
      ['Big top', 1, 4],
      ['Serenade', 1, 4],
      ['Hold the mustard', 1, 5],
      ['To and fro', 1, 5],
    ],
    'There and back': [
      ['Fetch', 1, 4],
      ['Rooting about', 1, 5],
      ['The long way home', 1, 6],
      ['Good dog', 1, 6],
      ['Dig deep', 1, 6],
      ['Sticky paws', 1, 7],
    ],
    'As you like': [
      ['Take your pick', 10, 2],
      ['The scenic route', 13, 2],
      ['Less is more', 20, 3],
      ['Penny wise', 10, 2],
      ['Waste not', 30, 2],
      ['Cut a corner', 12, 3],
      ['As the crow flies', 24, 2],
    ],
    'Make do': [
      ['Short of one', 1, 3],
      ['Needs must', 1, 4],
      ['Next best thing', 1, 4],
      ['Rough and ready', 1, 4],
      ['Stopgap', 1, 5],
      ['By hook or by crook', 1, 5],
      ['At a pinch', 1, 5],
      ['Elbow grease', 1, 5],
      ['Against the grain', 1, 5],
      ['Nothing for it', 1, 5],
    ],
    'First drawings': [
      ['First flower', 1, 2],
      ['Widdershins', 1, 2],
      ['Full bloom', 1, 2],
      ['Snowflake', 1, 3],
      ['Curiosity', 1, 3],
      ['Garland', 1, 4],
    ],
    Doodles: [
      ['Nice and easy', 1, 3],
      ['Stay put', 1, 4],

      ['High road', 1, 3],
      ['Close shave', 1, 3],

      ['Three to one', 1, 3],
      ['Pass it on', 1, 3],

      ['Cold start', 1, 4],
      ['Stepping up', 1, 4],
      ['Daisy chain', 1, 3],
      ['Slow and steady', 1, 3],

      ['Long shot', 1, 3],
      ['Small hours', 1, 3],
    ],
    'Steady hand': [
      ['Full house', 1, 4],
      ['Strap in', 1, 4],
      ['Middle distance', 1, 4],
      ['Wrong foot', 1, 4],
      ['Odd job', 1, 4],
      ['Catch up', 1, 4],
      ['Down the line', 1, 4],
      ['Bow tie', 1, 4],
      ['Stiff joints', 1, 4],
      ['Over and under', 1, 4],
      ['Hard bargain', 1, 4],
      ['Dead of night', 1, 4],
    ],
    Flourishes: [
      ['Belt and braces', 1, 4],
      ['Rust and ruin', 1, 4],
      ['Sore thumb', 1, 4],
      ['Sleight of hand', 1, 4],
      ['By candlelight', 1, 4],
      ['Next in line', 1, 4],

      ['Blank page', 1, 4],
      ['Long haul', 1, 4],
      ['Three times over', 1, 4],
      ['Double cross', 1, 4],
    ],
    'Fine lines': [
      ['Weathered', 1, 5],
      ['Old friend', 1, 5],
      ['Idle hands', 1, 4],
      ['Lights out', 1, 4],
      ['Cross country', 1, 4],

      ['Rough company', 1, 4],
    ],
    'Finishing touches': [
      ['Turn about', 1, 5],
      ['Round the bend', 1, 5],
      ['Last legs', 1, 5],
      ['Slip knot', 1, 5],
      ['Inside out', 1, 5],
      ['Tooth and nail', 1, 5],
      ['Criss cross', 1, 5],
      ['Sidewinder', 1, 5],
      ['Twice shy', 1, 5],
    ],
    'Zen garden': [
      ['Stepping stones', 1, 3],
      ['Still water', 1, 3],
      ['The long shore', 1, 4],
    ],
    'The early shift': [
      ['Curtain up', 1, 2],
      ['Good morning', 1, 2],
      ['First pint', 1, 2],
      ['Popcorn', 1, 3],
      ['Fresh loaf', 1, 3],
      ['Running stitch', 1, 3],
      ['Wait for it', 1, 3],
      ['Up she goes', 1, 4],
      ['Mind the gap', 1, 4],
      ['Going up', 1, 6],
      ['In a row', 1, 5],
      ['First light', 1, 5],
    ],
    'The day shift': [
      ['Half a dozen', 1, 2],
      ['Gold top', 1, 2],
      ['Double bill', 1, 4],
      ['Sugar rush', 1, 3],
      ['Second house', 1, 3],
      ['Seam by seam', 1, 4],
      ['Upper crust', 1, 4],
      ['One at a time', 1, 5],
      ['Branch line', 1, 6],
      ['Room for one more', 1, 6],
      ['Ugly duckling', 1, 5],
      ['Slippery', 1, 6],
    ],
    'The late shift': [
      ['Handle with care', 1, 4],
      ['Cream of the crop', 1, 4],
      ['Tailor made', 1, 4],
      ['Not a crumb', 1, 4],
      ['Silent film', 1, 4],
      ['Intermission', 1, 5],
      ['Head for heights', 1, 5],
      ['Piece of cake', 1, 5],
      ['All aboard', 1, 6],
      ['Up on the roof', 1, 6],
      ['Water off a duck', 1, 6],
      ['Big fish', 1, 6],
    ],
    'Taking turns': [
      ['After you', 1, 4],
      ['Table for two', 1, 4],
      ['Early bird', 1, 6],
      ['Thin ice', 1, 6],
      ['The high pass', 1, 7],
      ['No room for two', 1, 7],
      ['Two in the bush', 1, 7],
      ['In at the deep end', 1, 8],
    ],
  };
  const ROWS = Object.values(TABLE).flat();

  it('are the table, in order, each a level the reader takes', async () => {
    const LEVELS = await load();
    expect(LEVELS.map((l) => l.name)).toEqual(ROWS.map(([name]) => name));
    expect(LEVELS[0].id).toBe('the-gap');
    expect(LEVELS.at(-1)!.id).toBe('in-at-the-deep-end');
    for (const level of LEVELS) expect(readLevel(level)).toEqual(level);
    expect(LEVELS.filter((l) => l.tray.kind === 'budget').map((l) => l.name)).toEqual([
      'Anything goes',
      ...TABLE['As you like'].map(([name]) => name),
    ]);
  });

  it('are in chapters, each with what it is named for on every level, and no level solved without it', async () => {
    const all = await chapters();
    expect(all.map(({ name, levels }) => [name, levels.length])).toEqual(
      Object.entries(TABLE).map(([name, rows]) => [name, rows.length]),
    );
    const [wheels, linked, rusted, together] = all.map(({ levels }) => levels),
      its = (...names: string[]) => all.filter(({ name }) => names.includes(name)).flatMap(({ levels }) => levels),
      stopping = its(...SHIFTS),
      taking = its(...TAKING),
      paired = its(...PAIRED),
      zen = its('Zen garden'),
      // what brings them together begins with the belt on its own, and from `Hand in hand` on there is rust with it as well
      mixed = together.findIndex(({ id }) => id === 'hand-in-hand'),
      crossing = together.slice(0, mixed);
    for (const l of all.flatMap(({ levels }) => levels))
      expect(l.steps, l.id).toBe(taking.includes(l) ? 2 : stopping.includes(l) ? 1 : 0);
    for (const l of stopping) {
      expect(l.rusted, l.id).toEqual([]);
      // whole wheels go everywhere the one that ticks does and none of them will do, which was what was wrong with it before it had this to do
      expect(needless(l), l.id).toEqual([]);
      expect(answers({ ...l, chains: 0 }).length, l.id).toBe(l.chains ? 0 : 1);
    }
    // and every film and play there is is on one of them, and no other
    const on = (kind: string, what: 'film' | 'play') =>
      stopping.filter((l) => l.rig!.kind === kind).map((l) => (l.rig as HaltPlan)[what]);
    expect(on('show', 'film').sort()).toEqual([...FILMS].sort());
    expect(on('theatre', 'play').sort()).toEqual([...PLAYS].sort());
    for (const l of [...wheels, ...linked]) expect([l.crossed, l.rusted], l.id).toEqual([false, []]);
    for (const l of wheels) expect(l.chains, l.id).toBe(0);
    for (const l of [...linked, ...together]) {
      expect(l.chains, l.id).toBe(1);
      expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
    }
    expect(crossing.length).toBeGreaterThan(0);
    for (const l of crossing) {
      expect([l.crossed, l.rusted], l.id).toEqual([true, []]);
      // the same loop with no cross in it turns the last wheel the wrong way
      const right = new Set(answers(l).map((a) => JSON.stringify(a)));
      expect(
        answers({ ...l, crossed: false }).filter((a) => right.has(JSON.stringify(a))),
        l.id,
      ).toEqual([]);
    }
    for (const l of [...rusted, ...together.slice(mixed)]) expect(l.rusted.length, l.id).toBeGreaterThan(0);
    // every one of the second part draws, on an easel, and no other does; what stops is on one too, but for the stamp; and what loop it has is needed
    const drawn = its('First drawings', ...DRAWN, 'Zen garden');
    for (const l of all.flatMap(({ levels }) => levels))
      expect([l.rig !== null && isDrawn(l.rig), onEasel(l)], l.id).toEqual([drawn.includes(l), drawn.includes(l) || paired.includes(l) || taking.includes(l) || (stopping.includes(l) && l.rig!.kind !== 'stamp')]); // prettier-ignore
    // two wheels to bring right are what a machine with a part for each of them is for, and it is nowhere else; either can be right by itself, and what loop there is is needed
    for (const l of all.flatMap(({ levels }) => levels))
      expect(l.rig !== null && isTrio(l.rig), l.id).toBe(paired.includes(l));
    for (const l of paired) {
      expect([l.dials.length, l.rusted, l.tray.kind], l.id).toEqual([2, [], 'parts']);
      expect(lopsided(l), l.id).toEqual([]);
      expect(answers({ ...l, chains: 0 }).length, l.id).toBe(l.chains ? 0 : 1);
    }
    // from few pieces to many
    const pieces = paired.map((l) => answers(l)[0].length);
    expect(Math.max(...pieces.slice(0, 3))).toBeLessThanOrEqual(Math.min(...pieces.slice(3)));
    for (const l of drawn.filter(({ chains }) => chains)) expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
    // the gardens have only their stones to go by, and no other level does without its picture
    for (const l of drawn) expect(guideOf(l), l.id).toBe(zen.includes(l) ? 'stones' : 'pressed');
    // and both kinds of loop are in what brings them together
    expect(new Set(together.map((l) => l.crossed))).toEqual(new Set([true, false]));
  });

  it('have a chapter whose spring changes over, with each of those who run on two levels of it, from few pieces to many', async () => {
    const all = await chapters(),
      errands = all.filter(({ name }) => ERRANDS.includes(name)).flatMap(({ levels }) => levels);
    // what somebody runs out and home by is there and nowhere else, and so is a spring that does
    for (const l of all.flatMap(({ levels }) => levels))
      expect([l.over !== undefined, l.rig?.kind === 'fetch'], l.id).toEqual([errands.includes(l), errands.includes(l)]);
    // each of them in turn, and the same again
    expect(errands.map((l) => (l.rig as FetchPlan).who)).toEqual([...RUNNERS, ...RUNNERS]);
    expect(homeAgain(errands)).toEqual([]);
    for (const l of errands) {
      // whoever it is, they are three to twelve seconds on their way, out and home, and go as far as the picture does
      const run = runOf(l);
      expect(run).toBe(fetchTurns(l.rig as FetchPlan));
      for (const { want } of [l.dials[0], l.over!.dials[0]]) {
        const seconds = (run * Math.PI * 2 * want.d) / (Math.abs(want.n) * Math.abs(SPRING_SPEED));
        expect(seconds, l.id).toBeGreaterThan(3);
        expect(seconds, l.id).toBeLessThan(12);
      }
      expect([l.dials.length, l.rusted, l.tray.kind], l.id).toEqual([1, [], 'parts']);
      expect(answers({ ...l, chains: 0 }).length, l.id).toBe(l.chains ? 0 : 1);
    }
    const pieces = errands.map((l) => answers(l)[0].length);
    expect(pieces).toEqual([...pieces].sort((a, b) => a - b));
    expect(pieces[0]).toBeLessThan(pieces.at(-1)!);
    // none of them is to be had by luck, and the first is the likeliest
    expect(Math.max(...errands.map(({ id }) => odds[id]))).toBe(odds[errands[0].id]);
    expect(odds[errands[0].id]).toBeLessThan(0.06);
  });

  it('have a chapter with two wheels that tick, and each of those who take turns on two levels of it, from few pieces to many', async () => {
    const all = await chapters(),
      taking = all.filter(({ name }) => TAKING.includes(name)).flatMap(({ levels }) => levels);
    // each of them in turn, and the same again; and they are nowhere else, as two such wheels are not
    expect(taking.map((l) => l.rig!.kind)).toEqual([...TURNERS, ...TURNERS]);
    for (const l of all.flatMap(({ levels }) => levels))
      expect(l.rig !== null && isTurner(l.rig), l.id).toBe(taking.includes(l));
    for (const l of taking) {
      expect([l.dials.length, l.rusted, l.tray.kind], l.id).toEqual([2, [], 'parts']);
      // a whole wheel can be tried for either, and seen not to wait; and on all but the first for both at once, who meet
      expect([...needless(l), ...unmet(l)], l.id).toEqual([]);
      expect(answers({ ...l, chains: 0 }).length, l.id).toBe(l.chains ? 0 : 1);
    }
    expect(taking.map((l) => l.tells !== '')).toEqual(taking.map((_, i) => i === 0));
    // some have one of the two to be turned at the end, the first among them, and the rest take turns as soon as they are on
    const atOnce = taking.map((l) => {
      const [a, b] = wheelsOf(answers(l)[0]).filter((p) => p.ticks);
      return facesOf(a) === facesOf(b);
    });
    expect(atOnce[0]).toBe(true);
    expect(new Set(atOnce).size).toBe(2);
    const pieces = taking.map((l) => answers(l)[0].length);
    expect(pieces).toEqual([...pieces].sort((a, b) => a - b));
    expect(pieces[0]).toBeLessThan(pieces.at(-1)!);
    // it is easy where it begins and is not where it ends, and no two of them are two thirds the same
    expect(Math.max(...taking.map(({ id }) => odds[id]))).toBe(odds[taking[0].id]);
    expect(odds[taking[0].id]).toBeGreaterThan(0.15);
    expect(odds[taking.at(-1)!.id]).toBeLessThan(0.02);
    const done = taking.map((l) => finished(l, file[l.id][0]));
    done.forEach((one, i) =>
      done.slice(0, i).forEach((was, j) => {
        expect(alike(one, was, true), `${taking[i].id} and ${taking[j].id}`).toBeLessThan(2 / 3);
      }),
    );
  });

  it('have a chapter of any wheels, and one with a wheel missing, which says so once, and each is what the gate asks', async () => {
    const all = await chapters(),
      [liking, makedo] = TRAYED.map((name) => all.find((c) => c.name === name)!.levels);
    for (const l of liking) {
      expect(l.tray.kind, l.id).toBe('budget');
      expect(narrow(l, answers(l)), l.id).toEqual([]);
    }
    for (const l of makedo) {
      expect(l.tray.kind === 'parts' && l.tray.lost, l.id).toBeTruthy();
      expect(hollow(l, answers(l)), l.id).toEqual([]);
      // one of what there is in the tray is no use, or what is missing would be the only thing to find out
      expect((l.tray as { sizes: readonly Size[] }).sizes.length, l.id).toBe(wheelsOf(answers(l)[0]).length + 1);
    }
    // it is a small wheel on some, a middling one on others and a large one on the rest
    expect(new Set(makedo.map((l) => l.tray.kind === 'parts' && l.tray.lost))).toEqual(new Set([1, 2, 3]));
    // from few wheels to many, and each chapter says what it is on its first level and no other
    const wheels = makedo.map((l) => wheelsOf(answers(l)[0]).length);
    expect(wheels).toEqual([...wheels].sort((a, b) => a - b));
    for (const levels of [liking, makedo])
      expect(levels.map((l) => l.tells !== '')).toEqual(levels.map((_, i) => i === 0));
    // and no other level has lost anything
    const others = all.flatMap(({ levels }) => levels).filter((l) => !makedo.includes(l));
    expect(others.filter((l) => l.tray.kind === 'parts' && l.tray.lost).map(({ id }) => id)).toEqual([]);
  });

  it('have chapters that bring in nothing, each level of them with its loop needed and none nearly another', async () => {
    const all = (await chapters()).flatMap(({ name, levels }) =>
        levels.map((l) => ({ l, name, done: finished(l, file[l.id][0]) })),
      ),
      made = (name: string) => DRAWN.includes(name);
    expect(all.filter(({ name }) => made(name))).toHaveLength(49);
    all.forEach(({ l, name, done }, i) => {
      if (!made(name)) return;
      expect([l.tray.kind, l.tells], l.id).toEqual(['parts', '']);
      if (l.chains) expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
      // nor is one the same as any before it when it is done, however it is turned, or nearly the same as one just before it
      all.slice(0, i).forEach((was, j) => {
        expect(alike(done, was.done, true), `${l.id} and ${was.l.id}`).toBeLessThan(i - j < 7 ? 0.8 : 0.9);
      });
    });
  });

  it('have in the shifts those of the five with a stamp that were tried and are still here, the same plates in the same order', async () => {
    const { PARTS } = await import('../src/levels'),
      stopping = shiftsOf(PARTS),
      { content } = contentOf(tried as unknown as TrialFile);
    const plate = (l: Level) => JSON.stringify({ ...l, id: '', name: '', tells: '' });
    const kept = content.levels.flatMap((was) => stopping.filter((l) => plate(l) === plate(was)).map(({ id }) => id));
    expect(kept).toEqual(['wait-for-it', 'piece-of-cake']);
    expect(kept).toEqual(stopping.map(({ id }) => id).filter((id) => kept.includes(id)));
    // and a player who has not met the wheel that ticks is told where it goes, on the first level there is of it and no other
    const told = stopping.map(({ tells }) => tells !== '');
    expect(told.indexOf(true)).toBe(0);
    expect(told.lastIndexOf(true)).toBe(0);
  });

  it('have the whole of their plate used where what they draw is on an easel, and nothing else is to go on it', async () => {
    for (const l of (await load()).filter(onEasel)) {
      // the few pieces of the first that stop and start cannot reach so far, and each has its middle where it should be
      const least = l.steps ? 0.4 : 0.6;
      const on = allWheels(l, file[l.id][0]),
        // how far the wheels reach over the plate, and how far their middle is from its own
        [wide, tall] = ([0, 1] as const).map((i) => {
          const from = Math.min(...on.map((p) => l.holes[p.hole][i] - p.size)),
            to = Math.max(...on.map((p) => l.holes[p.hole][i] + p.size));
          expect(Math.abs((from + to) / 2 - l.middle[i]), l.id).toBeLessThanOrEqual(1);
          return to - from;
        });
      expect((wide * tall) / (ROOM_W * ROOM_H), l.id).toBeGreaterThan(least);
    }
  });

  it('set each toy and machine of the first part working on two levels, well apart, and none that look alike when done', async () => {
    const { PARTS } = await import('../src/levels'),
      toys = PARTS[0].chapters.flatMap(({ levels }) => levels),
      // three who keep time are another thing with each bill, and are told apart by the two
      what = toys.map(
        (l) =>
          l.toy ?? (l.rig!.kind === 'fetch' ? l.rig.who : isTrio(l.rig!) ? `${l.rig.kind} ${l.rig.bill}` : l.rig!.kind),
      ),
      bills = TRIOS.flatMap((kind) => BILLS[kind].map((bill) => `${kind} ${bill}`)),
      where = new Map<string, number[]>();
    what.forEach((kind, i) => where.set(kind, [...(where.get(kind) ?? []), i]));
    // every one there is, so that none is lost
    expect([...where.keys()].filter((kind) => !bills.includes(kind)).sort()).toEqual(
      [...TOYS, 'cakes', 'trains', ...STAGES, ...RUNNERS].sort(),
    );
    // and every show there is of those who keep time
    expect([...where.keys()].filter((kind) => bills.includes(kind)).sort()).toEqual([...bills].sort());
    for (const [kind, at] of where) {
      // a bill is on one level and no more
      if (bills.includes(kind)) {
        expect(at.length, kind).toBe(1);
        continue;
      }
      expect(at.length, kind).toBe(2);
      // those who run have a chapter to themselves, and are no nearer than there are of them
      expect(at[1] - at[0], kind).toBeGreaterThanOrEqual(
        (RUNNERS as readonly string[]).includes(kind) ? RUNNERS.length : 6,
      );
    }
    // and no two of one kind are one after the other, whatever they have on
    toys.slice(1).forEach(({ id, rig }, i) => {
      if (rig && isTrio(rig)) expect(toys[i].rig?.kind, id).not.toBe(rig.kind);
    });
    const done = toys.map((l) => finished(l, file[l.id][0]));
    done.forEach((one, i) =>
      done.slice(0, i).forEach((was, j) => {
        expect(alike(one, was, true), `${toys[i].id} and ${toys[j].id}`).toBeLessThan(0.75);
      }),
    );
  });

  it('have in each shift every machine that has to stop once, from few pieces to many, and none again soon', async () => {
    const all = (await chapters()).filter(({ name }) => SHIFTS.includes(name));
    expect(all.map(({ name }) => name)).toEqual(SHIFTS);
    const every = [...HALTS].sort();
    for (const { name, levels } of all) {
      expect(levels.map((l) => l.rig!.kind).sort(), name).toEqual(every);
      const pieces = levels.map(({ id }) => file[id][0].length);
      expect(pieces, name).toEqual([...pieces].sort((a, b) => a - b));
      expect(pieces[0], name).toBeLessThan(pieces.at(-1)!);
    }
    // nor does one come round again within eight levels, from one shift into the next
    const stopping = all.flatMap(({ levels }) => levels),
      what = stopping.map((l) => l.rig!.kind);
    what.forEach((kind, i) => expect(what.slice(i + 1, i + 9), stopping[i].id).not.toContain(kind));
  });

  it('have no two that stop more than half alike when they are done', async () => {
    const { PARTS } = await import('../src/levels'),
      stopping = shiftsOf(PARTS),
      done = stopping.map((l) => finished(l, file[l.id][0]));
    done.forEach((one, i) =>
      done.slice(0, i).forEach((was, j) => {
        expect(alike(one, was, true), `${stopping[i].id} and ${stopping[j].id}`).toBeLessThanOrEqual(0.5);
      }),
    );
  });

  it('draw something else on every one that draws, and are never more than three running drawn on the same thing', async () => {
    const { PARTS } = await import('../src/levels'),
      drawn = PARTS[1].chapters.flatMap(({ levels }) => levels),
      sorts: string[] = [],
      seen = new Map<string, string>();
    for (const l of drawn) {
      const rig = l.rig as DrawnPlan,
        what = drawingOf(l)!;
      expect(seen.get(what), `${l.id} draws ${what}`).toBe(undefined);
      seen.set(what, l.id);
      sorts.push(rig.kind);
    }
    expect(new Set(sorts)).toEqual(new Set(['slate', 'roll', 'draughtsman']));
    // the first four came one after another, before there was any other sort
    sorts.slice(4).forEach((kind, i, all) => {
      if (i > 2) expect(new Set(all.slice(i - 3, i + 1)).size, `${drawn[i + 4].id}, ${kind}`).toBeGreaterThan(1);
    });
  });

  it('are in three parts, the toys and what is drawn and what stops, each numbered from one by itself', async () => {
    const { PARTS, CHAPTERS, placing } = await import('../src/levels');
    expect(PARTS.map(({ name, chapters }) => [name, chapters.map((c) => c.name)])).toEqual([
      ['Toys', [...TAUGHT.slice(0, 4), ...PAIRED, ...ERRANDS, ...TRAYED]],
      ['Drawings', ['First drawings', ...DRAWN, 'Zen garden']],
      ['Stop and start', [...SHIFTS, ...TAKING]],
    ]);
    expect(PARTS.flatMap(({ chapters }) => chapters)).toEqual(CHAPTERS);
    const [toys, drawings, stopping] = PARTS.map(({ chapters }) => chapters.flatMap(({ levels }) => levels));
    // as many as there are without a toy or a machine coming round too often, by plans/fewer.md
    expect([toys.length, drawings.length, stopping.length]).toEqual([60, 58, 44]);
    // each sets something working that is not a drawing, or else is one
    for (const l of toys) expect(l.toy !== null || (l.rig !== null && !isDrawn(l.rig)), l.id).toBe(true);
    for (const l of drawings) expect(l.rig !== null && isDrawn(l.rig), l.id).toBe(true);
    for (const l of stopping) expect(l.steps, l.id).toBeGreaterThan(0);
    for (const its of [toys, drawings, stopping])
      expect(its.map(placing(PARTS))).toEqual(its.map((_, i) => ({ number: i + 1, of: its.length })));
  });

  it("have the table's answers, by wheels, which is what a record counts", async () => {
    const LEVELS = await load();
    const found = LEVELS.map((l) => [l.name, answers(l).length, wheelsOf(answers(l)[0]).length]);
    expect(found).toEqual(ROWS);
  });

  it('have a dial that stands still until something is put on, and a hole for every wheel of an answer', async () => {
    for (const level of await load()) {
      const bare = speeds(level, []);
      expect(bare, level.id).not.toBe('locked');
      for (const { hole } of level.dials) {
        expect((bare as (object | null)[])[hole], level.id).toBe(null);
        for (const answer of answers(level))
          expect(
            wheelsOf(answer).some((p) => p.hole === hole),
            level.id,
          ).toBe(false);
      }
    }
  });

  it('tell how it is played as each thing comes up, in no more than the line holds', async () => {
    const LEVELS = await load();
    expect(LEVELS.filter((l) => l.tells).map((l) => l.id)).toEqual([
      'the-gap',
      'odd-and-even',
      'piggyback',
      'up-and-over',
      'low-and-high',
      'which-on-which',
      'anything-goes',
      'left-over',
      'linked',
      'the-long-way',
      'last-of-all',
      'stuck-fast',
      'crossed-over',
      'strike-up',
      'fetch',
      'take-your-pick',
      'short-of-one',
      'first-flower',
      'snowflake',
      'curiosity',
      'curtain-up',
      'after-you',
    ]);
    // as many letters as the longest thing said of two dials, which the page is measured with
    for (const { id, tells } of LEVELS) expect(tells.length, id).toBeLessThanOrEqual(44);
    // a level that came to draw went on telling of the trains it had before
    for (const { id, tells, rig } of LEVELS)
      if (rig && isDrawn(rig)) expect(tells, id).not.toMatch(/train|cake|hand|frame/i);
  });

  it('are not to be had by luck once there is more to them than what they teach', async () => {
    const LEVELS = await load();
    // the wheels to begin with, and what a chain does, take some levels to show, with little else on them
    const from = (id: string) => LEVELS.findIndex((l) => l.id === id);
    for (const { id } of LEVELS.slice(from('double-time'), from('linked'))) expect(odds[id], id).toBeLessThan(0.02);
    // and every chapter that brings something in is easy where it begins and is not where it ends
    for (const { name, levels } of (await chapters()).filter((c) => TAUGHT.includes(c.name))) {
      expect(odds[levels[0].id], name).toBeGreaterThan(0.15);
      expect(odds[levels.at(-1)!.id], name).toBeLessThan(0.02);
    }
    // the part that stops and starts is easy where it begins, and each shift of it is not where it ends
    const shifts = (await chapters()).filter((c) => SHIFTS.includes(c.name));
    expect(odds[shifts[0].levels[0].id]).toBeGreaterThan(0.15);
    for (const { name, levels } of shifts) expect(odds[levels.at(-1)!.id], name).toBeLessThan(0.02);
  });

  it('have every answer in the file, each going on one part at a time and solving its level', async () => {
    const LEVELS = await load();
    expect(Object.keys(file)).toEqual(LEVELS.map((l) => l.id));
    for (const level of LEVELS) {
      expect(file[level.id]).toEqual(answers(level));
      for (const answer of file[level.id]) {
        const placed: Piece[] = [];
        for (const part of answer) {
          expect(fits(level, placed, part), level.id).toBe(null);
          placed.push(part);
        }
        // two that take turns may both be right and go at once, which is the player's to put right and no part of an answer
        expect(allRight(level, placed), level.id).toBe(true);
        if (level.steps !== 2) expect(solved(level, placed), level.id).toBe(true);
      }
    }
  });
});

/** A hole beside the spring and a dial beyond it: a 2 in the one has the other right. */
const level = (change: Partial<Level> = {}): Level => ({
  id: 'one',
  name: 'One',
  holes: [
    [0, 0],
    [3, 0],
    [3, 3],
  ],
  dials: [{ hole: 2, want: fraction(1, 1), tier: 0, size: 1 }],
  middle: [1.5, 0],
  tray: { kind: 'parts', sizes: [2] },
  chains: 0,
  steps: 0,
  crossed: false,
  rusted: [],
  tells: '',
  toy: null,
  rig: null,
  waits: false,
  ...change,
});

describe('solving by luck', () => {
  it('is certain with a part for each tier, even odds with one, and hopeless with the wrong part', () => {
    expect(luck(level({ tray: { kind: 'parts', sizes: [2, 2] } }), 100, seeded(1))).toBe(1);
    // the one 2 meshes on the lower tier and turns nothing on the upper
    expect(luck(level())).toBeCloseTo(0.5, 1);
    expect(luck(level({ tray: { kind: 'parts', sizes: [1] } }), 100, seeded(1))).toBe(0);
  });

  it('is the same every time, and between the two where there is a choice', () => {
    const choice = level({ tray: { kind: 'parts', sizes: [1, 2] } });
    const figure = luck(choice);
    expect(figure).toBeGreaterThan(0.4);
    expect(figure).toBeLessThan(0.6);
    expect(luck(choice)).toBe(figure);
  });

  it('stops at the cap of a budget', async () => {
    const LEVELS = await load();
    // three wheels are needed here, so with room for two no run of luck gets it
    const own = LEVELS.find((l) => l.id === 'less-is-more')!;
    expect(luck({ ...own, tray: { kind: 'budget', par: 2, cap: 2 } }, 300)).toBe(0);
    expect(luck(own, 300)).toBeGreaterThan(0);
  });
});

/** The spring at the foot, the dial six over it, which has to tick once a turn, and between them a hole for a 2 with the one that ticks on it. */
const ticking = (...sizes: Size[]) =>
  level({
    holes: [
      [0, 0],
      [0, 6],
      [0, 3],
    ],
    dials: [{ hole: 1, want: fraction(1, 2), tier: 1, size: 1, beat: fraction(1, 1) }],
    middle: [2, 3],
    tray: { kind: 'parts', sizes },
    steps: 1,
  });

describe('a wheel that ticks in the gate', () => {
  it('is put on by luck once there is a wheel for it to go on, and takes the place of a whole one', () => {
    // the 2 below, and it can go on that; the 2 above, and there is nothing it can go on
    expect(luck(ticking(2), 2000)).toBeCloseTo(0.5, 1);
    // and a second 2 may be put where it should have been
    expect(luck(ticking(2, 2), 2000)).toBeCloseTo(0.25, 1);
    expect(luck({ ...ticking(2, 2), steps: 0 }, 200)).toBe(0);
  });

  /** The odds worked out and not tried for: every thing that will go on is as likely as the next, at every step, by the rules alone. */
  const exactly = (l: Level, placed: readonly Piece[] = []): number => {
    if (solved(l, placed)) return 1;
    const wheels = wheelsOf(placed),
      sizes = l.tray.kind === 'parts' ? l.tray.sizes : [],
      tiers = [0, 1] as const,
      left = (size: Size) =>
        sizes.filter((s) => s === size).length - wheels.filter((w) => !w.ticks && w.size === size).length;
    const goes = [
      ...l.holes
        .flatMap((_, hole) => tiers.flatMap((tier) => ([1, 2, 3, 4] as const).map((size) => ({ hole, tier, size }))))
        .filter(({ size }) => left(size) > 0),
      ...(wheels.some((w) => w.ticks)
        ? []
        : l.holes.map((_, hole) => ({ hole, tier: 1, size: 2, ticks: true }) as const)),
      ...(l.chains && placed.length === wheels.length
        ? tiers.flatMap((tier) =>
            l.holes.flatMap((_, to) => l.holes.slice(0, to).map((_, from) => ({ tier, from, to }))),
          )
        : []),
    ].filter((piece) => !fits(l, placed, piece));
    return goes.length ? goes.reduce((sum, piece) => sum + exactly(l, [...placed, piece]), 0) / goes.length : 0;
  };

  it('is put on as often as it is likely to be, and has only what the rules would let it have', () => {
    const plates: Level[] = [
      ticking(2, 1),
      // two places for the one wheel it may have in its teeth, and only one of them on the way to the dial; what is under it is rusted on, so that it may be there first
      {
        ...ticking(1, 1),
        holes: [
          [3, 0],
          [6, 5],
          [3, 3],
          [6, 3],
          [0, 3],
        ],
        rusted: [{ hole: 2, tier: 0, size: 2 }],
        middle: [3, 3],
        dials: [{ hole: 1, want: fraction(-1, 2), tier: 1, size: 1, beat: fraction(1, 1) }],
      },
      // and what is under it out of the spring's reach but by a chain, so that wheels go on after it is there
      {
        ...ticking(1, 2),
        holes: [
          [4, 3],
          [0, 6],
          [0, 3],
          [0, 0],
        ],
        dials: [{ hole: 1, want: fraction(-1, 2), tier: 1, size: 1, beat: fraction(1, 1) }],
        chains: 1,
      },
    ];
    for (const plate of plates) {
      const odds = exactly(plate);
      expect(odds).toBeGreaterThan(0.02);
      expect(Math.abs(luck(plate, 20_000) - odds)).toBeLessThan(0.008);
    }
  });

  it('is told from a whole one of its size in what is held', () => {
    const levels = [ticking(2)],
      [lower, upper] = [
        { hole: 2, tier: 0, size: 2 },
        { hole: 2, tier: 1, size: 2 },
      ] as const,
      figures = levels.map(work);
    expect(figures[0].answers).toEqual([[lower, { ...upper, ticks: true }]]);
    const random = { one: figures[0].random };
    expect(changes(levels, figures, { one: figures[0].answers }, random)).toEqual([]);
    expect(changes(levels, figures, { one: [[lower, upper]] }, random)).toEqual([
      'one: answers 1 -> 1, and not the same ones',
    ]);
  });
});

/** The rules with the room taken out of them, by centring it on each part's own hole. */
const anyRoom: Fits = (l, placed, part) => fits({ ...l, middle: l.holes[part.hole] }, placed, part);

/** A rhombus of holes on 3-4-5s, too wide for the room, with the spring far from it. */
const rhombus = level({
  id: 'loop',
  holes: [
    [40, 40],
    [0, 0],
    [3, 4],
    [6, 0],
    [3, -4],
  ],
  dials: [],
  tray: { kind: 'parts', sizes: [2, 2, 3, 3] },
});

describe('the gate', LONG, () => {
  const judge = (...levels: Level[]) => faults(levels, levels.map(work));

  it('passes the levels', async () => {
    const LEVELS = await load();
    // the answers are the file's, which are held to the solver above; and the odds of luck are no part of a fault
    const figures = LEVELS.map(({ id }) => ({ answers: file[id], random: 0 }));
    expect(faults(LEVELS, figures)).toEqual([]);
  });

  it('fails a level with no answer', () => {
    expect(judge(level({ tray: { kind: 'parts', sizes: [1] } }))).toEqual(['one: no answer']);
  });

  it('fails a par that is not at least one over the best', () => {
    const budget = (par: number) => level({ tray: { kind: 'budget', par, cap: 4 } });
    expect(judge(budget(1))).toEqual(['one: par 1 is not at least one over the best, 1']);
    expect(judge(budget(2))).toEqual([]);
  });

  it('fails a dial whose wheel cannot stand where it is, and one that turns with nothing put on', () => {
    // three from the spring: a 3 there runs into its wheel, and a 2 is in its teeth
    const own = (size: 2 | 3) =>
      level({
        dials: [{ hole: 1, want: fraction(-1, 2), tier: 0, size }],
        tray: { kind: 'parts', sizes: [1] },
      });
    expect(judge(own(3))).toContain('one: one of its own wheels cannot stand where it is: hits a wheel');
    expect(judge(own(2))).toContain('one: a dial turns with nothing put on');
    expect(judge(level()).join()).not.toMatch(/dial/);
  });

  it('fails a hole that nothing in the tray can ever go in, unless it is a dial’s', () => {
    // two from the spring, where only a 1 goes
    const holes = [...level().holes, [0, -2]] as Level['holes'];
    expect(judge(level({ holes }))).toEqual(['one: nothing the tray has can ever go at 0,-2']);
    expect(judge(level({ holes, tray: { kind: 'parts', sizes: [1, 2] } }))).toEqual([]);
  });

  it('fails a hole that is partly under a wheel nobody can lift, on either tier, and not one that is only near it', () => {
    // a dial's wheel on the upper tier, a 2, with a hole as far from its shaft as its rim is, and one that is further out
    const beside = (hole: [number, number], own: Partial<Level> = {}) =>
      judge(
        level({
          holes: [[0, 0], [3, 0], [3, 3], hole],
          dials: [{ hole: 2, want: fraction(1, 2), tier: 1, size: 2 }],
          tray: { kind: 'parts', sizes: [1, 1, 2] },
          ...own,
        }),
      ).filter((f) => f.includes('under the rim'));
    expect(beside([1, 3])).toEqual(['one: the hole at 1,3 is under the rim of a wheel that is the level’s']);
    expect(beside([0.5, 3])).toHaveLength(1);
    expect(beside([0, 3])).toEqual([]);
    // and the level's own holes are where its own wheels are, over which there is nothing to find
    expect(beside([1, 3], { rusted: [{ hole: 3, tier: 0, size: 1 }] })).toEqual([]);
    expect(beside([1, 3], { dials: [], rusted: [{ hole: 2, tier: 1, size: 2 }] })).toHaveLength(1);
  });

  it('fails two levels with one id', () => {
    expect(judge(level(), level())).toEqual(['one: two levels share this id']);
  });

  it('fails a loop that can be placed and does not line up, naming the wheels', () => {
    const wheels = loopAgainst(rhombus, anyRoom)!;
    expect(wheels.map((w) => w.size).sort()).toEqual([2, 2, 3, 3]);
    expect(new Set(wheels.map((w) => w.tier)).size).toBe(1);
    expect(faults([rhombus], [work(level())], anyRoom)).toEqual([
      'loop: the teeth cannot line up with a 2 at 0,0 lower, a 3 at 3,4 lower, a 2 at 6,0 lower, a 3 at 3,-4 lower',
    ]);
  });

  it('passes over a loop the tray cannot make, or the room cannot hold', () => {
    expect(loopAgainst({ ...rhombus, tray: { kind: 'parts', sizes: [2, 3, 3] } }, anyRoom)).toBe(null);
    expect(loopAgainst(rhombus)).toBe(null);
  });

  const levels = [level({ tray: { kind: 'parts', sizes: [2, 2] } })];
  const figures: Figures[] = [{ answers: [[{ hole: 1, tier: 0, size: 2 }]], random: 1 }];
  const was: Answers = { one: figures[0].answers };
  const random: Randoms = { one: 1 };

  it('works a level into its answers and its figure', () => {
    expect(work(levels[0])).toEqual(figures[0]);
  });

  it('passes what has not moved', () => {
    expect(changes(levels, figures, was, random)).toEqual([]);
  });

  it('fails an answer missing from the file, or one that differs', () => {
    expect(changes(levels, figures, {}, random)).toEqual(['one: answers none -> 1']);
    expect(changes(levels, figures, { one: [] }, random)).toEqual(['one: answers 0 -> 1']);
    const other = { one: [[{ hole: 1, tier: 1 as const, size: 2 as const }]] };
    expect(changes(levels, figures, other, random)).toEqual(['one: answers 1 -> 1, and not the same ones']);
  });

  it('fails a random figure that has moved, however little', () => {
    expect(changes(levels, figures, was, { one: 0.5 })).toEqual(['one: random 50% -> 100%']);
    expect(changes(levels, figures, was, { one: 1 - 1 / 6000 })).toEqual(['one: random 99.98% -> 100%']);
    expect(changes(levels, figures, was, {})).toEqual(['one: random none -> 100%']);
  });

  it('fails a level that has gone but is still in the files', () => {
    expect(changes(levels, figures, { ...was, gone: [] }, { ...random, other: 0 })).toEqual([
      'gone: in the files, and no such level',
      'other: in the files, and no such level',
    ]);
  });
});

/** A dial five above the spring, out of its reach but for a chain, and a hole beside the spring that is no help. */
const reach = (change: Partial<Level> = {}): Level =>
  level({
    holes: [
      [0, 0],
      [0, 5],
      [3, 0],
    ],
    dials: [{ hole: 1, want: fraction(1, 1), tier: 0, size: 1 }],
    middle: [1, 2.5],
    tray: { kind: 'parts', sizes: [2] },
    chains: 1,
    steps: 0,
    ...change,
  });

const link = { tier: 0, from: 0, to: 1 } as const;

describe('a chain in the gate', () => {
  it('is put on by luck from the start, where two of the level’s own wheels will have it', () => {
    // of the three things to do first, the chain solves it, the 2 above leaves it to be put on, and the 2 below is in
    // the spring's teeth and keeps it off
    expect(luck(reach())).toBeCloseTo(2 / 3, 1);
    expect(luck(reach({ chains: 0 }), 100)).toBe(0);
    expect(luck(reach({ tray: { kind: 'parts', sizes: [] } }), 100)).toBe(1);
  });

  it('is put on once its wheels are there', () => {
    // the dial's own wheel is the chain's other end here, and the tray's two must go on for it to have a first
    const figure = luck(plate('upstairs'), 2000);
    expect(figure).toBeGreaterThan(0.1);
    expect(figure).toBeLessThan(0.9);
  });

  it('does not count against a budget when luck places it', () => {
    // with one wheel to spend, it still goes on after that: were it counted, only a fifth would have it
    expect(luck(reach({ tray: { kind: 'budget', par: 1, cap: 1 } }), 2000)).toBeGreaterThan(0.5);
  });

  it('takes wheels out of what luck can place where its runs are, and they it', () => {
    // a free hole beside it: a wheel on the lower tier is in its way, and it in the wheel's, and one above is not
    const busy = reach({
      holes: [
        [0, 0],
        [0, 5],
        [2, 2],
      ],
      tray: { kind: 'parts', sizes: [1, 1] },
    });
    expect(luck(busy)).toBeCloseTo(0.5, 1);
  });

  it('is in the answers the gate works, by itself where it is enough', () => {
    const figures = work(reach());
    expect(figures.answers).toEqual([[link]]);
    expect(wheelsOf(figures.answers[0])).toEqual([]);
  });

  it('is not counted against par', () => {
    const budget = (par: number): Level => ({ ...plate('upstairs'), tray: { kind: 'budget', par, cap: 4 } });
    const judge = (l: Level) => faults([l], [work(l)]);
    expect(judge(budget(2))).toEqual(['upstairs: par 2 is not at least one over the best, 2']);
    expect(judge(budget(3))).toEqual([]);
    expect(judge(reach({ tray: { kind: 'budget', par: 1, cap: 4 } }))).toEqual([]);
  });

  it('is held in the file like any part of an answer', () => {
    const levels = [reach()];
    const figures = levels.map(work);
    const random = { one: figures[0].random };
    expect(changes(levels, figures, { one: [[link]] }, random)).toEqual([]);
    for (const other of [
      { ...link, tier: 1 as const },
      { ...link, from: 1 },
      { ...link, to: 2 },
    ])
      expect(changes(levels, figures, { one: [[other]] }, random)).toEqual([
        'one: answers 1 -> 1, and not the same ones',
      ]);
  });

  it('is named by the holes it joins', () => {
    expect(named(reach(), { hole: 1, tier: 0, size: 1 })).toBe('a 1 at 0,5 lower');
    expect(named(reach(), { ...link, tier: 1 })).toBe('a chain from 0,0 to 0,5 upper');
  });
});

describe('what the levels set working', LONG, () => {
  it('is something on every one, with the room for it', async () => {
    expect(idle(await load())).toEqual([]);
  });

  it('is refused where there is nothing, or no room for it, by the name of the level and what it was to have', () => {
    expect(idle([level({ toy: null })])).toEqual([`${level().id}: its dials set nothing working`]);
    const holes = Array.from({ length: 35 }, (_, i): [number, number] => [(i % 5) * 2, Math.floor(i / 5) * 2]);
    const full = level({ holes, middle: [4, 6], toy: 'owl' });
    expect(idle([level({ toy: 'owl' }), full])).toEqual([
      expect.stringMatching(new RegExp(`^${full.id}: the owl has room for \\d\\.\\d, and 9 is the least$`)),
    ]);
  });

  it('is refused where a rig is over a hole, by the name of the level and what is wrong', async () => {
    const wire = (await load()).find((l) => l.id === 'last-of-all')!,
      { rig } = wire;
    if (rig?.kind !== 'trains') throw new Error('no trains');
    const up = (run: typeof rig.red) => run.map((s) => ({ ...s, at: [s.at[0], s.at[1] + 3] as [number, number] }));
    expect(idle([wire])).toEqual([]);
    const over = idle([{ ...wire, rig: { ...rig, red: up(rig.red), blue: up(rig.blue) } }]);
    expect(over.length).toBeGreaterThan(0);
    for (const line of over) expect(line).toMatch(/^last-of-all: .+/);
  });

  it('is refused where a wheel that is wrong draws what looks right, by what speed it is and how like the two are', async () => {
    const bloom = (await load()).find((l) => l.id === 'full-bloom')!,
      { rig } = bloom;
    if (rig?.kind !== 'slate') throw new Error('no slate');
    expect(misdrawn(bloom)).toEqual([]);
    // twice the loops, and in chalk, which no stone is in the way of
    const [crank] = rig.cranks,
      pens = [{ ...crank.pens[0], swing: 12.4, wide: 0 }],
      thick: Level = { ...bloom, rig: { ...rig, made: 'chalk', cranks: [{ ...crank, arm: [28, 6], pens }] } },
      wrong = misdrawn(readLevel(thick));
    expect(wrong.length).toBeGreaterThan(1);
    for (const line of wrong)
      expect(line).toMatch(
        /^full-bloom: a last wheel at -?\d\/\d makes (7|8|9)\d(\.\d+)?% of the drawing that is for 2\/3$/,
      );
    expect(idle([readLevel(thick)])).toEqual(wrong);
    // and what draws nothing has nothing to be taken for it
    expect(misdrawn(level())).toEqual([]);
  });
});

describe('what a level with something missing has to be', () => {
  const judge = (level: Level) => hollow(level, answers(level));
  const tray = (sizes: Size[], lost: Size): Level => ({ ...LACKING, tray: { kind: 'parts', sizes, lost } });

  it('passes one with one answer, where the shortest way with the wheel back takes two fewer', () => {
    expect(judge(LACKING)).toEqual([]);
    expect(faults([LACKING], [work(LACKING)])).toEqual([]);
  });

  it('says nothing of a level that has lost nothing', () => {
    expect(judge(plate('twice-the-speed'))).toEqual([]);
  });

  it('fails one with more answers than one, or none', () => {
    const many = tray([1, 1, 1, 2, 2], 2);
    expect(judge(many)[0]).toMatch(/^lacking: \d+ answers, and 1 is to$/);
    expect(judge(tray([1], 2))[0]).toBe('lacking: 0 answers, and 1 is to');
  });

  it('fails one whose wheel put back does not make it shorter by two, and says by how much it does', () => {
    // the 1 back, and the shortest way is as long as it was
    expect(judge(tray([1, 1, 1, 2], 1))).toContain(
      'lacking: with the 1 back the shortest way takes 4 wheels, and 2 or fewer are wanted',
    );
  });

  it('fails one whose shortest way with the wheel back does not use that wheel', () => {
    expect(judge(tray([1, 1, 1, 2], 4))).toContain('lacking: the shortest way with the 4 back does not use it');
  });
});

describe('what a level that may be solved any way has to be', () => {
  const judge = (level: Level) => narrow(level, answers(level));
  const budget = (par: number, cap: number): Level => ({ ...PLENTY, tray: { kind: 'budget', par, cap } });

  it('passes one with ten ways, no more than two at the fewest, and par one over the best', () => {
    expect(judge(PLENTY)).toEqual([]);
    expect(faults([PLENTY], [work(PLENTY)])).toEqual([]);
  });

  it('says nothing of a tray of parts', () => {
    expect(judge(plate('twice-the-speed'))).toEqual([]);
  });

  it('fails one with fewer ways than ten', () => {
    expect(judge(budget(3, 4))).toEqual([
      expect.stringMatching(/^plenty: \d ways within the cap, and 10 are the fewest$/),
    ]);
  });

  it('fails one with more than two ways at the fewest wheels', () => {
    const level = budget(3, 5),
      found = answers(level),
      short = found.filter((a) => wheelsOf(a).length === wheelsOf(found[0]).length);
    // another of the two, so that there are three
    expect(narrow(level, [short[0], ...found])).toEqual(['plenty: 3 ways with 2 wheels, and 2 are the most']);
  });

  it('fails a par that is not one over the best, above it or below', () => {
    expect(judge(budget(4, 5))).toEqual(['plenty: par 4 is not one over the best, 2']);
    expect(judge(budget(2, 5))).toEqual(['plenty: par 2 is not one over the best, 2']);
  });
});
