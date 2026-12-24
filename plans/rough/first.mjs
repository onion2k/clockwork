import { trains, luck, random, count, show, same } from './solver.mjs';
const level = { holes: [[0, 0], [3, 0], [0, 4], [3, 4]], dials: [{ at: 3, want: [1, 6] }], tray: count([1, 2, 2, 3, 4]) };
const all = trains(level, level.tray, 5), won = all.filter((t) => same(t.read[0], [1, 6]));
console.log('ways to turn the dial:', all.length, ' readings:', [...new Set(all.map((t) => show(t.read[0])))].join(', '));
for (const t of won) console.log('  solves:', t.parts.map((p) => `${p.s} at hole ${p.h} ${p.t ? 'upper' : 'lower'}`).join(', '));
console.log('random placing solves it', (100 * luck(level, 20000, random(3))).toFixed(1) + '%');
