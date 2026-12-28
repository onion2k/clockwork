// Looks for plates with a wheel that ticks (`plans/stepper.md`): a train is built outward from the spring, of the kind asked for, and
// is kept where it is the one answer, there are wrong ways to try, and its toy has room.
// `npx tsx plans/rough/step-search.ts <kind> <seed> <secs> <dir>` puts what it finds of one kind in <dir>/<kind>-<seed>.json, the best
// first, and `npx tsx plans/rough/step-search.ts choose <dir>` writes src/trial/step.json of the plates named in CHOSEN.
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { readLevel, type Fraction, type Level, type Point, type Size } from '../../src/level';
import { seeded } from '../../src/random';
import { answers } from '../../src/solve';
import { stand } from '../../src/stand';
import { chainsOf, fits, speeds, stands, wheelsOf, type Part, type Piece, type Turning } from '../../src/train';
import { alike, finished, type Thing } from '../../scripts/alike';
import { faults } from '../../scripts/levels';
import { entryOf } from '../../scripts/trial';

type Move = 'mesh' | 'stack' | 'link' | 'step';
/** What each of the five asks: its loop, whether the ticking is to go through that or begin after it, how many wheels are in the answer, and how many ways to go at the right speed and tick wrongly. */
const KINDS = {
  on: { loop: null, most: 2, least: 2, near: 0, wrong: 2 },
  often: { loop: null, most: 4, least: 2, near: 1, wrong: 3 },
  before: { loop: 'chain', ticks: true, most: 4, least: 3, near: 1, wrong: 4 },
  after: { loop: 'chain', ticks: false, most: 4, least: 3, near: 1, wrong: 4 },
  belt: { loop: 'belt', ticks: null, most: 5, least: 4, near: 1, wrong: 5 },
} as const;
type Kind = keyof typeof KINDS;

export interface Found {
  level: Level;
  answer: Piece[];
  moves: string;
  wrong: number;
  near: number;
  room: number;
  score: number;
}

const PACES = new Set(['1/1', '1/2', '1/4', '2/3', '2/1', '3/1']);
const said = (f: Fraction | null) => (f ? `${f.n}/${f.d}` : '0');
const goes = (t: Turning | null) => (t ? `${said(t)}${t.beat ? `@${said(t.beat)}` : ''}` : '0');

