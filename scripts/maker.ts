/**
 * The working of the maker: plates that have their answer because they were
 * built from it, and a pretend player that says how each would play.
 * `make.ts` is the command.
 *
 * A train is listed first, by arithmetic alone: which wheel is turned by
 * which, and how, and so how fast each dial would go. Its holes are then laid
 * out a step at a time, each asked of `fits`, and holes are added where a
 * wheel of the tray would go and lead nowhere. What comes out is held to one
 * bar by `judge`, which the old way of searching can be held to as well.
 *
 * The search goes by ideas and not by plates: what is joined to what and what is
 * asked, each taken once, for left to itself the search makes one puzzle laid
 * out a great many ways. `carriers` says which machines and toys a plate has
 * room for, and `pool.ts` works through them all for the trial.
 *
 * Everything left to chance comes from the `Random` handed in, and how long
 * to go on is the caller's to say, so that the same things asked give the
 * same plates.
 */
import { fraction, inRoom, isDrawn, readLevel, sameFraction, SIZES } from '../src/level';
import type { Fraction, Level, Point, RigPlan, Size, Step, Tier, ToyKind } from '../src/level';
import { LEVELS } from '../src/levels';
import { seeded, type Random } from '../src/random';
import type { Room } from '../src/room';
import { amiss, seat } from '../src/seat';
import { answers } from '../src/solve';
import { LEAST_ROOM, seen, stand } from '../src/stand';
import {
  allWheels,
  chainsOf,
  fits,
  isChain,
  meshes,
  ROOM_H,
  ROOM_W,
  same,
  solved,
  speeds,
  stands,
  wanted,
  wheelsOf,
  type Chain,
  type Part,
  type Piece,
} from '../src/train';
import { PLATE, UNIT } from '../src/view';
import { faults, idle, luck } from './levels';

/** Every speed the line under the plate has words for, either way round: `src/words.ts` has them, and a test holds these to it. */
export const PACES: readonly (readonly [n: number, d: number])[] = [
  [1, 1],
  [1, 2],
  [1, 4],
  [2, 3],
  [2, 1],
  [3, 1],
];
const paced = ({ n, d }: Fraction) => PACES.some((p) => p[0] === Math.abs(n) && p[1] === d);

export type Link = 'none' | 'chain' | 'belt';

/** What is to be made. */
export interface Job {
  /** How many wheels the best answer has. */
  readonly wheels: number;
  readonly link: Link;
  /** How many wheels are rusted on. */
  readonly rusted: number;
  readonly goals: 1 | 2;
  /** The speed each dial is to have; null where any there are words for will do. */
  readonly wants: readonly Fraction[] | null;
  /** The most answers there may be. */
  readonly answers: number;
  /** How many wheels the tray has over what an answer takes. A budget has none to count. */
  readonly spare: number;
  /** Where the tray is a budget. */
  readonly budget: { readonly par: number; readonly cap: number } | null;
  /** The sizes a wheel may be. */
  readonly sizes: readonly Size[];
  /** The most holes that are there to mislead. */
  readonly temptations: number;
  /** The least room there may be for the toy, as `stand` measures it. */
  readonly room: number;
  /** The fewest tiers the best answer uses. */
  readonly tiers: 1 | 2;
  /** The odds of coming on it by luck that it has to lie between. */
  readonly luck: readonly [least: number, most: number];
  /** How many ways a train is laid out, of which the one that keeps to the fewest rows is taken. */
  readonly compact: number;
  /** The level it is a new plate for, whose name and toy or rig it keeps. */
  readonly keep: Level | null;
}

export const anyJob = (more: Partial<Job> = {}): Job => ({
  wheels: 3,
  link: 'none',
  rusted: 0,
  goals: 1,
  wants: null,
  answers: 1,
  spare: 1,
  budget: null,
  sizes: [1, 2, 3],
  temptations: 3,
  room: 16,
  tiers: 1,
  luck: [0, 1],
  compact: 1,
  keep: null,
  ...more,
});

/** How a wheel is turned by the one before it: in its teeth, on its shaft, or by the chain or the belt. */
export type How = 'mesh' | 'stack' | 'link';

/** A wheel of a train, and which turns it: 0 is the spring's, and the nodes are numbered from one. */
export interface Node {
  readonly parent: number;
  readonly how: How;
  readonly size: Size;
  readonly tier: Tier;
  readonly rusted: boolean;
}

/** A dial's wheel, and what turns it. It goes on the tier of what turns it. */
export interface End {
  readonly from: number;
  readonly how: 'mesh' | 'link';
  readonly size: Size;
}

export interface Train {
  readonly nodes: readonly Node[];
  readonly dials: readonly End[];
  /** The speed each dial would have. */
  readonly wants: readonly Fraction[];
}

/** How fast a wheel goes that is turned so by one of this speed and size. */
function turned(level: { crossed: boolean }, from: Fraction, size: number, how: How, to: number): Fraction {
  if (how === 'stack') return from;
  const way = how === 'mesh' || level.crossed ? -1 : 1;
  return fraction(way * from.n * size, from.d * to);
}

/**
 * Every train there is of so many wheels from these sizes, with the one chain where the job has one, up to as many
 * rusted wheels as it has, and a branch to a second dial where it has two. One is given for each way of ending it that
 * turns the dials at speeds the job will take.
 */
