import { trains, luck, random, count, show, same, W, H } from './solver.mjs';
const L = (name, stage, holes, dials, tray, most) => ({ name, stage, holes, dials: dials.map(([at, want]) => ({ at, want })), tray: stage === 'budget' ? [6, 6, 6, 6] : count(tray), list: tray, most });
export const levels = [
  L('First turn', 'exact', [[0, 0], [3, 0]], [[1, [-1, 2]]], [2]),
  L('Turn back', 'exact', [[0, 0], [2, 2], [2, 0]], [[1, [1, 1]]], [1, 1]),
  L('Big in the middle', 'exact', [[0, 0], [4, 4], [4, 0]], [[1, [1, 1]]], [1, 3]),
  L('Two on one', 'exact', [[3, 3], [0, 0], [0, 3]], [[1, [1, 4]]], [1, 2, 2]),
  L('Four holes', 'exact', [[0, 0], [3, 4], [3, 0], [0, 4]], [[1, [1, 6]]], [1, 2, 3]),
  L('Locked', 'exact', [[0, 0], [0, 4], [3, 0], [3, 4]], [[1, [1, 3]]], [2, 2, 3]),
  L('Your own way', 'budget', [[6, 5], [2, 1], [4, 5], [2, 5], [0, 5]], [[1, [-1, 3]]], [], 6),
  L('Two hands', 'budget', [[6, 3], [2, 3], [2, 7], [5, 7], [4, 3], [0, 7]], [[1, [1, 1]], [2, [-1, 3]]], [], 6),
L('Fast and slow', 'mixed', [[0, 7], [1, 3], [4, 3], [6, 4], [2, 7], [4, 7]], [[1, [2, 1]], [2, [-1, 1]]], [1, 1, 1, 2, 2, 2, 3], 6),
  L('Nothing obvious', 'mixed', [[5, 8], [2, 8], [5, 6], [2, 4], [5, 4], [6, 2]], [[1, [1, 2]]], [1, 1, 2, 2, 2, 3], 6),
];
for (const [i, l] of levels.entries()) {
  const xs = l.holes.map((p) => p[0]), ys = l.holes.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  // where the plate sits: the place nearest the holes' own middle that leaves the most answers standing
  const spots = []; for (let dx = -3; dx <= 3; dx += 0.5) for (let dy = -3; dy <= 3; dy += 0.5) spots.push([cx + dx, cy + dy]);
  const boxAt = ([x, y]) => [x - W / 2, y - H / 2, x + W / 2, y + H / 2], roomy = (b) => l.holes.every(([x, y]) => x - 1 >= b[0] - 0.01 && x + 1 <= b[2] + 0.01 && y - 1 >= b[1] - 0.01 && y + 1 <= b[3] + 0.01);
  spots.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
  let most = -1; for (const p of spots) { const b = boxAt(p); if (!roomy(b)) continue; const n = trains({ ...l, box: b }, l.tray, l.most ?? 4).filter((t) => l.dials.every((d, k) => same(t.read[k], d.want))).length; if (n > most) { most = n; l.mid = p; } if (l.stage !== 'budget' && n) break; }
  l.box = boxAt(l.mid);
  const near = Math.min(...l.holes.flatMap((a, x) => l.holes.slice(x + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
  const all = trains(l, l.tray, l.most ?? 4), right = all.filter((t) => l.dials.every((d, k) => same(t.read[k], d.want))), wrong = new Set(all.filter((t) => !right.includes(t)).map((t) => t.read.map(show).join(' & ')));
  const sizes = right.map((t) => t.parts.length).sort(), free = l.stage === 'mixed' ? trains(l, [6, 6, 6, 6], 5).filter((t) => l.dials.every((d, k) => same(t.read[k], d.want))).map((t) => t.parts.length).sort() : [];
  console.log(`${i + 1} ${l.name} [${l.stage}] want ${l.dials.map((d) => show(d.want)).join(' & ')} | answers ${right.length} (parts ${sizes.join(',')}) | wrong readings ${wrong.size}${wrong.size ? ` (${[...wrong].slice(0, 6).join('; ')})` : ''} | random ${(100 * luck(l, 6000, random(9 + i))).toFixed(1)}%${free.length ? ` | with any parts, answers of ${free.join(',')}` : ''} | nearest holes ${near} | plate middle ${l.mid.join(',')}`);
  for (const t of right.slice(0, 3)) console.log('     ' + t.parts.map((p) => `${p.s}@${l.holes[p.h].join(',')}${p.t ? ' upper' : ' lower'}`).join('  '));
}
