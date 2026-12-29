/** The levels, their answers, and the gate that holds both: each way it can fail is made to happen. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alike, finished } from '../scripts/alike';
import {
  changes,
  faults,
  idle,
  misdrawn,
  needless,
  loopAgainst,
  luck,
  named,
  work,
  type Answers,
  type Figures,
  type Fits,
  type Randoms,
} from '../scripts/levels';
import { Drawing } from '../src/drawing';
import {
  fraction,
  guideOf,
  isDrawn,
  loopsOf,
  onEasel,
  readLevel,
  STAGES,
  TOYS,
  type DrawnPlan,
  type HaltPlan,
  type Level,
  type Size,
} from '../src/level';
import { seeded } from '../src/random';
import { answers } from '../src/solve';
import { contentOf, type TrialFile } from '../src/trial/content';
import tried from '../scripts/trial-stamp.json';
import { allWheels, fits, ROOM_H, ROOM_W, solved, speeds, wheelsOf, type Piece } from '../src/train';
import { level as plate } from './plates';
import { LONG } from './helpers';

// Loaded inside each test and not at the top: a level the reader refuses would otherwise stop this file from loading,
// which fails no test, and the mutation gate would count it as let through.
const load = async () => (await import('../src/levels')).LEVELS;
const chapters = async () => (await import('../src/levels')).CHAPTERS;

const file = JSON.parse(readFileSync('src/answers.json', 'utf8')) as Answers;
/** The odds of solving each by luck, as the levels gate has worked them out and holds them, exactly. */
const odds = JSON.parse(readFileSync('scripts/levels-baseline.json', 'utf8')) as Randoms;

/** The chapters that bring a thing in, and those of made levels that Chris liked, which bring in nothing, and nor do those that are drawn after the first. */
const TAUGHT = [
    'Wheels',
    'The chain',
    'Rusted on',
    'The crossing',
    'All together',
    'First drawings',
    'Zen garden',
    'The picture show',
    'The hen',
    'The milk round',
    'The stamp',
    'The sewing room',
    'The bread knife',
    'The big wheel',
    'The late show',
    'The station',
    'The lift',
    'The duck crossing',
    'The heron',
  ],
  LIKED = ['Small jobs', 'Long evenings'],
  /** Those with a wheel that ticks, and what it has to stop in each. */
  STOPS = {
    'The picture show': 'show',
    'The hen': 'hen',
    'The milk round': 'milk',
    'The stamp': 'stamp',
    'The sewing room': 'sew',
    'The bread knife': 'bread',
    'The big wheel': 'wheel',
    'The late show': 'show',
    'The station': 'station',
    'The lift': 'hoist',
    'The duck crossing': 'ducks',
    'The heron': 'heron',
  },
  DRAWN = ['Doodles', 'Clean slate', 'Steady hand', 'Flourishes', 'Fine lines', 'Finishing touches'];