export function trains(job: Job, told: (train: Train) => void): void {
  const crossed = job.link === 'belt';
  const nodes: Node[] = [],
    speed: Fraction[] = [fraction(1, 1)],
    size: Size[] = [1],
    tier: Tier[] = [0];
  /** Whether a chained wheel would be in teeth, were these two joined so. */
  const meshedAt = (k: number) => nodes.some((n, i) => n.how === 'mesh' && (n.parent === k || i + 1 === k));
  const linkedAt = (k: number) => nodes.some((n, i) => n.how === 'link' && (n.parent === k || i + 1 === k));
  const stacked = (k: number) =>
    k > 0 && (nodes[k - 1].how === 'stack' || nodes.some((n) => n.parent === k && n.how === 'stack'));
  let linked = false;

  const ends = (from: number, last: boolean): [End, Fraction][] => {
    const out: [End, Fraction][] = [],
      want = job.wants?.[last ? job.goals - 1 : 0];
    for (const how of ['mesh', 'link'] as const) {
      if (how === 'link' && (job.link === 'none' || linked || meshedAt(from))) continue;
      if (how === 'mesh' && linkedAt(from)) continue;
      for (const to of want ? SIZES : job.sizes) {
        const at = turned({ crossed }, speed[from], size[from], how, to);
        if (want ? sameFraction(at, want) : paced(at)) out.push([{ from, how, size: to }, at]);
      }
    }
    return out;
  };

  /** The dials, on the ends of the trunk and of the branch. */
  const finish = (trunk: number, branch: number) => {
    const at = job.goals === 1 ? [trunk] : [trunk, branch];
    const each = (i: number, dials: End[], wants: Fraction[]) => {
      if (i === at.length) {
        const chain = nodes.some((n) => n.how === 'link') || dials.some((d) => d.how === 'link');
        if (chain === (job.link !== 'none')) told({ nodes: [...nodes], dials, wants });
        return;
      }
      for (const [end, want] of ends(at[i], i > 0)) {
        const was = linked;
        linked ||= end.how === 'link';
        each(i + 1, [...dials, end], [...wants, want]);
        linked = was;
      }
    };
    each(0, [], []);
  };

  /** One more wheel, turned by the one at `from`: every way there is, and `then` with it on. */
  const grow = (from: number, rusted: boolean, then: (k: number) => void) => {
    for (const how of ['mesh', 'stack', 'link'] as const) {
      if (how === 'link' && (job.link === 'none' || linked || meshedAt(from))) continue;
      if (how === 'mesh' && linkedAt(from)) continue;
      // two tiers to a hole, and nothing on the spring; a rusted wheel is the lower of two, or nothing goes under it
      if (how === 'stack' && (from === 0 || stacked(from))) continue;
      const up = how === 'stack' ? ((1 - tier[from]) as Tier) : tier[from];
      if (how === 'stack' && ((rusted && up === 1) || (nodes[from - 1].rusted && tier[from] === 1))) continue;
      for (const s of rusted ? ([1, 2] as const) : job.sizes) {
        const k = nodes.push({ parent: from, how, size: s, tier: up, rusted });
        speed[k] = turned({ crossed }, speed[from], size[from], how, s);
        size[k] = s;
        tier[k] = up;
        const was = linked;
        linked ||= how === 'link';
        then(k);
        linked = was;
        nodes.pop();
      }
    }
  };

  /** The trunk to the first dial: so many of the player's wheels, and any rusted ones among them. */
  const trunk = (k: number, wheels: number, rust: number) => {
    const rest = job.wheels - wheels;
    if (job.goals === 1) {
      if (!rest) finish(k, k);
    } else {
      // a branch of what is left, from anywhere along the trunk
      const branch = (from: number, more: number, rusted: number) => {
        if (!more) finish(k, from);
        else grow(from, false, (next) => branch(next, more - 1, rusted));
      };
      for (let j = 0; j <= k; j++) if (rest || j !== k) branch(j, rest, rust);
    }
    if (rest) grow(k, false, (next) => trunk(next, wheels + 1, rust));
    if (rust < job.rusted && (rest || job.goals === 1)) grow(k, true, (next) => trunk(next, wheels, rust + 1));
  };
  trunk(0, 0, 0);
}

const pick = <T>(of: readonly T[], random: Random): T => of[Math.floor(random() * of.length)];