function search(kind: Kind, seed: number, secs: number): Found[] {
  const want = KINDS[kind],
    random = seeded(seed),
    until = Date.now() + secs * 1000,
    out = new Map<string, Found>();
  const any = (n: number) => Math.floor(random() * n),
    pick = <T>(a: readonly T[]) => a[any(a.length)];
  const size = (): Size => pick([1, 1, 1, 2, 2, 3] as const);
  const dropped = new Map<string, number>();
  let tried = 0,
    one = 0;

  /** The way the train goes, a move at a time, the last of them to the dial. */
  const route = (): Move[] | null => {
    const wheels = want.least + any(want.most - want.least + 1),
      moves: Move[] = [];
    let step = false,
      link = !want.loop,
      placed = 0;
    // the dial's own wheel is one more than those that are placed
    while (placed < wheels + 1) {
      const last = moves.at(-1);
      const can: Move[] = ['mesh', 'mesh'];
      if (last !== 'stack' && last !== 'step' && moves.length && placed < wheels) can.push('stack');
      if (!link && last !== 'step') can.push('link', 'link');
      if (!step && placed && last !== 'step') can.push('step', 'step');
      const move = pick(can);
      moves.push(move);
      if (move === 'step') step = true;
      else placed++;
      if (move === 'link') {
        link = true;
        if (want.loop === 'chain' && step !== want.ticks) return null;
      }
    }
    return step && link && moves.at(-1) !== 'stack' ? moves : null;
  };

  const plate = (): { level: Level; built: Piece[]; moves: Move[] } | null => {
    const moves = route();
    if (!moves) return null;
    const holes: Point[] = [[0, 0]],
      built: Piece[] = [];
    let at: Part = { hole: 0, tier: 0, size: 1 };
    const wheels: Part[] = [];
    const reach = (d: number): Point =>
      pick(d === 5 && random() < 0.5 ? [[3, 4], [4, 3], [-3, 4], [-4, 3], [3, -4], [4, -3], [-3, -4], [-4, -3]] : [[d, 0], [-d, 0], [0, d], [0, -d]]) as Point;
    for (const move of moves) {
      const [x, y] = holes[at.hole];
      if (move === 'step') {
        if (at.tier) return null;
        at = { hole: at.hole, tier: 1, size: 2, ticks: true };
        built.push(at);
        continue;
      }
      const next: Size = size();
      if (move === 'stack') at = { hole: at.hole, tier: at.tier ? 0 : 1, size: next };
      else {
        const [dx, dy] = move === 'mesh' ? reach(at.size + next) : [any(9) - 4, any(11) - 5];
        holes.push([x + dx, y + dy]);
        const to: Part = { hole: holes.length - 1, tier: at.tier, size: next };
        if (move === 'link') built.push({ tier: at.tier, from: at.hole, to: to.hole });
        at = to;
      }
      built.push(at);
      wheels.push(at);
    }
    const own = built.pop() as Part;
    // a chain goes on after its wheels
    built.sort((a, b) => Number('from' in a) - Number('from' in b) || Number('ticks' in a) - Number('ticks' in b));
    const apart = (p: Point, all: readonly Point[]) => all.every(([u, v]) => Math.hypot(p[0] - u, p[1] - v) >= 2);
    if (holes.some((p, i) => !apart(p, holes.slice(0, i)))) return null;
    const extra = 1 + any(3);
    const span = (all: readonly Point[], k: 0 | 1) => {
      const v = all.map((p) => p[k]);
      return [Math.min(...v), Math.max(...v)];
    };
    for (let k = 0, n = 0; n < extra && k < 40; k++) {
      const [x, y] = pick(holes),
        d = 2 + any(3),
        [dx, dy] = pick([[d, 0], [-d, 0], [0, d], [0, -d]]);
      const p: Point = [x + dx, y + dy],
        all = [...holes, p],
        [x0, x1] = span(all, 0),
        [y0, y1] = span(all, 1);
      if (!apart(p, holes) || x1 - x0 > 6 || y1 - y0 > 8) continue;
      holes.push(p);
      n++;
    }
    const [x0, x1] = span(holes, 0),
      [y0, y1] = span(holes, 1);
    if (x1 - x0 > 6 || y1 - y0 > 8) return null;
    // the dial is the second hole, as it is on every level that was made
    const order = [0, own.hole, ...holes.map((_, i) => i).filter((i) => i && i !== own.hole)],
      to = (hole: number) => order.indexOf(hole);
    const sizes = [...wheels.slice(0, -1).map((w) => w.size), ...Array.from({ length: any(3) }, () => size())].sort();
    const shape = {
      id: 'step',
      name: 'Step',
      holes: order.map((i): Point => [holes[i][0] - x0, holes[i][1] - y0]),
      middle: [(x1 - x0) / 2, (y1 - y0) / 2] as Point,
      tray: { kind: 'parts', sizes },
      chains: want.loop ? 1 : 0,
      crossed: want.loop === 'belt',
      steps: 1,
      rusted: [],
      toy: 'bell',
      rig: null,
    };
    const pieces = built.map((p): Piece =>
      'from' in p
        ? { tier: p.tier, from: Math.min(to(p.from), to(p.to)), to: Math.max(to(p.from), to(p.to)) }
        : { ...p, hole: to(p.hole) },
    );
    try {
      const probe = readLevel({ ...shape, dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: own.tier, size: own.size }] });
      if (stands(probe)) return null;
      let on: Piece[] = [];
      for (const p of pieces) {
        if (fits(probe, on, p)) return null;
        on = [...on, p];
      }
      const turning = speeds(probe, on);
      if (turning === 'locked') return null;
      const is = turning[1];
      if (!is?.beat || is.beat.d !== 1 || is.beat.n > 4 || !PACES.has(`${Math.abs(is.n)}/${is.d}`)) return null;
      // a jump that is seen for one: a half turn at the most, and an eighth at the least
      const jump = Math.abs(is.n) / is.d / is.beat.n;
      if (jump > 0.5 || jump < 0.125) return null;
      const level = readLevel({
        ...shape,
        dials: [{ hole: 1, want: { n: is.n, d: is.d }, beat: { n: is.beat.n, d: 1 }, tier: own.tier, size: own.size }],
      });
      return { level, built: on, moves };
    } catch {
      return null;
    }
  };

  while (Date.now() < until) {
    const made = plate();
    if (!made) continue;
    tried++;
    const { level, moves } = made,
      ways = new Map<string, number>();
    const all = answers(level, undefined, (turning) => {
      const k = goes(turning[1] as Turning | null);
      ways.set(k, (ways.get(k) ?? 0) + 1);
    });
    if (all.length !== 1) continue;
    one++;
    const [answer] = all,
      { want: speed, beat } = level.dials[0],
      right = `${said(speed)}@${said(beat!)}`;
    if (wheelsOf(answer).filter((p) => !p.ticks).length < want.least || (want.loop && !chainsOf(answer).length)) continue;
    const wrong = [...ways.keys()].filter((k) => k !== '0' && k !== right),
      // for the one about how often, any other beat there is to be had is near enough
      near = wrong.filter((k) => {
        const [pace, ticks] = k.split('@');
        return pace === said(speed) || (kind === 'often' && ticks && ticks !== said(beat!));
      }).length;
    const drop = (why: string) => dropped.set(why, (dropped.get(why) ?? 0) + 1);
    if (wrong.length < want.wrong) {
      drop(`only ${wrong.length} wrong`);
      continue;
    }
    if (near < want.near) {
      drop('none near');
      continue;
    }
    const [fault] = faults([level], [{ answers: all } as any]);
    if (fault) {
      drop(fault.replace(/[\d,]+/g, 'n'));
      continue;
    }
    const r = stand(level)?.r ?? 0;
    if (r < 11) {
      drop('no room');
      continue;
    }
    const spare = (level.tray as { sizes: Size[] }).sizes.length - wheelsOf(answer).length + 1,
      idle = level.holes.length - new Set([0, 1, ...wheelsOf(answer).map((p) => p.hole)]).size,
      backwards = `${said({ n: -speed.n, d: speed.d })}@${said(beat!)}`;
    const score =
      Math.min(6, wrong.length) + 2.5 * Math.min(2, near) + (wrong.includes(backwards) ? 1.5 : 0) + 1.2 * Math.min(2, idle) -
      1.2 * Math.abs(spare - 1) + (r - 11) * 0.4;
    const key = `${moves.join()} ${right} ${answer.map((p) => ('from' in p ? 'c' : `${p.tier}${p.size}${p.ticks ? 't' : ''}`)).sort()}`,
      was = out.get(key);
    if (!was || was.score < score)
      out.set(key, { level, answer, moves: moves.join(' '), wrong: wrong.length, near, room: r, score });
  }
  console.log(`${kind} ${seed}: ${tried} plates, ${one} with one answer, ${out.size} kept`);
  console.log([...dropped].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([why, n]) => `    ${n} ${why}`).join('\n'));
  return [...out.values()].sort((a, b) => b.score - a.score).slice(0, 60);
}