describe('the levels', LONG, () => {
  /** Each level's name, how many answers it has, and the wheels in the best of them. */
  const TABLE: Record<string, [name: string, answers: number, best: number][]> = {
    Wheels: [
      ['The gap', 1, 1],
      ['Round about', 1, 2],
      ['Odd and even', 1, 2],
      ['Piggyback', 1, 2],
      ['Up and over', 1, 3],
      ['Low and high', 1, 3],
      ['Which on which', 1, 4],
      ['Anything goes', 4, 3],
      ['Half measures', 1, 2],
      ['Opposite ways', 1, 3],
      ['Left over', 1, 3],
      ['Upper hand', 1, 4],
      ['Double time', 1, 4],
      ['Two at once', 1, 4],
      ['Five in hand', 1, 5],
      ['Half and whole', 1, 5],
      ['Fair wind', 1, 5],
    ],
    'The chain': [
      ['Linked', 1, 0],
      ['High wire', 1, 2],
      ['Quick step', 1, 3],
      ['Long reach', 1, 4],
      ['Two for one', 1, 3],
      ['Second helping', 1, 4],
      ['The long way', 1, 5],
      ['Tight line', 1, 5],
      ['Last of all', 1, 6],
    ],
    'Rusted on': [
      ['Stuck fast', 1, 2],
      ['On top of it', 1, 2],
      ['Old iron', 1, 2],
      ['Set in its ways', 1, 2],
      ['Dead weight', 1, 3],
      ['Any old how', 2, 3],
      ['Red dust', 1, 4],
      ['Cold shoulder', 1, 3],
      ['Hold still', 1, 3],
      ['Left out in the rain', 1, 4],
    ],
    'The crossing': [
      ['Crossed over', 1, 0],
      ['The other way about', 1, 3],
      ['Figure of eight', 1, 2],
      ['Half a mind', 1, 3],
      ['Cross as you like', 2, 2],
      ['Tangle', 1, 5],
      ['Star crossed', 1, 4],
    ],
    'All together': [
      ['Old and new', 1, 2],
      ['Back to front', 1, 3],
      ['Hand in hand', 1, 2],
      ['Have it your way', 2, 3],
      ['Both sides', 1, 4],
      ['Tight corner', 1, 3],
      ['The last word', 1, 3],
    ],
    'Small jobs': [
      ['Fork in the road', 1, 4],
      ['Lend a hand', 1, 4],
      ['Side by side', 1, 3],
      ['This and that', 1, 4],
      ['Left and right', 1, 4],
      ['Hop along', 1, 3],
      ['Four square', 1, 4],
      ['Bit by bit', 1, 4],
      ['Tried and true', 1, 4],
      ['Pull together', 1, 4],
      ['Loose ends', 1, 4],
    ],
    'Long evenings': [
      ['Hourglass', 1, 5],
      ['Corkscrew', 1, 4],
      ['Two birds', 1, 3],
      ['Even handed', 1, 4],
      ['Slow burn', 1, 3],
      ['Further afield', 1, 4],
      ['Barn door', 1, 4],
      ['Scenic route', 1, 4],
      ['Near miss', 1, 3],
      ['Out on a limb', 1, 3],
      ['Tied in knots', 1, 5],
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
      ['In the way', 1, 3],
      ['Nice and easy', 1, 3],
      ['Stay put', 1, 4],
      ['Low road', 1, 2],
      ['Cross purposes', 1, 2],
      ['High road', 1, 3],
      ['Close shave', 1, 3],
      ['Twist', 1, 3],
      ['Three to one', 1, 3],
      ['Pass it on', 1, 3],
    ],
    'Clean slate': [
      ['Cold start', 1, 4],
      ['Stepping up', 1, 4],
      ['Daisy chain', 1, 3],
      ['Slow and steady', 1, 3],
      ['Change of heart', 1, 3],
      ['Short cut', 1, 3],
      ['Long shot', 1, 3],
      ['Small hours', 1, 3],
      ['Three of a kind', 1, 3],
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
      ['Full tilt', 1, 4],
      ['Belt and braces', 1, 4],
      ['Rust and ruin', 1, 4],
      ['Sore thumb', 1, 4],
      ['Sleight of hand', 1, 4],
      ['By candlelight', 1, 4],
      ['Next in line', 1, 4],
      ['Crooked mile', 1, 4],
      ['Blank page', 1, 4],
      ['Long haul', 1, 4],
      ['Three times over', 1, 4],
      ['Double cross', 1, 4],
    ],
    'Fine lines': [
      ['Weathered', 1, 5],
      ['Old friend', 1, 5],
      ['Round the houses', 1, 4],
      ['Idle hands', 1, 4],
      ['Lights out', 1, 4],
      ['Cross country', 1, 4],
      ['Far and wide', 1, 4],
      ['Rough company', 1, 4],
      ['Second thoughts', 1, 4],
      ['Night shift', 1, 4],
      ['Odd one out', 1, 4],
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
    'The picture show': [
      ['Curtain up', 1, 2],
      ['Popcorn', 1, 3],
      ['Slow motion', 1, 3],
      ['Double bill', 1, 4],
      ['The big picture', 1, 4],
      ['Final reel', 1, 5],
    ],
    'The hen': [
      ['Good morning', 1, 2],
      ['Half a dozen', 1, 2],
      ['New laid', 1, 3],
      ['Free range', 1, 3],
      ['Handle with care', 1, 4],
      ['Nest egg', 1, 4],
    ],
    'The milk round': [
      ['First pint', 1, 2],
      ['Gold top', 1, 2],
      ['On the doorstep', 1, 3],
      ['Extra pint', 1, 3],
      ['Cream of the crop', 1, 4],
      ['No use crying', 1, 4],
    ],
    'The stamp': [
      ['Wait for it', 1, 3],
      ['Fresh batch', 1, 4],
      ['Take your time', 1, 3],
      ['Sugar rush', 1, 3],
      ['Piece of cake', 1, 5],
      ['Icing on the cake', 1, 4],
    ],
    'The sewing room': [
      ['Running stitch', 1, 3],
      ['Loose thread', 1, 3],
      ['Hemmed in', 1, 3],
      ['Seam by seam', 1, 4],
      ['Tailor made', 1, 4],
      ['A stitch in time', 1, 4],
    ],
    'The bread knife': [
      ['Fresh loaf', 1, 3],
      ['Thick or thin', 1, 3],
      ['Upper crust', 1, 4],
      ['Daily bread', 1, 4],
      ['Not a crumb', 1, 4],
      ['Sliced bread', 1, 4],
    ],
    'The big wheel': [
      ['Roll up', 1, 4],
      ['Up she goes', 1, 4],
      ['One at a time', 1, 5],
      ['Head for heights', 1, 5],
      ['Round again', 1, 5],
      ['Top of the world', 1, 5],
    ],
    'The late show': [
      ['Matinee', 1, 3],
      ['Second house', 1, 3],
      ['Silent film', 1, 4],
      ['Intermission', 1, 5],
      ['Cliffhanger', 1, 4],
      ['Happy ending', 1, 4],
    ],
    'The station': [
      ['Mind the gap', 1, 4],
      ['Right on time', 1, 4],
      ['Branch line', 1, 6],
      ['All aboard', 1, 6],
      ['Change here', 1, 5],
      ['End of the line', 1, 5],
    ],
    'The lift': [
      ['Going up', 1, 6],
      ['Doors closing', 1, 6],
      ['Room for one more', 1, 6],
      ['Mind your step', 1, 6],
      ['Top floor', 1, 6],
      ['Up on the roof', 1, 6],
    ],
    'The duck crossing': [
      ['In a row', 1, 5],
      ['Look both ways', 1, 5],
      ['Quack of dawn', 1, 5],
      ['Ugly duckling', 1, 5],
      ['Water off a duck', 1, 6],
      ['Safe across', 1, 6],
    ],
    'The heron': [
      ['First light', 1, 5],
      ['Early bird', 1, 5],
      ['Slippery', 1, 6],
      ['Big fish', 1, 6],
      ['The one that got away', 1, 6],
      ['Catch of the day', 1, 6],
    ],
  };
  const ROWS = Object.values(TABLE).flat();

  it('are the table, in order, each a level the reader takes', async () => {
    const LEVELS = await load();
    expect(LEVELS.map((l) => l.name)).toEqual(ROWS.map(([name]) => name));
    expect(LEVELS[0].id).toBe('the-gap');
    expect(LEVELS.at(-1)!.id).toBe('catch-of-the-day');
    for (const level of LEVELS) expect(readLevel(level)).toEqual(level);
    expect(LEVELS.filter((l) => l.tray.kind === 'budget').map((l) => l.name)).toEqual([
      'Anything goes',
      'Opposite ways',
      'Any old how',
      'Cross as you like',
      'Have it your way',
    ]);
  });

  it('are in chapters, each with what it is named for on every level, and no level solved without it', async () => {
    const all = await chapters();
    expect(all.map(({ name, levels }) => [name, levels.length])).toEqual(
      Object.entries(TABLE).map(([name, rows]) => [name, rows.length]),
    );
    const [wheels, linked, rusted, crossing, together] = all.map(({ levels }) => levels),
      its = (...names: string[]) => all.filter(({ name }) => names.includes(name)).flatMap(({ levels }) => levels),
      stopping = its(...Object.keys(STOPS)),
      zen = its('Zen garden');
    for (const l of all.flatMap(({ levels }) => levels)) expect(l.steps, l.id).toBe(stopping.includes(l) ? 1 : 0);
    for (const l of stopping) {
      expect(l.rusted, l.id).toEqual([]);
      // whole wheels go everywhere the one that ticks does and none of them will do, which was what was wrong with it before it had this to do
      expect(needless(l), l.id).toEqual([]);
      expect(answers({ ...l, chains: 0 }).length, l.id).toBe(l.chains ? 0 : 1);
    }
    for (const [name, kind] of Object.entries(STOPS)) for (const l of its(name)) expect(l.rig?.kind, l.id).toBe(kind);
    // wheels alone come first there, then a chain, and then a belt
    expect([its('The picture show'), its('The hen'), its('The milk round')].map((all) => new Set(all.map((l) => l.chains && (l.crossed ? 'belt' : 'chain'))))).toEqual([new Set([0]), new Set(['chain']), new Set(['belt'])]); // prettier-ignore
    // and no film is shown twice
    const films = its('The picture show', 'The late show').map((l) => (l.rig as HaltPlan).film);
    expect(new Set(films).size).toBe(films.length);
    for (const l of [...wheels, ...linked]) expect([l.crossed, l.rusted], l.id).toEqual([false, []]);
    for (const l of wheels) expect(l.chains, l.id).toBe(0);
    for (const l of [...linked, ...crossing, ...together]) {
      expect(l.chains, l.id).toBe(1);
      expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
    }
    for (const l of crossing) {
      expect([l.crossed, l.rusted], l.id).toEqual([true, []]);
      // the same loop with no cross in it turns the last wheel the wrong way
      const right = new Set(answers(l).map((a) => JSON.stringify(a)));
      expect(
        answers({ ...l, crossed: false }).filter((a) => right.has(JSON.stringify(a))),
        l.id,
      ).toEqual([]);
    }
    for (const l of [...rusted, ...together]) expect(l.rusted.length, l.id).toBeGreaterThan(0);
    // every one of the second part draws, on an easel, and no other does; what stops is on one too, but for the stamp; and what loop it has is needed
    const drawn = its('First drawings', ...DRAWN, 'Zen garden');
    for (const l of all.flatMap(({ levels }) => levels))
      expect([l.rig !== null && isDrawn(l.rig), onEasel(l)], l.id).toEqual([drawn.includes(l), drawn.includes(l) || (stopping.includes(l) && l.rig!.kind !== 'stamp')]); // prettier-ignore
    for (const l of drawn.filter(({ chains }) => chains)) expect(answers({ ...l, chains: 0 }), l.id).toEqual([]);
    // the gardens have only their stones to go by, and no other level does without its picture
    for (const l of drawn) expect(guideOf(l), l.id).toBe(zen.includes(l) ? 'stones' : 'pressed');
    // and both kinds of loop are in what brings them together
    expect(new Set(together.map((l) => l.crossed))).toEqual(new Set([true, false]));
  });

  it('have chapters that bring in nothing, each level of them with its loop needed and none nearly another', async () => {
    const all = (await chapters()).flatMap(({ name, levels }) =>
        levels.map((l) => ({ l, name, done: finished(l, file[l.id][0]) })),
      ),
      made = (name: string) => [...LIKED, ...DRAWN].includes(name);
    expect(all.filter(({ name }) => made(name))).toHaveLength(22 + 63);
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

  it('have in the chapter with the stamp the five that were tried and liked, the same plates in the same order', async () => {
    const stopping = (await chapters())
        .find(({ name }) => name === 'The stamp')!
        .levels.filter((l) => l.id !== 'sugar-rush'),
      { content } = contentOf(tried as unknown as TrialFile);
    const plates = (levels: readonly Level[]) => levels.map((l) => ({ ...l, id: '', name: '', tells: '' }));
    expect(plates(stopping)).toEqual(plates(content.levels));
    // and a player who has not met the wheel that ticks is told where it goes, on the first level there is of it and no other
    const { PARTS } = await import('../src/levels');
    const told = PARTS[2].chapters.flatMap(({ levels }) => levels).map(({ tells }) => tells !== '');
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

  it('set something else working on each toy than on the one before it, and each thing on two to four of them', async () => {
    const { PARTS } = await import('../src/levels'),
      toys = PARTS[0].chapters.flatMap(({ levels }) => levels),
      what = toys.map((l) => l.toy ?? l.rig!.kind),
      often = new Map<string, number>();
    what.forEach((kind, i) => {
      often.set(kind, (often.get(kind) ?? 0) + 1);
      expect(kind, toys[i].id).not.toBe(what[i - 1]);
    });
    // every one there is, so that none is lost
    expect([...often.keys()].sort()).toEqual([...TOYS, 'cakes', 'trains', ...STAGES].sort());
    for (const [kind, n] of often) {
      expect(n, kind).toBeGreaterThanOrEqual(2);
      expect(n, kind).toBeLessThanOrEqual(4);
    }
  });

  it('draw something else on every one that draws, and are never more than three running drawn on the same thing', async () => {
    const { PARTS } = await import('../src/levels'),
      drawn = PARTS[1].chapters.flatMap(({ levels }) => levels),
      sorts: string[] = [],
      seen = new Map<string, string>();
    for (const l of drawn) {
      const rig = l.rig as DrawnPlan;
      // a picture by its name, and a pattern by how many loops there are in it and what makes them
      const what =
        rig.kind === 'draughtsman'
          ? rig.picture
          : JSON.stringify([
              rig.kind,
              ...rig.cranks.map((crank, i) => [
                rig.kind === 'slate'
                  ? loopsOf(rig, crank, l.dials[i].want).n
                  : Math.round(new Drawing(rig, l).cranks[i].again),
                Math.round(rig.kind === 'slate' ? crank.out : 0),
                ...crank.pens.map(({ swing, across }) => [Math.round(swing), across]),
              ]),
            ]);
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
      ['Toys', [...TAUGHT.slice(0, 5), ...LIKED]],
      ['Drawings', ['First drawings', ...DRAWN, 'Zen garden']],
      ['Stop and start', Object.keys(STOPS)],
    ]);
    expect(PARTS.flatMap(({ chapters }) => chapters)).toEqual(CHAPTERS);
    const [toys, drawings, stopping] = PARTS.map(({ chapters }) => chapters.flatMap(({ levels }) => levels));
    // as many of each, by plans/full.md
    expect([toys.length, drawings.length, stopping.length]).toEqual([72, 72, 72]);
    // each sets something working that is not a drawing, or else is one
    for (const l of toys) expect(l.toy !== null || (l.rig !== null && !isDrawn(l.rig)), l.id).toBe(true);
    for (const l of drawings) expect(l.rig !== null && isDrawn(l.rig), l.id).toBe(true);
    for (const l of stopping) expect(l.steps, l.id).toBe(1);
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
      'round-about',
      'odd-and-even',
      'piggyback',
      'up-and-over',
      'low-and-high',
      'which-on-which',
      'anything-goes',
      'left-over',
      'linked',
      'high-wire',
      'stuck-fast',
      'any-old-how',
      'crossed-over',
      'cross-as-you-like',
      'have-it-your-way',
      'first-flower',
      'snowflake',
      'curiosity',
      'curtain-up',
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
      // but in the part that stops and starts it is the first chapter that is, and the two after it nearly; those behind the stamp bring in a machine
      // and nothing that goes on the plate, so all that is asked of them is what is asked of every one there, that no level is fewer pieces than the one before
      const least = !(name in STOPS) || name === 'The picture show' ? 0.15 : name === 'The stamp' ? 0.02 : ['The hen', 'The milk round'].includes(name) ? 0.08 : 0; // prettier-ignore
      if (name in STOPS && name !== 'The stamp') {
        const pieces = levels.map(({ id }) => file[id][0].length);
        expect(pieces, name).toEqual([...pieces].sort((a, b) => a - b));
        expect(pieces[0], name).toBeLessThan(pieces.at(-1)!);
      }
      expect(odds[levels[0].id], name).toBeGreaterThan(least);
      expect(odds[levels.at(-1)!.id], name).toBeLessThan(0.02);
    }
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
        expect(solved(level, placed), level.id).toBe(true);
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
    const own = LEVELS.find((l) => l.id === 'anything-goes')!;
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
    const wire = (await load()).find((l) => l.id === 'high-wire')!,
      { rig } = wire;
    if (rig?.kind !== 'trains') throw new Error('no trains');
    const up = (run: typeof rig.red) => run.map((s) => ({ ...s, at: [s.at[0], s.at[1] + 3] as [number, number] }));
    expect(idle([wire])).toEqual([]);
    const over = idle([{ ...wire, rig: { ...rig, red: up(rig.red), blue: up(rig.blue) } }]);
    expect(over.length).toBeGreaterThan(0);
    for (const line of over) expect(line).toMatch(/^high-wire: .+/);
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