function shuffled<T>(of: readonly T[], random: Random): T[] {
  const out = [...of];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * What a train is as a puzzle, whatever plate it is laid on: what turns what, and how, whether each step goes to a
 * larger wheel or a smaller, what is rusted, the speeds asked for and the loop there is. Not how large, and not on which
 * tier. It is read as a tree from the spring, with the children of each wheel put in order, so that how the wheels and
 * dials happen to be numbered makes no difference.
 */
export function idea(train: Train, link: Link): string {
  const sizeOf = (k: number) => (k ? train.nodes[k - 1].size : 1);
  const under = (k: number): string =>
    [
      ...train.nodes.flatMap((n, i) =>
        n.parent === k
          ? [`${n.how}${n.how === 'stack' ? '' : Math.sign(n.size - sizeOf(k))}${n.rusted ? 'r' : ''}(${under(i + 1)})`]
          : [],
      ),
      ...train.dials.flatMap((d, i) => (d.from === k ? [`dial ${d.how} ${train.wants[i].n}/${train.wants[i].d}`] : [])),
    ]
      .sort()
      .join(',');
  return `${link}:${under(0)}`;
}

export interface Idea {
  readonly key: string;
  /** Some of the trains that are this idea, each as likely to be among them as any other. */
  readonly trains: readonly Train[];
}

/** How many of the trains of an idea are kept to be laid out. */
const KEPT = 40;

/** A train with nothing in it to find: wheels in a row, all of one size, to the one dial. */
const plain = ({ nodes, dials }: Train) =>
  dials.length === 1 &&
  dials[0].how === 'mesh' &&
  nodes.every((n) => n.how === 'mesh') &&
  new Set(nodes.map((n) => n.size)).size < 2;

/** Every idea there is for a job, each once, in an order that is the seed's. */
export function ideas(job: Job, random: Random): Idea[] {
  const found = new Map<string, { trains: Train[]; seen: number }>();
  trains(job, (train) => {
    if (plain(train)) return;
    // the trains of a job with a rusted wheel take in those with none, which are another job's
    if (train.nodes.filter((n) => n.rusted).length !== job.rusted) return;
    if (job.tiers === 2 && !train.nodes.some((n) => n.how === 'stack')) return;
    const key = idea(train, job.link);
    let of = found.get(key);
    if (!of) found.set(key, (of = { trains: [], seen: 0 }));
    of.seen++;
    if (of.trains.length < KEPT) of.trains.push(train);
    else {
      const at = Math.floor(random() * of.seen);
      if (at < KEPT) of.trains[at] = train;
    }
  });
  return shuffled([...found], random).map(([key, { trains: of }]) => ({ key, trains: of }));
}

/** The ways one hole can be from another, so far apart exactly: along a row or a column, or on a 3-4-5. */
function meshed(far: number): Point[] {
  const out: Point[] = [
    [far, 0],
    [-far, 0],
    [0, far],
    [0, -far],
  ];
  if (far === 5) for (const x of [3, -3]) for (const y of [4, -4]) out.push([x, y], [y, x]);
  return out;
}

/** The ways a chain may go: any distance, and mostly along a row or a column, which is how it is read. */
function chained(random: Random): Point[] {
  const straight = [3, 4, 5, 6, 7, 8].flatMap(meshed);
  const slant: Point[] = [2, -2, 3, -3, 4, -4].flatMap((x) => [2, -2, 4, -4, 6, -6].map((y): Point => [x, y]));
  return [...shuffled(straight, random).slice(0, 8), ...shuffled(slant, random).slice(0, 4)];
}

const apart = (holes: readonly Point[], [x, y]: Point) => holes.every(([u, v]) => (x - u) ** 2 + (y - v) ** 2 >= 4);

/** Whether holes with wheels this large in them lie within one room. */
function roomy(wheels: readonly (readonly [Point, number])[]): boolean {
  return ([0, 1] as const).every((k) => {
    const lo = Math.min(...wheels.map(([p, s]) => p[k] - s)),
      hi = Math.max(...wheels.map(([p, s]) => p[k] + s));
    return hi - lo <= (k ? ROOM_H : ROOM_W);
  });
}

/** A plate with nothing fixed on it, for asking the rules of wheels that are being laid out. */
const bare = (holes: readonly Point[], middle: Point, crossed: boolean): Level => ({
  id: 'laid',
  name: 'Laid',
  holes,
  dials: [],
  middle,
  tray: { kind: 'budget', par: 1, cap: 99 },
  chains: 1,
  steps: 0,
  crossed,
  rusted: [],
  tells: '',
  toy: null,
  rig: null,
  waits: false,
});

/** A train with its holes found: the spring's hole first, then a hole for each node and dial that has one of its own. */
export interface Laid {
  readonly holes: readonly Point[];
  /** The hole of the spring's and of each node, and after them of each dial. */
  readonly at: readonly number[];
}

/** How many places are tried before a train is given up as not to be laid. */
const PATIENCE = 400;

/** A place for every wheel of a train, one step at a time and back again where there is none. */
export function layout(train: Train, crossed: boolean, random: Random): Laid | null {
  const { nodes, dials } = train;
  const holes: Point[] = [[0, 0]],
    at = [0],
    size: number[] = [1],
    on: Piece[] = [];
  let tries = 0;
  const steps = [
    ...nodes,
    ...dials.map(({ from, how, size: s }) => ({
      parent: from,
      how,
      size: s,
      tier: from ? nodes[from - 1].tier : 0,
      rusted: false,
    })),
  ];
  const place = (i: number): boolean => {
    if (i === steps.length) return true;
    const { parent, how, size: s, tier } = steps[i];
    const from = at[parent],
      [x, y] = holes[from];
    const ways =
      how === 'stack'
        ? [[0, 0] as Point]
        : how === 'mesh'
          ? shuffled(meshed(size[parent] + s), random)
          : chained(random);
    for (const [dx, dy] of ways) {
      if (++tries > PATIENCE) return false;
      const to: Point = [x + dx, y + dy];
      if (how !== 'stack' && !apart(holes, to)) continue;
      const hole = how === 'stack' ? from : holes.length;
      const all = how === 'stack' ? holes : [...holes, to];
      const wheels = [...at.map((h, k): [Point, number] => [holes[h], size[k]]), [to, s] as [Point, number]];
      if (!roomy(wheels)) continue;
      const level = bare(all, to, crossed);
      const wheel: Part = { hole, tier, size: s };
      if (fits(level, on, wheel)) continue;
      const added: Piece[] = [wheel];
      if (how === 'link') {
        const chain: Chain = { tier, from: Math.min(from, hole), to: Math.max(from, hole) };
        if (fits(level, [...on, wheel], chain)) continue;
        added.push(chain);
      }
      if (how !== 'stack') holes.push(to);
      at.push(hole);
      size.push(s);
      on.push(...added);
      if (place(i + 1)) return true;
      on.length -= added.length;
      size.pop();
      at.pop();
      if (how !== 'stack') holes.pop();
    }
    return false;
  };
  return place(0) ? { holes, at } : null;
}

/** How much of a plate holes take, the rows counted twice over: what is carried goes above a puzzle or below it. */
function spread({ holes }: Laid): number {
  const [w, h] = ([0, 1] as const).map(
    (k) => Math.max(...holes.map((p) => p[k])) - Math.min(...holes.map((p) => p[k])),
  );
  return (w + 3) * (h + 2) ** 2;
}

/** The most compact of so many ways of laying a train out, or none. */
function laidFrom(job: Job, train: Train, random: Random): Laid | null {
  let best: Laid | null = null;
  for (let k = 0; k < job.compact; k++) {
    const laid = layout(train, job.link === 'belt', random);
    if (laid && (!best || spread(laid) < spread(best))) best = laid;
  }
  return best;
}

/** A plate and the answer it was built round, before it is judged. */
export interface Draft {
  readonly level: Level;
  readonly answer: readonly Piece[];
}

/** What a plate is for, where it is for no level there is: a toy, any one, for its room to be measured by. */
const ANYTHING = 'bell';

const half = (v: number) => Math.round(v * 2) / 2;

/**
 * The level a laid train is, and the holes that are there besides: the spring's hole first, then the dials', the rusted
 * wheels' and the rest, with its middle in the middle of what an answer covers.
 */
export function draft(job: Job, train: Train, laid: Laid, extra: readonly Point[] = []): Draft {
  const { nodes, dials } = train,
    keep = job.keep;
  const dialHole = dials.map((_, i) => laid.at[nodes.length + 1 + i]),
    rustHole = nodes.flatMap((n, k) => (n.rusted ? [laid.at[k + 1]] : [])),
    order = [0, ...dialHole, ...rustHole];
  const all = [...laid.holes, ...extra];
  for (let h = 0; h < all.length; h++) if (!order.includes(h)) order.push(h);
  const now = (h: number) => order.indexOf(h);
  const low = ([0, 1] as const).map((k) => Math.min(...all.map((p) => p[k])));
  const holes = order.map((h): Point => [all[h][0] - low[0], all[h][1] - low[1]]);
  const sizeAt = (k: number) =>
    k === 0 ? 1 : k <= nodes.length ? nodes[k - 1].size : dials[k - nodes.length - 1].size;
  const middle = ([0, 1] as const).map((i) => {
    const ends = laid.at.map((h, k) => [all[h][i] - low[i] - sizeAt(k), all[h][i] - low[i] + sizeAt(k)]);
    return half((Math.min(...ends.map((e) => e[0])) + Math.max(...ends.map((e) => e[1]))) / 2);
  }) as [number, number];

  const answer: Piece[] = [];
  const link = (from: number, to: number, tier: Tier) => {
    const [a, b] = [now(laid.at[from]), now(laid.at[to])];
    return { tier, from: Math.min(a, b), to: Math.max(a, b) };
  };
  let chain = null as Chain | null;
  nodes.forEach((n, k) => {
    if (!n.rusted) answer.push({ hole: now(laid.at[k + 1]), tier: n.tier, size: n.size });
    if (n.how === 'link') chain = link(n.parent, k + 1, n.tier);
  });
  dials.forEach((d, i) => {
    if (d.how === 'link') chain = link(d.from, nodes.length + 1 + i, d.from ? nodes[d.from - 1].tier : 0);
  });
  if (chain) answer.push(chain);

  const sizes = wheelsOf(answer)
    .map((p) => p.size)
    .sort();
  const level: Level = {
    id: keep?.id ?? 'new',
    name: keep?.name ?? 'New',
    holes,
    dials: dials.map((d, i) => ({
      hole: i + 1,
      want: train.wants[i],
      tier: d.from ? nodes[d.from - 1].tier : 0,
      size: d.size,
    })),
    middle,
    tray: job.budget ? { kind: 'budget', ...job.budget } : { kind: 'parts', sizes },
    chains: job.link === 'none' ? 0 : 1,
    steps: 0,
    crossed: job.link === 'belt',
    rusted: nodes.flatMap((n, k) => (n.rusted ? [{ hole: now(laid.at[k + 1]), tier: n.tier, size: n.size }] : [])),
    tells: keep?.tells ?? '',
    toy: keep ? keep.toy : ANYTHING,
    rig: null,
    waits: false,
  };
  return { level, answer };
}

/** A draft with these sizes to spare in its tray. */
function spared(job: Job, made: Draft, spare: readonly Size[]): Draft {
  const { tray } = made.level;
  if (job.budget || tray.kind !== 'parts') return made;
  return { ...made, level: { ...made.level, tray: { kind: 'parts', sizes: [...tray.sizes, ...spare].sort() } } };
}

const sameSet = (a: readonly Piece[], b: readonly Piece[]) =>
  a.length === b.length && a.every((p) => b.some((q) => same(p, q)));

/** The key of a set of pieces, whatever order they went on in. */
const keyOf = (pieces: readonly Piece[]) =>
  pieces
    .map((p) => (isChain(p) ? `c${p.tier}.${p.from}.${p.to}` : `${p.hole}.${p.tier}.${p.size}`))
    .sort()
    .join(' ');

/**
 * The answers there are, where the plate has no more of them than it may, none with fewer wheels than asked, and among
 * them the one it was built from; or what is wrong. The cheaper questions are asked first.
 */
export function answered(job: Job, level: Level, built: readonly Piece[] | null): Piece[][] | string {
  if (stands(level)) return 'stands';
  const start = speeds(level, []);
  if (start === 'locked' || level.dials.some(({ hole }) => start[hole])) return 'turns bare';
  if (job.wheels && answers(level, job.wheels - 1).length) return 'fewer wheels';
  const all = answers(level);
  if (!all.length) return 'no answer';
  if (all.length > job.answers) return 'answers';
  if (wheelsOf(all[0]).length !== job.wheels) return 'fewer wheels';
  if (built && !all.some((a) => sameSet(a, built))) return 'not its own';
  if (level.chains) {
    if (answers({ ...level, chains: 0 }).length) return 'no need of the chain';
    if (level.crossed) {
      const right = new Set(all.map(keyOf));
      if (answers({ ...level, crossed: false }).some((a) => right.has(keyOf(a)))) return 'no need of the cross';
    }
  }
  if (new Set(wheelsOf(all[0]).map((p) => p.tier)).size < job.tiers) return 'tiers';
  return all;
}

/** How far out of the middle a plate is slid, of these, for the room its toy wants. */
const SLIDES: readonly Point[] = [0, 0.5, -0.5, 1, -1].flatMap((dx) => [0, 1, -1, 2, -2].map((dy): Point => [dx, dy]));

/** Whether every wheel of the answer, and every one that is the level's, is still in the room about this middle. */
const inside = (level: Level, answer: readonly Piece[], middle: Point) =>
  level.holes.every((hole) => inRoom(middle, hole, 1)) &&
  allWheels(level, answer).every((p) => inRoom(middle, level.holes[p.hole], p.size));

/** A level with its toy's room, slid about until there is enough of it; null where there never is. */
function roomFor(asked: number, level: Level, answer: readonly Piece[]): { level: Level; room: number } | null {
  const need = Math.max(asked, LEAST_ROOM),
    [mx, my] = level.middle;
  for (const [dx, dy] of SLIDES) {
    const middle: Point = [mx + dx, my + dy];
    if (!inside(level, answer, middle)) continue;
    const slid = { ...level, middle },
      at = stand(slid);
    if (at && at.r >= need) return { level: slid, room: at.r };
    // nowhere near it, and a little to one side will not help
    if (!at || at.r < need * 0.6) return null;
  }
  return null;
}

/** The points a rig is placed by, moved by `to`. */
function moved(rig: RigPlan, to: (at: Point) => Point): RigPlan {
  const run = (steps: readonly Step[]) => steps.map((s) => ({ ...s, at: to(s.at) }));
  if (rig.kind === 'cakes') return { ...rig, belt: run(rig.belt), star: run(rig.star) };
  if (rig.kind === 'trains') return { ...rig, red: run(rig.red), blue: run(rig.blue) };
  return 'at' in rig ? { ...rig, at: to(rig.at) } : rig;
}

const hundredth = (v: number) => Math.round(v * 100) / 100;

/** The ways a level's rig may be turned: a stage may be the other way about, and two rings may lie at any sixteenth. */
function turns(rig: RigPlan): ((at: Point, about: Point) => Point)[] {
  const n = rig.kind === 'trains' ? 16 : 1;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2,
      [c, s] = [Math.cos(a), Math.sin(a)];
    return ([x, y]: Point, [u, v]: Point): Point => [u + (x - u) * c - (y - v) * s, v + (x - u) * s + (y - v) * c];
  });
}

