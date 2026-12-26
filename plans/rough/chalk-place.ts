// Where a drawing machine goes on each of the chalk plates, and which teeth and arms leave every chain to be seen: npx tsx plans/rough/chalk-place.ts [id]
import { amiss, seat } from '../../src/seat';
import { readLevel, type Level } from '../../src/level';
import { seen } from '../../src/stand';
import { PLATE } from '../../src/view';
type P = [number, number];
const slate = (loops: number, out: number, swing: number, dye: string) => ({ loops, out, pens: [{ swing, dye }] });
const PLATES: any[] = [
  { id: 'first-flower', holes: [[0, 2], [2, 0], [6, 1], [0, 0]], dials: [[1, 1, 1, 1, 1]], middle: [3, 4], sizes: [1, 1], most: 1.04, cranks: [slate(5, 14.3, 9.1, 'white')], spring: [18, 12] },
  { id: 'widdershins', holes: [[1, 2], [1, 0], [4, 2], [7, 2], [3, 0]], dials: [[1, -1, 1, 1, 1]], middle: [4, -1], sizes: [1, 1, 2], chains: 1, cranks: [slate(-6, 15.6, 7.3, 'rose')], spring: [18, 12] },
  { id: 'rosette', holes: [[2, 1], [2, 5], [6, 3], [4, 3], [2, 3]], dials: [[1, -2, 3, 1, 1]], middle: [5, 5], sizes: [1, 1, 1, 2, 3], chains: 1, crossed: true, cranks: [slate(-12, 13.5, 9.9, 'lemon')], spring: [14, 12] },
  { id: 'snowflake', holes: [[8, 4], [2, 0], [2, 2], [2, 4], [5, 4]], dials: [[1, 2, 1, 1, 1], [2, -2, 1, 1, 1]], middle: [5, 1], sizes: [1, 1, 2], chains: 1, crossed: true, cranks: [slate(8, 17.2, 5.7, 'sky'), slate(-5, 6.8, 4.7, 'lemon')], spring: [18, 12] },
];
const asked = process.argv[2];
for (const p of PLATES) {
  if (asked && asked !== p.id) continue;
  const base = { id: p.id, name: p.id, holes: p.holes, dials: p.dials.map(([hole, n, d, tier, size]: number[]) => ({ hole, want: { n, d }, tier, size })), middle: p.middle, tray: { kind: 'parts', sizes: p.sizes }, chains: p.chains ?? 0, crossed: p.crossed ?? false };
  const bare = readLevel(base), room = seen(bare), k = room.widest(), [cx, cy] = room.at(k), free = room.free[k];
  const scale = Math.min(p.most ?? 1.16, Math.floor(((free - 0.4) / 28.4) * 50) / 50);
  const at: P = [+(((cx - PLATE.x) / 10) + p.middle[0]).toFixed(2), +(((cy - 1.08 - PLATE.y) / 10) + p.middle[1]).toFixed(2)];
  console.log(p.id, 'free', free.toFixed(1), 'scale', scale, 'at', at);
  const found: { worth: number; rig: any }[] = [];
  const gears = (crank: any, want: number): any[] => { const need = Math.abs((crank.loops * p.spring[0]) / p.spring[1] / want), out: any[] = []; for (const a of [16, 18, 20, 24, 30, 36]) for (const b of [6, 8, 9, 10, 12]) for (const c of [6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24]) for (const d of [6, 7, 8]) if (Math.abs((a * c) / (b * d) - need) < 1e-9) out.push({ chain: [a, b], arm: [c, d] }); return out; };
  const cranks = p.cranks.map((c: any, i: number) => ({ ...c, gears: gears(c, p.dials[i][1] / p.dials[i][2]).sort((x: any, y: any) => Math.abs(x.arm[0] - 16) - Math.abs(y.arm[0] - 16)).slice(0, 3) }));
  if (cranks.some((c: any) => !c.gears.length)) { console.log('  no gears', cranks.map((c: any) => c.gears.length)); continue; }
  const end = Date.now() + 20000;
  for (let t = 0; t < 360 && Date.now() < end; t += 12) for (const g of cranks[0].gears) for (const turn of cranks.length > 1 ? [-40, -60, -90, 180] : [0]) for (const h of cranks.length > 1 ? cranks[1].gears : [null]) {
    if (Date.now() > end) break;
    const all = cranks.map((c: any, i: number) => { const { gears: _, loops: __, ...rest } = c; return { ...rest, ...(i ? h : g), toward: (t + (i ? turn : 0) + 360) % 360 }; });
    const widest = Math.max(...p.cranks.map((c: any) => (Math.asin(Math.min(0.98, (c.pens[0].swing + 3.6) / c.out)) * 180) / Math.PI));
    const rig = { kind: 'slate', scale, at, spring: p.spring, sponge: Math.round(t + widest) % 360, cranks: all };
    let l: Level; try { l = readLevel({ ...base, rig }); } catch (e) { console.log('  ', (e as Error).message); t = 999; break; }
    const bad = amiss(l, room), s = seat(l)!, long = s.ports.map((q) => (q ? Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) : 0));
    found.push({ worth: Math.min(...long) + long.reduce((a, b) => a + b) / 10 - bad.length * 20, rig: { ...rig, bad, long: long.map((v) => +v.toFixed(1)) } });
  }
  found.sort((a, b) => b.worth - a.worth);
  for (const f of found.slice(0, 5)) console.log('  ', f.worth.toFixed(1), JSON.stringify(f.rig));
}

if (!asked || asked === 'garland') {
  const base = { id: 'garland', name: 'garland', holes: [[0, 2], [4, 2], [2, 5], [2, 2], [0, 5], [5, 5]], dials: [{ hole: 1, want: { n: -1, d: 1 }, tier: 1, size: 1 }], middle: [2, 2], tray: { kind: 'parts', sizes: [1, 1, 1, 2] }, chains: 1 };
  const room = seen(readLevel(base)), found: { worth: number; rig: any }[] = [], end = Date.now() + 25000;
  for (const y of [-0.45, -0.5, -0.55, -0.6]) for (const tall of [21, 22]) for (const along of [-24, -16, -8, 0, 8, 16, 24]) for (const out of [-19, -15, -23]) for (const spring of [[20, 12], [15, 9]]) for (const chain of [[24, 8], [18, 6]]) {
    if (Date.now() > end) break;
    const rig = { kind: 'roll', scale: 1, at: [2, y], spring, wide: 76, tall, along, pinion: 10, cranks: [{ chain, arm: [13, 6], toward: 90, out, pens: [{ swing: tall / 2 - 1.6, dye: 'white' }, { swing: 4.2, dye: 'rose', across: true }] }] };
    const l = readLevel({ ...base, rig }), bad = amiss(l, room), long = seat(l)!.ports.map((q) => (q ? Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) : 0));
    found.push({ worth: Math.min(...long) + long.reduce((a, b) => a + b) / 10 - bad.length * 20 + tall / 10, rig: { ...rig, bad, long: long.map((v) => +v.toFixed(1)) } });
  }
  found.sort((a, b) => b.worth - a.worth);
  for (const f of found.slice(0, 6)) console.log('  ', f.worth.toFixed(1), JSON.stringify(f.rig));
}