/** The five, in their order, by where each was found, and what each sets working. */
const CHOSEN = [
  ['on-1', 2, 'owl'],
  ['often-4', 0, 'bell'],
  ['before-3', 0, 'pump'],
  ['after-2', 0, 'lighthouse'],
  ['belt-4', 0, 'train'],
] as const;

async function choose(dir: string) {
  const things: Thing[][] = [];
  const levels = CHOSEN.map(([file, i, toy]) => {
    const { level: was, answer, wrong, near } = (JSON.parse(readFileSync(`${dir}/${file}.json`, 'utf8')) as Found[])[i];
    const level = { ...was, toy, name: 'Ticks', tells: '' } as Level,
      look = finished(level, answer);
    const like = Math.max(0, ...things.map((t) => alike(look, t, true, 0.5)));
    things.push(look);
    console.log(file.padEnd(9), toy.padEnd(11), `room ${stand(level)!.r.toFixed(1)}, ${wrong} wrong, ${near} near, like one before ${like.toFixed(2)}`);
    // the pretend player knows nothing of a wheel that ticks, and so has nothing to say of these
    return entryOf({ level, answers: [answer], off: 0 } as any);
  });
  const file = { steps: [{ name: 'A wheel that ticks', levels }] };
  writeFileSync('src/trial/step.json', await format(JSON.stringify(file), { parser: 'json', printWidth: 120 }));
}

const [what, ...rest] = process.argv.slice(2);
if (what === 'choose') await choose(rest[0]);
else
  writeFileSync(`${rest[2]}/${what}-${rest[0]}.json`, JSON.stringify(search(what as Kind, Number(rest[0]), Number(rest[1]))));