/** How far a place for a rig may be from where it was against the plate's middle, and how far apart the places tried are. */
const REACH = { x: 5, y: 9, step: 0.5 };
/** How many of the likeliest places are looked at properly. */
const LOOKED = 8;

/**
 * A level with the rig of the one it keeps, at the same size, wherever on the new plate nothing is wrong with it: first
 * by the room there is about what of it is seen, moved as far as it would be, and then by all that the gate asks.
 */
function seated(was: Level, level: Level, room: Room = seen({ ...level, rig: was.rig })): Level | null {
  const rig = was.rig!,
    shape = seat(was)!;
  /** Points about what is seen of it, from the plate's middle. */
  const about: Point[] = [
    ...shape.rounds.flatMap(({ x, y, r }) =>
      Array.from({ length: 8 }, (_, i): Point => [
        x + r * Math.cos((i * Math.PI) / 4),
        y + r * Math.sin((i * Math.PI) / 4),
      ]),
    ),
    ...shape.boxes.flatMap(({ x, y, w, h }) =>
      [-0.5, 0, 0.5].flatMap((i) => [-0.5, 0, 0.5].map((j): Point => [x + i * w, y + j * h])),
    ),
  ].map(([x, y]) => [x - PLATE.x, y - PLATE.y]);
  const places: { dx: number; dy: number; least: number; far: number }[] = [];
  for (let dx = -REACH.x; dx <= REACH.x; dx += REACH.step)
    for (let dy = -REACH.y; dy <= REACH.y; dy += REACH.step) {
      let least = Infinity;
      for (const [x, y] of about) {
        least = Math.min(least, room.round(PLATE.x + x + dx * UNIT, PLATE.y + y + dy * UNIT));
        if (least < -1) break;
      }
      if (least >= -1) places.push({ dx, dy, least, far: Math.hypot(dx, dy) });
    }
  places.sort((a, b) => Math.min(b.least, 1) - Math.min(a.least, 1) || a.far - b.far);
  const flips = 'flip' in rig ? [rig.flip, !rig.flip] : [null];
  let looked = 0;
  for (const { dx, dy } of places.filter((_, i) => i % 3 === 0)) {
    for (const flip of flips)
      for (const turn of turns(rig)) {
        const shift = ([x, y]: Point): Point => [
          x - was.middle[0] + level.middle[0] + dx,
          y - was.middle[1] + level.middle[1] + dy,
        ];
        const points = rig.kind === 'trains' ? [rig.red.at(-1)!.at, rig.blue.at(-1)!.at] : null,
          centre: Point = points ? [(points[0][0] + points[1][0]) / 2, (points[0][1] + points[1][1]) / 2] : [0, 0];
        const plan = moved(rig, (at) => {
          const [x, y] = shift(turn(at, centre));
          return [hundredth(x), hundredth(y)];
        });
        let tried: Level;
        try {
          tried = readLevel({ ...level, toy: null, rig: flip === null ? plan : { ...plan, flip } });
        } catch {
          continue;
        }
        if (!amiss(tried, room).length) return tried;
      }
    if (++looked >= LOOKED) break;
  }
  return null;
}

