// Where a drawing machine goes on each of the chalk plates, and which teeth, arms and wheel at its rim leave every chain to be seen: npx tsx plans/rough/chalk-place.ts [id]
import { amiss, seat } from '../../src/seat';
import { readLevel, type Level } from '../../src/level';
import { seen } from '../../src/stand';
import { PLATE } from '../../src/view';
type P = [number, number];
const slate = (loops: number, out: number, swing: number, dye: string, more: object[] = []) => ({ loops, out, pens: [{ swing, dye }, ...more] });
const [BLUE, YELLOW] = [-6, 3];
const PLATES: any[] = [
  { id: 'first-flower', holes: [[0, 2], [2, 0], [6, 1], [0, 0]], dials: [[1, 1, 1, 1, 1]], middle: [3, 4], sizes: [1, 1], most: 1.04, cranks: [slate(5, 14.3, 9.1, 'white')] },
  { id: 'widdershins', holes: [[1, 2], [1, 0], [4, 2], [7, 2], [3, 0]], dials: [[1, -1, 1, 1, 1]], middle: [4, -1], sizes: [1, 1, 2], chains: 1, most: 0.94, cranks: [slate(-6, 15.6, 7.3, 'rose')] },
  { id: 'full-bloom', holes: [[1, 1], [1, 3], [3, 1], [6, 3], [5, 1]], dials: [[1, 2, 3, 1, 1]], middle: [4, -1], sizes: [1, 1, 2, 3], chains: 1, crossed: true, most: 0.74, cranks: [slate(7, 12.6, 12.4, 'lemon')] },
  { id: 'snowflake', holes: [[8, 4], [2, 0], [2, 2], [2, 4], [5, 4]], dials: [[1, 2, 1, 1, 1], [2, -2, 1, 1, 1]], middle: [5, 1], sizes: [1, 1, 2], chains: 1, crossed: true, most: 1.02, cranks: [slate(BLUE, 17.2, 7.4, 'sky', [{ swing: 4.4, dye: 'sky' }]), slate(YELLOW, 6, 5, 'lemon')] },
];
const asked = process.argv[2];
for (const p of PLATES) {
  if (asked && asked !== p.id) continue;
  const base = { id: p.id, name: p.id, holes: p.holes, dials: p.dials.map(([hole, n, d, tier, size]: number[]) => ({ hole, want: { n, d }, tier, size })), middle: p.middle, tray: { kind: 'parts', sizes: p.sizes }, chains: p.chains ?? 0, crossed: p.crossed ?? false };
  const bare = readLevel(base), room = seen(bare), k = room.widest(), [cx, cy] = room.at(k), free = room.free[k];
  const scale = Math.min(p.most ?? 1.16, Math.floor(((free - 0.4) / 28.4) * 50) / 50);
  const at: P = [+(((cx - PLATE.x) / 10) + p.middle[0]).toFixed(2), +(((cy - 1.08 - PLATE.y) / 10) + p.middle[1]).toFixed(2)];
  console.log(p.id, 'free', free.toFixed(1), 'scale', scale, 'at', at);
  const found: { worth: number; rig: any }[] = [], end = Date.now() + 30000;
  // the slate goes as the spring does where there is a wheel between, and the other way where there is none: the first drawing says which
  const idle = Math.sign(p.cranks[0].loops) === Math.sign(p.dials[0][1]);
  const beds = [[36, 8, 24], [30, 8, 24], [36, 10, 30], [24, 8, 36], [30, 8, 20], [30, 10, 30], [24, 8, 30], [28, 8, 24]].map(([a, b, teeth]) => ({ spring: [a, b], teeth, turns: (a * teeth) / (b * 72) }));
  const gears = (crank: any, want: number, turns: number): any[] => { const need = Math.abs((crank.loops * turns) / want), out: any[] = []; for (const a of [16, 18, 20, 24, 30, 36]) for (const b of [6, 8, 9, 10, 12]) for (const c of [6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24]) for (const d of [6, 7, 8]) if (Math.abs((a * c) / (b * d) - need) < 1e-9) out.push({ chain: [a, b], arm: [c, d] }); return out.sort((x, y) => Math.abs(x.arm[0] - 16) - Math.abs(y.arm[0] - 16)).slice(0, 3); };
  const widest = Math.max(...p.cranks.map((c: any) => (Math.asin(Math.min(0.98, (c.pens[0].swing + 3.6) / c.out)) * 180) / Math.PI));
  let s = 7; const pick = <T>(of: readonly T[]): T => of[(s = (s * 1103515245 + 12345) % 2147483648) % of.length], whole = Array.from({ length: 30 }, (_, i) => i * 12);
  let n = 0;
  while (Date.now() < end) {
    n++;
    const bed = pick(beds), sets = p.cranks.map((c: any, i: number) => gears(c, p.dials[i][1] / p.dials[i][2], bed.turns)); if (sets.some((g: any) => !g.length)) continue;
    const t = pick(whole), toward = pick(whole), turn = pick([-40, -60, -90, 180, 90, 60]);
    const cranks = p.cranks.map((c: any, i: number) => { const { loops: __, ...rest } = c; return { ...pick(sets[i]) as any, toward: (t + (i ? turn : 0) + 360) % 360, ...rest }; });
    const rig = { kind: 'slate', scale, at, spring: bed.spring, rim: { teeth: bed.teeth, toward, by: idle ? pick(whole) : null }, sponge: 0, cranks };
    // on the far side of all of them from where the slate goes
    const turns = cranks.map((c: any) => (((c.toward - cranks[0].toward + 540) % 360) - 180) * (idle ? 1 : -1)), last = cranks[0].toward + (idle ? 1 : -1) * (Math.max(...turns) + (cranks.length > 1 && turns[1] > 0 ? 62 : widest)); rig.sponge = Math.round(last + 720) % 360;
    let l: Level; try { l = readLevel({ ...base, rig }); } catch (e) { if (!/two wheels|over the chain/.test(String(e))) console.log((e as Error).message); continue; }
    const bad = amiss(l, room), at2 = seat(l)!, long = at2.ports.map((q) => (q ? Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) : 0));
    found.push({ worth: Math.min(...long) + long.reduce((a, b) => a + b) / 10 - bad.length * 20 + 0.3 * bed.turns - 0.02 * Math.min(...[45, 135, 225, 315].map((a) => Math.abs(a - toward))), rig: { ...rig, bad, long: long.map((v) => +v.toFixed(1)) } });
  }
  found.sort((a, b) => b.worth - a.worth); console.log(p.id, n, 'tried', found.filter((f) => !f.rig.bad.length).length, 'good');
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
