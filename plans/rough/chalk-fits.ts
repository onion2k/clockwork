// Which of the puzzles there are could have a slate as they stand, or slid on their plates, with nothing amiss: npx tsx plans/rough/chalk-fits.ts <part> <of>
import { LEVELS } from '../../src/levels';
import { isDrawn, readLevel, SIZES, type Level } from '../../src/level';
import { amiss, seat } from '../../src/seat';
import { seen } from '../../src/stand';
import { fits } from '../../src/train';
import { PLATE } from '../../src/view';
const [part, of] = [Number(process.argv[2]), Number(process.argv[3])];
const same = (l: Level) => { let s = ''; for (let hole = 1; hole < l.holes.length; hole++) for (const tier of [0, 1] as const) for (const size of SIZES) s += fits(l, [], { hole, tier, size }) ? 0 : 1; return s; };
const tried = (l: unknown) => { try { return readLevel(l as Level); } catch { return null; } };
let n = 0;
for (const l of LEVELS) {
  if (l.rig && isDrawn(l.rig)) continue;
  if (n++ % of !== part) continue;
  const base = { ...l, rig: null, toy: null }, was = same(readLevel(base)), end = Date.now() + 5000;
  const places = [-1, -0.5, 0, 0.5, 1].flatMap((dx) => [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((dy) => [dx, dy])).flatMap(([dx, dy]) => { const middle = [l.middle[0] + dx, l.middle[1] + dy] as const, bare = tried({ ...base, middle }); if (!bare || same(bare) !== was) return []; const room = seen(bare), k = room.widest(); return [{ middle, room, free: room.free[k], at: room.at(k) }]; }).sort((a, b) => b.free - a.free).slice(0, 4);
  const w = l.dials[0].want.n / l.dials[0].want.d; let best: { worth: number; scale: number; rig?: unknown; bad: string[] } = { worth: -99, scale: 0, bad: ['no room'] };
  look: for (const { middle, room, free, at } of places) for (const less of [1, 0.93]) {
    const scale = Math.min(1.04, Math.floor((((free - 0.4) / 28.4) * less) * 50) / 50); if (scale < 0.66) continue;
    for (let t = 0; t < 360; t += 30) for (const chain of [[24, 8], [18, 6]]) {
      if (Date.now() > end) break look;
      // any gearing that comes out whole will do to see where it all goes
      let rig; for (const loops of [6, 8, 9, 5, 12, 10, 7]) { const need = loops / Math.abs(w) / (chain[0] / chain[1]) * 1.5; const d = [6, 7, 8, 10].find((x) => Math.abs(need * x - Math.round(need * x)) < 1e-9 && need * x >= 6 && need * x <= 30); if (d) { rig = { kind: 'slate', scale, at: [+((at[0] - PLATE.x) / 10 + middle[0]).toFixed(2), +((at[1] - 1.08 - PLATE.y) / 10 + middle[1]).toFixed(2)], spring: [18, 12], sponge: (t + 60) % 360, cranks: l.dials.map((_, i) => ({ chain, arm: [Math.round(need * d), d], toward: (t + i * 50) % 360, out: 15, pens: [{ swing: 8, dye: 'white', across: false }] })) }; break; } }
      if (!rig || l.dials.length > 1) break look;
      let level; try { level = readLevel({ ...base, middle, rig }); } catch { continue; }
      const bad = amiss(level, room), long = seat(level)!.ports.map((q) => (q ? Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) : 0)), worth = Math.min(...long) + 6 * scale - 20 * bad.length;
      if (worth > best.worth) best = { worth, scale, rig, bad };
      if (best.worth > 5.5 + 6 * scale - 0.01) break look;
    }
  }
  console.log(JSON.stringify({ id: l.id, toy: !l.rig, scale: best.scale, bad: best.bad }));
}