/** A plate that has passed the bar. */
export interface Made {
  readonly level: Level;
  readonly answer: readonly Piece[];
  readonly answers: Piece[][];
  /** The room there is for its toy; a rig keeps its size. */
  readonly room: number;
  readonly signature: string;
}

/**
 * The plate as it passes the bar, which may be slid a little or have its rig stood on it; or why it does not. Where
 * the answer it was built from is not known, any answer will do.
 */
export function judge(level: Level, job: Job, built: readonly Piece[] | null = null): Made | string {
  const all = answered(job, level, built);
  if (typeof all === 'string') return all;
  const answer = built ?? all[0];
  if (job.luck[0] > 0 || job.luck[1] < 1) {
    const share = luck(level, 1500);
    if (share < job.luck[0] || share > job.luck[1]) return 'luck';
  }
  let at: { level: Level; room: number } | null;
  // a level that is asked about as it stands has its rig already
  if (level.rig) at = { level, room: 0 };
  else if (job.keep?.rig) {
    const rigged = seated(job.keep, level);
    at = rigged && { level: rigged, room: 0 };
  } else at = roomFor(job.room, level, answer);
  if (!at) return 'room';
  // a plate that has been slid may take a wheel at its edge that it would not, or refuse one
  if (at.level.middle !== level.middle) {
    const now = answers(at.level);
    if (now.length !== all.length || !now.every((a) => all.some((b) => sameSet(a, b)))) return 'answers';
  }
  // and through the reader, which a level that is pasted goes through
  let read: Level;
  try {
    read = readLevel(at.level);
  } catch {
    return 'reader';
  }
  // a toy's room has been measured already, and measuring it is most of what a plate costs
  if (read.rig && idle([read]).length) return 'idle';
  if (faults([read], [{ answers: all, random: 0 }]).length) return 'faults';
  return { level: read, answer, answers: all, room: at.room, signature: signature(read, answer) };
}

/** Whether a plate has the one answer, and nothing about it that the gate would refuse. */
function alone(level: Level, answer: readonly Piece[]): boolean {
  const all = answers(level);
  if (all.length !== 1 || !sameSet(all[0], answer)) return false;
  const bare = speeds(level, []);
  if (bare === 'locked' || level.dials.some(({ hole }) => bare[hole])) return false;
  return faults([level], [{ answers: all, random: 0 }]).length === 0;
}

/** What a plate may carry, as what is written over the level to give it that: a machine, or a toy. */
export interface Carrier {
  readonly with: { readonly toy: ToyKind | null; readonly rig: RigPlan | null; readonly middle: [number, number] };
}

/** The machines there are on a plate, as they stand in the levels: the drawings are on an easel, and are no part of it. */
const templates = () => LEVELS.filter((l) => l.rig && !isDrawn(l.rig));

/** A rig at another size, with the axles of its drive drawn in or out about their middle, so that its teeth still meet. */
function sized(rig: RigPlan, scale: number): RigPlan {
  const k = scale / rig.scale;
  if (k === 1) return rig;
  const at = rig.kind === 'cakes' ? [...rig.belt, ...rig.star] : rig.kind === 'trains' ? [...rig.red, ...rig.blue] : [];
  const [u, v] = [0, 1].map((i) => at.reduce((sum, s) => sum + s.at[i], 0) / (at.length || 1));
  const moving = at.length ? moved(rig, ([x, y]) => [u + (x - u) * k, v + (y - v) * k]) : rig;
  return { ...moving, scale };
}

/** The templates of each kind that ask this speed, one of each way it is geared, and the smallest first. */
function machines(want: Fraction): Level[][] {
  const all = templates(),
    kinds = new Map<string, Map<string, Level>>(),
    least = new Map<string, number>();
  for (const { rig } of all) least.set(rig!.kind, Math.min(rig!.scale, least.get(rig!.kind) ?? Infinity));
  for (const was of all.sort((a, b) => a.rig!.scale - b.rig!.scale)) {
    if (!sameFraction(was.dials[0].want, want)) continue;
    const rig = was.rig!,
      geared = JSON.stringify('beats' in rig ? [rig.spring, rig.last, rig.beats] : was.id);
    let of = kinds.get(rig.kind);
    if (!of) kinds.set(rig.kind, (of = new Map<string, Level>()));
    if (of.has(geared)) continue;
    of.set(geared, was);
    // and as small as that kind is anywhere, where it is not so already
    const small = least.get(rig.kind)!;
    if (small < rig.scale) of.set(`${geared} small`, { ...was, rig: sized(rig, small) });
  }
  return [...kinds.values()].map((of) => [...of.values()]);
}

/** Half a hole is as fine as a plate is slid. */
const down = (v: number) => Math.floor(v * 2) / 2,
  up = (v: number) => Math.ceil(v * 2) / 2;

/**
 * Where a plate's middle may be, so that all that is on it is still in the room: as far to each end of the plate as the
 * puzzle will go, which leaves the other end for what is carried, and where it is. The ends come first, for that is
 * where a machine is mostly found room.
 */
function middles(level: Level, answer: readonly Piece[]): [number, number][] {
  const wheels = [
    ...level.holes.map((hole) => ({ hole, size: 1 })),
    ...allWheels(level, answer).map((p) => ({ hole: level.holes[p.hole], size: p.size })),
  ];
  const least = up(Math.max(...wheels.map((w) => w.hole[1] + w.size)) - ROOM_H / 2),
    most = down(Math.min(...wheels.map((w) => w.hole[1] - w.size)) + ROOM_H / 2);
  const [mx, my] = level.middle;
  const out = [least, most, my].filter((y) => y >= least && y <= most);
  return [...new Set(out)].map((y): [number, number] => [mx, y]);
}

