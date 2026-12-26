// How a drawing goes on the easel for a level there is: npx tsx plans/rough/easel-place.ts <level id> <secs> <drawing> [<drawing>]
// a drawing is `loops,out/pens`, with a pen as its colour's letter, its swing and an `a` for the far side of the crank: 4,15/w9/w5 or -3,15/w9/r9a
// or `roll,pitch/pens` for a cloth, whose loops are so far apart: roll,33/l18/s18a
// or a picture's name and a colour: snail/rose. Two drawings are for a level with two last wheels, one to each.
import { likeness } from '../../src/drawing';
import { resembles } from '../../src/draughtsman';
import { BOARD, leverOf, readLevel, SLATE, type DraughtsmanPlan, type Level } from '../../src/level';
import { LEVELS } from '../../src/levels';
import { EASEL_ROOM } from '../../src/room';
import { amiss, eyesOf, jammed, seat } from '../../src/seat';
import { EASEL } from '../../src/view';

const [id, secs, ...drawings] = process.argv.slice(2),
  level = LEVELS.find((l) => l.id === id)!,
  wants = level.dials.map(({ want }) => want.n / want.d),
  DYE: Record<string, string> = { w: 'white', r: 'rose', l: 'lemon', s: 'sky' };
let seed = Number(process.env.SEED ?? 11);
const pick = <T>(of: readonly T[]): T => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return of[Math.floor((seed / 2147483648) * of.length)];
  },
  range = (from: number, to: number, by: number) =>
    Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => Math.round((from + i * by) * 100) / 100);
const found: { worth: number; rig: any }[] = [],
  why = new Map<string, number>();
const seen = (rig: any, worth: number) => {
  let l: Level;
  try {
    l = readLevel({ ...level, toy: null, rig });
  } catch (e) {
    const said = String(e).replace(/[-\d./]+/g, '#');
    why.set(said, (why.get(said) ?? 0) + 1);
    return;
  }
  const bad = amiss(l);
  for (const b of bad) why.set(b.replace(/[-\d.]+/g, '#'), (why.get(b.replace(/[-\d.]+/g, '#')) ?? 0) + 1);
  if (!bad.length) found.push({ worth, rig });
};
const until = Date.now() + Number(secs) * 1000,
  turn = range(0, 355, 5);
