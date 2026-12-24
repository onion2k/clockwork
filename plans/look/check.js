// Turns the train through two turns of the dial and looks for teeth passing through each other, and the ratio asked for.
import { TEETH, wheels, toothOutline, angleAt, TARGET } from './level.js';
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > p[1] !== e > p[1] && p[0] < ((d - a) * (p[1] - b)) / (e - b) + a) c = !c; } return c; };
const placed = (w, t) => { const a = angleAt(w, t), c = Math.cos(a), s = Math.sin(a); return toothOutline(w.size).map(([x, y]) => [w.x + x * c - y * s, w.y + x * s + y * c]); };
const edgeDist = (p, poly) => { let m = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [x1, y1] = poly[j], [x2, y2] = poly[i], dx = x2 - x1, dy = y2 - y1; const u = Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] - x1 - u * dx, p[1] - y1 - u * dy)); } return m; };
let worst = 0, checked = 0;
for (const off of [0, 0.5]) for (const w0 of wheels.filter((w) => w.meshes)) {
  const w = { ...w0, phase: w0.phase + (off * 2 * Math.PI) / (w0.size * TEETH) };
  const d = wheels.find((o) => o.id === w.meshes); let deep = 0;
  for (let k = 0; k < 240; k++) {
    const t = (k / 240) * ((2 * Math.PI) / TEETH) * 3 / Math.abs(d.speed), A = placed(d, t), B = placed(w, t);
    const near = (p, o, r) => Math.hypot(p[0] - o.x, p[1] - o.y) < r;
    for (const p of A) if (near(p, w, w.size * 10 + 3) && inside(p, B)) deep = Math.max(deep, edgeDist(p, B));
    for (const p of B) if (near(p, d, d.size * 10 + 3) && inside(p, A)) deep = Math.max(deep, edgeDist(p, A));
    checked++;
  }
  console.log(`${off ? 'half a tooth out, ' : ''}${d.id} -> ${w.id}: deepest overlap ${deep.toFixed(3)} of a ${(20 / TEETH).toFixed(2)} module`); worst = Math.max(worst, deep);
}
for (const a of wheels) for (const b of wheels) if (a.id < b.id && a.tier === b.tier && a.meshes !== b.id && b.meshes !== a.id && Math.hypot(a.x - b.x, a.y - b.y) < (a.size + b.size) * 10 + 4) console.log('CLASH', a.id, b.id);
const dial = wheels.find((w) => w.at === 'dial');
console.log('speeds', wheels.map((w) => `${w.id} ${w.speed.toFixed(4)}`).join(', '), '| dial on target:', Math.abs(dial.speed - TARGET) < 1e-12);