/** Every kind of machine a plate can carry, one of each, and whether it has the room for a toy. */
export function carriers(level: Level, answer: readonly Piece[]): Carrier[] {
  const out: Carrier[] = [],
    places = middles(level, answer);
  // a rig is for one wheel to bring right
  let wanting = level.dials.length === 1 ? machines(level.dials[0].want) : [];
  for (const middle of places) {
    if (!wanting.length) break;
    const plate: Level = { ...level, middle, toy: null, rig: null };
    // the room that is always seen is the plate's, whatever is to stand under it, so it is measured once
    let room: Room | null = null;
    wanting = wanting.filter(
      (of) =>
        !of.some((was) => {
          room ??= seen({ ...plate, rig: was.rig });
          const rigged = seated(was, plate, room);
          // what the levels gate would ask of it, `seated` has asked already, and the room for it is not measured again
          if (!rigged || !alone(rigged, answer)) return false;
          out.push({ with: { toy: null, rig: rigged.rig, middle } });
          return true;
        }),
    );
  }
  for (const middle of places) {
    const at = roomFor(LEAST_ROOM, { ...level, middle, toy: ANYTHING, rig: null }, answer);
    if (!at || !alone(at.level, answer)) continue;
    out.push({ with: { toy: ANYTHING, rig: null, middle: at.level.middle as [number, number] } });
    break;
  }
  return out;
}

const SYMMETRIES: readonly ((p: Point) => Point)[] = [
  ([x, y]) => [x, y],
  ([x, y]) => [-x, y],
  ([x, y]) => [x, -y],
  ([x, y]) => [-x, -y],
  ([x, y]) => [y, x],
  ([x, y]) => [-y, x],
  ([x, y]) => [y, -x],
  ([x, y]) => [-y, -x],
];

/**
 * What two plates share that are one puzzle: the same holes with the same things in them, however the whole is turned,
 * mirrored or slid, the same train on them and the same tray.
 */
export function signature(level: Level, answer: readonly Piece[]): string {
  const { dials, rusted, tray } = level;
  const ways = SYMMETRIES.map((turn) => {
    const at = level.holes.map(turn),
      low = ([0, 1] as const).map((k) => Math.min(...at.map((p) => p[k])));
    const named = at.map(([x, y]) => `${x - low[0]},${y - low[1]}`);
    const role = (h: number) => {
      const dial = dials.find((d) => d.hole === h),
        rust = rusted.find((r) => r.hole === h);
      if (h === 0) return 'spring';
      if (dial) return `dial ${dial.want.n}/${dial.want.d} ${dial.tier} ${dial.size}`;
      return rust ? `rust ${rust.tier} ${rust.size}` : 'hole';
    };
    const holes = named.map((n, h) => `${n} ${role(h)}`).sort(),
      on = answer
        .map((p) =>
          isChain(p)
            ? `${p.tier} ${[named[p.from], named[p.to]].sort().join('-')}`
            : `${p.tier} ${named[p.hole]} ${p.size}`,
        )
        .sort();
    return JSON.stringify([holes, on]);
  });
  const trayed = tray.kind === 'parts' ? [...tray.sizes].sort() : [tray.par, tray.cap];
  return JSON.stringify([trayed, level.chains, level.crossed, ways.sort()[0]]);
}

/** Holes where a wheel of the tray would be in the teeth of one that the answer has, which is where it is tried. */
function tempting(made: Draft, spare: readonly Size[], random: Random): Point[] {
  const { level, answer } = made;
  const sizes = level.tray.kind === 'parts' ? [...new Set([...level.tray.sizes, ...spare])] : SIZES;
  const wheels = allWheels(level, answer);
  const out = new Map<string, { to: Point; meets: number }>();
  for (const w of wheels)
    for (const s of sizes)
      for (const [dx, dy] of meshed(w.size + s)) {
        const to: Point = [level.holes[w.hole][0] + dx, level.holes[w.hole][1] + dy];
        if (!apart(level.holes, to)) continue;
        const holes = [...level.holes, to],
          wider = { ...level, holes },
          part: Part = { hole: holes.length - 1, tier: w.tier, size: s };
        if (fits(wider, [], part)) continue;
        const meets = wheels.filter((o) => meshes(wider, part, o)).length;
        out.set(to.join(), { to, meets: Math.max(meets, out.get(to.join())?.meets ?? 0) });
      }
  // one that would mesh with two of them looks the more like the way through
  return shuffled([...out.values()], random)
    .sort((a, b) => Number(b.meets > 1 && random() < 0.7) - Number(a.meets > 1 && random() < 0.7))
    .map((o) => o.to);
}

/** How many holes are tried for one to be added, before it is left at what there is. */
const TEMPTED = 8;

/** A train laid out, with what is in its tray and the holes that mislead, before it is judged; or why there is none. */
export function drafted(job: Job, train: Train, random: Random): Draft | string {
  const laid = laidFrom(job, train, random);
  if (!laid) return 'not laid';
  const spare = job.budget ? [] : Array.from({ length: job.spare }, () => pick(job.sizes, random));
  let made = spared(job, draft(job, train, laid), spare);
  // the holes that mislead, one at a time, each kept only where there are still no more answers than may be
  const extra: Point[] = [],
    most = job.temptations && 1 + Math.floor(random() * job.temptations);
  for (let tries = 0; extra.length < most && tries < TEMPTED; tries++) {
    const places = tempting(made, spare, random);
    if (!places.length) break;
    const [to] = places;
    const low = ([0, 1] as const).map((k) => Math.min(...laid.holes.map((p) => p[k]), ...extra.map((p) => p[k])));
    const next = [...extra, [to[0] + low[0], to[1] + low[1]] as Point];
    const tried = spared(job, draft(job, train, laid, next), spare);
    if (tried.level.holes.some((h) => !inRoom(tried.level.middle, h, 1))) continue;
    const all = answers(tried.level);
    if (all.length > job.answers || !all.some((a) => sameSet(a, tried.answer))) continue;
    extra.push(next.at(-1)!);
    made = tried;
  }
  return made;
}

/** A plate made from one train, or why there is none. */
export function attempt(job: Job, train: Train, random: Random): Made | string {
  const made = drafted(job, train, random);
  return typeof made === 'string' ? made : judge(made.level, job, made.answer);
}

/** Why attempts came to nothing, by how often: what a job that finds nothing is read by. */
export type Why = Map<string, number>;

/** How often the trains of an idea are laid out, and how many of the plates that come of it are kept. */
export const ATTEMPTS = 40,
  PLATES_OF_AN_IDEA = 6;

/**
 * Plates for a job, an idea at a time, until there is no more time or no more ideas, each unlike the others. `done` is
 * asked before every attempt, and is a clock for the command and a count for a test.
 */