if (/^[a-z]+\//.test(drawings[0])) {
  const [picture, dye] = drawings[0].split('/');
  const pairs: [number[], number[]][] = [];
  for (const a of range(6, 24, 1))
    for (const b of range(6, 24, 1))
      for (const [c, d] of [[10, 12], [10, 10], [12, 14], [8, 10]])
        if (Math.abs((Math.abs(wants[0]) * a) / b - c / d) < 1e-9) pairs.push([[c, d], [a, b]]);
  const lever = (chain: number[]) => ({
    from: pick([1, -1]),
    long: -pick(range(50, 66, 1)),
    short: pick(range(5, 9, 0.5)),
    bent: pick(turn),
    off: pick([1, -1]) * pick(range(10, 22, 0.5)),
    chain,
  });
  const scale = 1.25;
  /** Whether a lever's roller could be seen past the slate and on the easel, before the rest of it is asked about, which takes long. */
  const could = (of: ReturnType<typeof lever>, which: 0 | 1) => {
    const { roller, axle } = leverOf({ across: of, up: of } as unknown as DraughtsmanPlan, which),
      [x, y] = roller(0),
      over = which ? of.from * 5 : 0,
      room = EASEL_ROOM.round(EASEL.x + over + x * scale, EASEL.y + y * scale);
    return (
      room > 4.4 && Math.max(Math.abs(x) - BOARD.w / 2, Math.abs(y) - BOARD.h / 2) * scale > 7 &&
      Math.abs(axle[0] * scale + over) < EASEL.w / 2 - 6 && Math.abs(axle[1]) * scale < EASEL.h / 2 - 8
    );
  };
  const one = (chain: number[], which: 0 | 1) => {
    for (let i = 0; i < 1e5; i++) {
      const of = lever(chain);
      if (could(of, which)) return of;
    }
    throw new Error(`no lever for ${which}`);
  };
  // the opening over the slate is the same for all that end at the same two sides, and takes the longest to work out
  const bases = new Map<string, NonNullable<ReturnType<typeof seat>>>();
  const wrong = (across: ReturnType<typeof lever>, up: ReturnType<typeof lever>) => {
    const rig = { kind: 'draughtsman', scale, easel: true, picture, dye, across, up };
    let l: Level;
    try {
      l = readLevel({ ...level, toy: null, rig });
    } catch {
      return { rig, bad: 99, all: [] as string[] };
    }
    const key = `${across.from} ${up.from}`;
    if (!bases.has(key)) bases.set(key, seat(l)!);
    const base = bases.get(key)!,
      plan = l.rig as DraughtsmanPlan,
      all = jammed(plan, { ...base, eyes: eyesOf(plan, base.middles[0]) }, EASEL, EASEL_ROOM);
    // by how much each is out is not said, but for one: how many there are is what there is to go by
    return { rig, bad: all.length, all };
  };
  let looked = 0;
  while (Date.now() < until) {
    const [a, b] = pick(pairs);
    let at = [one(a, 0), one(b, 1)],
      now = wrong(at[0], at[1]);
    for (let still = 0; still < 60 && now.bad && Date.now() < until; still++) {
      const which = pick([0, 1] as const),
        was = at[which],
        next =
          pick([0, 1, 2]) === 0
            ? one(was.chain, which)
            : {
                ...was,
                long: Math.max(-66, Math.min(-50, was.long + pick([-3, -1, 0, 1, 3]))),
                short: Math.max(5, Math.min(10, was.short + pick([-0.5, 0, 0.5]))),
                bent: (was.bent + pick([-15, -5, 0, 5, 15]) + 360) % 360,
                off: was.off + pick([-1.5, -0.5, 0, 0.5, 1.5]),
              },
        with_ = [...at];
      with_[which] = next;
      const then = wrong(with_[0], with_[1]);
      looked++;
      if (then.bad <= now.bad) {
        if (then.bad < now.bad) still = 0;
        at = with_;
        now = then;
      }
    }
    for (const w of now.all) why.set(w.replace(/[-\d.]+/g, '#'), (why.get(w.replace(/[-\d.]+/g, '#')) ?? 0) + 1);
    if (!now.bad) seen(now.rig, scale);
  }
  console.log(looked, 'looked at');
} else if (drawings[0].startsWith('roll')) {
  const [head, ...rest] = drawings[0].split('/'),
    pitch = Number(head.split(',')[1]),
    pens = rest.map((p) => ({ swing: parseFloat(p.slice(1)), dye: DYE[p[0]], across: p.endsWith('a') })),
    tall = 2 * Math.max(...pens.map(({ swing }) => swing)) + 8;
  while (Date.now() < until) {
    const scale = pick([1.02, 1.05, 1.08]),
      spring = pick([[20, 12], [18, 12], [24, 16], [16, 10], [20, 14], [16, 12], [18, 10]]),
      pinion = pick([10, 12, 14]),
      // how much of the cloth goes by in a turn of the spring, which is about how much of it is seen
      goes = (spring[0] / spring[1]) * Math.PI * 2 * (pinion / 16) * 10,
      crank = { chain: [pick([12, 16, 18, 20, 24, 30, 36]), pick([6, 8, 10, 12])], arm: [pick([8, 9, 10, 12, 15, 18]), pick([6, 8, 9, 10])] },
      loops = (Math.abs(wants[0]) * crank.chain[0] * crank.arm[0]) / (crank.chain[1] * crank.arm[1]);
    if (Math.abs(goes / loops / pitch - 1) > 0.02) continue;
    const toward = pick([90, -90]),
      out = pick([-1, 1]) * pick(range(16, 20, 0.5)),
      along = pick(range(-24, 24, 1));
    const rig = { kind: 'roll', scale, easel: true, spring, wide: 76, tall, along, pinion, cranks: [{ ...crank, toward, out, pens }] };
    seen(rig, scale * 4 - Math.abs(goes - 60) / 30 - (toward > 0 ? 0 : 0.5) - (Math.abs(out - along) < 14 ? 0.5 : 0) - (out > 0 ? 3 : 0));
  }
} else {
  const specs = drawings.map((one) => {
    const [head, ...pens] = one.split('/'),
      [loops, out] = head.split(',').map(Number);
    return {
      loops,
      out,
      pens: pens.map((p) => ({ swing: parseFloat(p.slice(1)), dye: DYE[p[0]], across: p.endsWith('a') })),
    };
  });
  const way = Math.sign(specs[0].loops) === Math.sign(wants[0]) ? 1 : -1;
  while (Date.now() < until) {
    const scale = pick([1.3, 1.32, 1.34]),
      spring = pick([[36, 8], [30, 8], [36, 10], [24, 8], [28, 8], [24, 10], [20, 8]]),
      teeth = pick([12, 14, 16, 18, 20, 24]),
      turns = (spring[0] * teeth) / (spring[1] * SLATE.teeth);
    const cranks = specs.map(({ loops, out, pens }, i) => {
      const need = Math.abs((loops * turns) / wants[i]),
        all: any[] = [];
      for (const a of [8, 10, 12, 14, 16, 18, 20, 24, 30, 36])
        for (const b of [6, 8, 9, 10, 12, 16, 18])
          for (const c of [6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20])
            for (const e of [6, 7, 8, 9, 10, 12])
              if (Math.abs((a * c) / (b * e) - need) < 1e-9) all.push({ chain: [a, b], arm: [c, e] });
      return all.length ? { ...pick(all), toward: pick(turn), out, pens } : null;
    });
    if (cranks.some((c) => !c)) continue;
    const rig = {
      kind: 'slate',
      scale,
      easel: true,
      spring,
      rim: { teeth, toward: pick(turn), by: way > 0 ? pick(turn) : null },
      sponge: pick(turn),
      cranks,
    };
    // round in about eight seconds, held from low on the plate's side, and its arm or arms in from over it
    const held = Math.cos(((rig.rim.toward - 235) * Math.PI) / 180),
      over = Math.min(...cranks.map((c) => Math.cos(((c!.toward - 70) * Math.PI) / 180))),
      apart = cranks.length < 2 ? 1 : Math.abs(((cranks[0]!.toward - cranks[1]!.toward + 540) % 360) - 180) / 90;
    seen(rig, scale * 4 + held + over + Math.min(1, apart) - 2 * Math.abs(turns - 0.95));
  }
}
found.sort((a, b) => b.worth - a.worth);
console.log(id, found.length, 'found');
if (!found.length) console.log([...why].sort((a, b) => b[1] - a[1]).slice(0, 8));
for (const { worth, rig } of found.slice(0, 2)) {
  const l = readLevel({ ...level, toy: null, rig }),
    at = [0, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 4 / 3, 1.5, 2, 3, 4, -0.5, -1, -2],
    like = wants.map((w, i) =>
      Math.max(...at.map((k) => (rig.kind === 'draughtsman' ? resembles(l, w * k) : likeness(l, i, w * k)))).toFixed(2),
    );
  console.log(worth.toFixed(2), 'like', like.join(' '), JSON.stringify(rig));
}
