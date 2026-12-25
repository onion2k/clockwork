// Every way of putting a tray on a plate, one after another, worked out from the rules afresh: the answers a search said there were, counted again.
import { plate, said, PART } from './mech-engine.mjs'; import { readFileSync } from 'node:fs';
const [file, kinds, jump, count] = [process.argv[2], JSON.parse(process.argv[3]), JSON.parse(process.argv[4]), +process.argv[5]];
const eq = (a, b) => Math.abs(a - b) < 1e-9; let agree = 0, looked = 0, sets = 0; const end = Date.now() + 45000;
for (const line of readFileSync(file, 'utf8').trim().split('\n').slice(0, count)) { const b = JSON.parse(line); if (Date.now() > end) break;
  const p = plate(b.holes, b.own, b.middle, kinds, null, jump), { c, m, N, F, clash, touching, links, apart } = p, nH = b.holes.length, wants = b.want.split(' ');
  // speeds by going round until nothing changes; null where two routes disagree, or something is turned that cannot be
  const run = (on, used) => { const v = Array(nH).fill(null); v[0] = [1, 0]; const edges = []; for (const i of on) for (const j of on) if (i !== j && touching[i][j]) edges.push([i, j, 0]); for (const u of used) edges.push([links[u].i, links[u].j, links[u].kind ? -1 : 1], [links[u].j, links[u].i, links[u].kind ? -1 : 1]);
    for (let more = true; more; ) { more = false; for (const [i, j, link] of edges) { const a = c[i], d = c[j], x = v[a.h]; if (!x) continue; let y;
      if (link) y = [(link * x[0] * a.r) / d.r, x[1]]; else if (d.s === PART) { continue; } else if (a.s === PART) { if (x[1]) return null; y = [(-x[0] * a.r * p.arcs) / d.r / 4, p.arcs * Math.abs(x[0])]; } else y = [(-x[0] * a.r) / d.r, x[1]];
      const was = v[d.h]; if (!was) { v[d.h] = y; more = true; } else if (!eq(was[0], y[0]) || !eq(was[1], y[1])) return null; } }
    // a part-toothed cog is turned by its axle alone: where its axle is still, but a turning cog is in its teeth, nothing goes
    return v; };
  const right = (on, used) => { const v = run(on, used); return !!v && wants.every((w, d) => { const x = v[d + 1]; return x && `${said(x[0])}${x[1] ? `@${said(x[1])}` : ''}` === w; }); };
  const base = c.slice(0, F).map((_, i) => i), left = [0, ...b.tray, jump ? 1 : 0], found = [];
  const look = (on, used) => { sets++; if (!right(on, used)) return; for (const i of on) if (i >= F && right(on.filter((x) => x !== i), used.filter((u) => links[u].i !== i && links[u].j !== i))) return; for (const u of used) if (right(on, used.filter((x) => x !== u))) return; found.push([on, used]); };
  const linked = (on) => { look(on, []); const can = links.map((l, k) => k).filter((k) => { const l = links[k]; return on.includes(l.i) && on.includes(l.j) && c[l.i].s < PART && c[l.j].s < PART && !on.some((z) => l.bad[z]); }); for (const [n, u] of can.entries()) { look(on, [u]); for (const w of can.slice(n + 1)) if (links[u].kind !== links[w].kind && apart(links[u], links[w])) look(on, [u, w]); } };
  const fill = (i, on) => { if (i === m) return linked(on); fill(i + 1, on); if (left[c[i].s] > 0 && !on.some((z) => clash[z][i])) { left[c[i].s]--; fill(i + 1, [...on, i]); left[c[i].s]++; } };
  fill(F, base); looked++; if (found.length === 1) agree++; else console.log('NOT ONE', found.length, line.slice(0, 200)); }
console.log(`${file}: ${looked} plates, ${agree} with the one answer, ${(sets / 1e6).toFixed(1)}M placings tried`);