export function make(job: Job, random: Random, done: () => boolean, why: Why = new Map()): Made[] {
  const found = new Map<string, Made>();
  for (const { trains: of } of ideas(job, random)) {
    for (let k = 0, kept = 0; k < ATTEMPTS && kept < PLATES_OF_AN_IDEA; k++) {
      if (done()) return [...found.values()];
      const out = attempt(job, pick(of, random), random);
      if (typeof out === 'string') why.set(out, (why.get(out) ?? 0) + 1);
      else if (!found.has(out.signature)) {
        found.set(out.signature, out);
        kept++;
      }
    }
  }
  return [...found.values()];
}

/** What is asked of a new plate for a level there is, so that it may go where that one was. */
export function jobFor(level: Level): Job {
  const all = answers(level),
    wheels = wheelsOf(all[0]).length,
    { tray, rusted } = level;
  const sizes = tray.kind === 'parts' ? [...new Set([1, 2, 3, ...tray.sizes] as Size[])].sort() : [1, 2, 3, 4];
  const used = new Set(allWheels(level, all[0]).map((p) => p.hole));
  return {
    wheels,
    link: !level.chains ? 'none' : level.crossed ? 'belt' : 'chain',
    rusted: rusted.length,
    goals: level.dials.length as 1 | 2,
    wants: level.dials.map((d) => d.want),
    answers: all.length,
    spare: tray.kind === 'parts' ? tray.sizes.length - wheels : 0,
    budget: tray.kind === 'budget' ? { par: tray.par, cap: tray.cap } : null,
    sizes: sizes as Size[],
    temptations: Math.min(4, level.holes.length - used.size + 1),
    room: level.toy ? stand(level)!.r : 0,
    tiers: new Set(wheelsOf(all[0]).map((p) => p.tier)).size === 2 ? 2 : 1,
    luck: [0, 1],
    compact: 1,
    keep: level,
  };
}

/** One thing a player may do: a wheel, a chain, or a wheel and the chain to it, which are one idea. */
interface Move {
  readonly pieces: readonly Piece[];
  /** Whether it goes on from what the spring turns, and from what a dial asks. */
  readonly spring: boolean;
  readonly dial: boolean;
  readonly closes: boolean;
  readonly key: string;
}

/** The plate as it is seen with these pieces on. */
interface Seen {
  readonly moves: readonly Move[];
  /** A dial turns wrong, or all is locked: anyone takes it off again. */
  readonly bad: boolean;
  readonly solved: boolean;
  /** Whether the game has said anything that bears on what is asked. */
  readonly told: boolean;
  /** Whether no answer has all of these, though the player is not to know it. */
  readonly dead: boolean;
}

/** What the pretend player saw and did, over its plays. */
export interface Figures {
  /** How many of the plays came to an end solved. */
  readonly finished: number;
  readonly plays: number;
  /** The fewest pieces that solve it. */
  readonly parts: number;
  /** A play's pieces put on, and taken off again. */
  readonly moves: number;
  readonly takeBacks: number;
  /** How many things there were to choose between at each step, as the player could tell them. */
  readonly choices: number;
  /** The share of those that led to no answer. */
  readonly dead: number;
  /** How many pieces were on when it was first told anything. */
  readonly told: number;
  /** How much of its work is thrown away, and how much there is to think about for that. */
  readonly drag: number;
  readonly worth: number;
}

/** The plate as the player comes to see it, state by state, each worked out once. */
function table(level: Level, all: readonly Piece[][], arrows: boolean) {
  const known = new Map<string, Seen>();
  const sets = all.map((a) => new Set(a.map((p) => keyOf([p]))));
  const cap = level.tray.kind === 'budget' ? level.tray.cap : 0;
  const has = (size: Size, wheels: readonly Part[]) =>
    level.tray.kind === 'budget'
      ? wheels.length < cap
      : wheels.filter((p) => p.size === size).length < level.tray.sizes.filter((s) => s === size).length;
  const right = (turning: readonly (Fraction | null)[]) =>
    level.dials.filter(({ hole, want }) => turning[hole] && sameFraction(turning[hole], want)).length;
  const wrong = (turning: readonly (Fraction | null)[] | 'locked') =>
    turning === 'locked' || level.dials.some(({ hole, want }) => turning[hole] && !sameFraction(turning[hole], want));

  return (pieces: readonly Piece[]): Seen => {
    const key = keyOf(pieces);
    let out = known.get(key);
    if (out) return out;
    const turning = speeds(level, pieces),
      joined = wanted(level, pieces);
    const done = solved(level, pieces),
      bad = wrong(turning);
    const wheels = allWheels(level, pieces),
      mine = wheelsOf(pieces);
    const told =
      turning === 'locked' ||
      level.dials.some(({ hole }) => turning[hole]) ||
      (arrows && (joined.never || mine.some((p) => joined.of[p.hole] >= 0)));
    const dead = !sets.some((set) => pieces.every((p) => set.has(keyOf([p]))));
    const moves: Move[] = [];
    if (!done && !bad && turning !== 'locked') {
      // what is turning, and what is joined to a dial: which is to be had by eye, arrows or no arrows
      const goes = wheels.filter((w) => turning[w.hole]),
        asked = wheels.filter((w) => !turning[w.hole] && joined.speeds[w.hole]),
        // a dial's own wheel always says how it has to go; what says it of any other is the arrows
        read = arrows ? asked : asked.filter((w) => level.dials.some((d) => d.hole === w.hole));
      const tried = new Set<string>();
      /** `dials` are the wheels on a dial's side that the move meets. */
      const add = (put: readonly Piece[], spring: boolean, dials: readonly Part[]) => {
        const name = keyOf([...pieces, ...put]);
        if (tried.has(name)) return;
        tried.add(name);
        const after = speeds(level, [...pieces, ...put]),
          both = spring && dials.length > 0,
          sighted = both && dials.some((w) => read.includes(w));
        // where it meets both and both can be read, it is seen not to do before it is ever let go
        if (sighted && wrong(after)) return;
        const closes = sighted && after !== 'locked' && right(after) > right(turning);
        moves.push({ pieces: put, spring, dial: dials.length > 0, closes, key: name });
      };
      /** Those of these that a wheel goes on from: in its teeth, or on its shaft. */
      const meets = (to: readonly Part[], part: Part) =>
        to.filter((w) => w.hole === part.hole || meshes(level, w, part));
      const loose: Part[] = [];
      for (let hole = 1; hole < level.holes.length; hole++)
        for (const tier of [0, 1] as Tier[])
          for (const size of SIZES) {
            const part = { hole, tier, size };
            if (!has(size, mine) || fits(level, pieces, part)) continue;
            loose.push(part);
            const spring = meets(goes, part).length > 0,
              dials = meets(asked, part);
            if (spring || dials.length) add([part], spring, dials);
          }
      if (level.chains && !chainsOf(pieces).length) {
        const ends = [...goes, ...asked];
        const link = (a: Part, b: Part): Chain => ({
          tier: a.tier,
          from: Math.min(a.hole, b.hole),
          to: Math.max(a.hole, b.hole),
        });
        for (const a of ends) {
          for (const b of wheels)
            if (a !== b && a.tier === b.tier && !fits(level, pieces, link(a, b)))
              add(
                [link(a, b)],
                goes.includes(a) || goes.includes(b),
                [a, b].filter((w) => asked.includes(w)),
              );
          for (const part of loose)
            if (part.tier === a.tier && part.hole !== a.hole && !fits(level, [...pieces, part], link(a, part)))
              add([part, link(a, part)], goes.includes(a), [...(asked.includes(a) ? [a] : []), ...meets(asked, part)]);
        }
      }
    }
    out = { moves, bad, solved: done, told, dead };
    known.set(key, out);
    return out;
  };
}

