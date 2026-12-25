// How many triangles the machine is drawn with, the most first, and how many of them throw a shadow.
import { Dressing } from '../../src/dressing';
import { LEVELS } from '../../src/levels';
import { PlateScene } from '../../src/picture';
import { Works } from '../../src/works';
const which = LEVELS.findIndex((l) => l.id === (process.argv[2] ?? 'which-on-which'));
const level = LEVELS[which];
const d = new Dressing();
const { pools } = d.still(level, which + 1, LEVELS.length);
d.write(new Works());
const rows = [...pools.map((p, i) => ['still ' + i, p] as const), ...d.pools.map((p, i) => ['moves ' + i, p] as const)].map(([n, p]) => {
  const each = p.mesh.indices.length / 3;
  return { n, each, count: p.count, all: each * p.count, shadow: !p.finish.surface?.glow };
});
rows.sort((a, b) => b.all - a.all);
const sum = (r: typeof rows) => r.reduce((t, x) => t + x.all, 0);
console.log('groups', rows.length, 'triangles', sum(rows), 'in shadow', sum(rows.filter((r) => r.shadow)));
for (const r of rows.slice(0, 22)) console.log(r.n.padEnd(10), String(r.each).padStart(6), 'x', r.count, '=', r.all, r.shadow ? 'shadow' : '');
const s = new PlateScene();
const before = s.still(level, which + 1, LEVELS.length);
console.log('all still groups', before.length, 'triangles', before.reduce((t, g) => t + (g.mesh.indices.length / 3) * (g.count ?? 1), 0));