/** How many moves a play may have before it is given up. */
const LIMIT = 20_000;

/**
 * Plays a plate as a person would with what the game shows. It takes a move that closes the gap where it can see one.
 * Otherwise it builds from one end or the other at a guess, and takes the last thing off when there is nothing left to
 * try, or when the game shows it to be wrong. It does not try again what it has already backed out of, which a person
 * mostly does not either, and so it always comes to an end.
 *
 * Without `wanted` it has no arrows that work back from a dial: only the dial's own wheel says how it has to go, and
 * so it can see a gap only where the gap is up against that wheel. It has the same moves open to it either way.
 */
export function playing(
  level: Level,
  options: { plays?: number; seed?: number; wanted?: boolean; limit?: number; answers?: readonly Piece[][] } = {},
  random: Random = seeded(options.seed ?? 1),
): Figures {
  const { plays = 40, limit = LIMIT } = options;
  const all = options.answers ?? answers(level);
  const at = table(level, all, options.wanted ?? true);
  const parts = all.length ? all[0].length : 0;
  let finished = 0,
    moves = 0,
    off = 0,
    steps = 0,
    choices = 0,
    dead = 0,
    told = 0;
  for (let play = 0; play < plays; play++) {
    const stack: (readonly Piece[])[] = [],
      spent = new Set<string>();
    let pieces: Piece[] = [],
      first = 0;
    for (let n = 0; n < limit;) {
      const now = at(pieces);
      if (now.solved) {
        finished++;
        break;
      }
      const open = now.moves.filter((m) => !spent.has(m.key));
      if (!open.length) {
        const last = stack.pop();
        if (!last) break;
        spent.add(keyOf(pieces));
        off += last.length;
        pieces = pieces.slice(0, -last.length);
        continue;
      }
      steps++;
      choices += open.length;
      dead += open.filter((m) => at([...pieces, ...m.pieces]).dead).length / open.length;
      let from = open.filter((m) => m.closes);
      // or one that it can see would leave a gap that one more would close
      if (!from.length) from = open.filter((m) => at([...pieces, ...m.pieces]).moves.some((c) => c.closes));
      if (!from.length) {
        const spring = open.filter((m) => m.spring),
          dial = open.filter((m) => m.dial);
        from = spring.length && (!dial.length || random() < 0.5) ? spring : dial;
      }
      const move = pick(from, random);
      stack.push(move.pieces);
      pieces = [...pieces, ...move.pieces];
      n += move.pieces.length;
      moves += move.pieces.length;
      const after = at(pieces);
      if (!first && after.told) first = pieces.length;
    }
    told += first;
  }
  const mean = (v: number) => v / plays;
  const chose = steps ? choices / steps : 1,
    taken = mean(off),
    first = mean(told);
  // how much is taken off for what there is to put on, and more so where nothing was said until late
  const drag = parts ? (taken / parts) * (1 + Math.max(0, first - 1) / parts) : 0;
  return {
    finished,
    plays,
    parts,
    moves: mean(moves),
    takeBacks: taken,
    choices: chose,
    dead: steps ? dead / steps : 0,
    told: first,
    drag,
    // the bits of choosing there are in it, for each part of what is thrown away
    worth: (parts * Math.log2(Math.max(1, chose))) / (1 + drag),
  };
}

const point = ([x, y]: Point) => `[${x}, ${y}]`;
const steps = (run: readonly Step[]) => `[${run.map((s) => `${s.by}(${s.from}, ${s.to}, ${point(s.at)})`).join(', ')}]`;

function driven({ toy, rig }: Level): string {
  if (!rig) return `'${toy}'`;
  if (rig.kind === 'cakes') {
    const { kind, scale, hands, apart: far, sprocket, long, belt, star } = rig;
    return `{ kind: '${kind}', scale: ${scale}, hands: ${hands}, apart: ${far}, sprocket: ${sprocket}, long: ${long}, belt: ${steps(belt)}, star: ${steps(star)} }`;
  }
  if (rig.kind === 'trains')
    return `{ kind: 'trains', scale: ${rig.scale}, red: ${steps(rig.red)}, blue: ${steps(rig.blue)} }`;
  if (!('beats' in rig)) throw new Error('what draws is not the maker’s');
  const { kind, scale, at, flip, spring, last, beats } = rig;
  return `stage('${kind}', ${scale}, ${point(at)}, ${point(spring)}, ${point(last)}, ${point(beats)}${flip ? ", 'flipped'" : ''})`;
}

/** A level in the words of `src/chapters`, to be pasted over the one it is for; Prettier has the look of it. */
export function written(level: Level): string {
  const { name, holes, dials, middle, tray, chains, crossed, rusted, tells } = level;
  const more = [
    ...(chains ? [`...${crossed ? 'BELT' : 'CHAIN'}`] : []),
    ...(rusted.length ? [`rusted: [${rusted.map((r) => `rust(${r.hole}, ${r.tier}, ${r.size})`).join(', ')}]`] : []),
    ...(tells ? [`tells: '${tells}'`] : []),
  ];
  const loop = chains ? (crossed ? 'BELT' : 'CHAIN') : null;
  return [
    'level(',
    `  '${name}',`,
    '  [',
    ...holes.map((h) => `    ${point(h)},`),
    '  ],',
    `  [${dials.map((d) => `[${d.hole}, ${d.want.n}, ${d.want.d}, ${d.tier}, ${d.size}]`).join(', ')}],`,
    `  ${point(middle)},`,
    `  ${tray.kind === 'parts' ? `parts(${tray.sizes.join(', ')})` : `budget(${tray.par}, ${tray.cap})`},`,
    `  ${driven(level)},`,
    ...(more.length ? [loop && more.length === 1 ? `  ${loop},` : `  { ${more.join(', ')} },`] : []),
    '),',
  ].join('\n');
}
