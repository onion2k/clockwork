// The eight chain levels of plans/chains.md, worked by the rough engine: every answer, one chain at most.
import { plate, trains } from './chain-engine.mjs';
const L = [
  ['A long reach', [[0,0],[0,5]], [[1,1]], [0,2.5], [1,0,0,0]],
  ['Out of reach', [[2,1],[5,6],[2,3],[5,3]], [[-2,1]], [3.5,3.5], [2,1,0,0]],
  ['Upstairs', [[1,2],[1,8],[1,5],[4,2]], [[-1,4]], [2.5,5], [1,2,0,0]],
  ['Two ways at once', [[0,7],[0,4],[3,4],[3,7],[0,1]], [[-1,1],[1,1]], [1.5,4], [2,2,0,0]],
  ['Round the dial', [[4,4],[1,1],[1,4],[4,1],[1,7]], [[1,2],[-1,2]], [2.5,4], [2,2,0,0]],
  ['Down and back', [[1,7],[2,2],[5,2],[5,7],[7,7],[3,8]], [[-1,2],[1,1]], [4,5], [1,3,2,0]],
  ['Three for one', [[7,2],[3,7],[1,1],[6,7],[5,2],[3,2]], [[2,1]], [4,4], [2,2,2,0]],
  ['Three times', [[0,4],[4,0],[1,0],[0,2],[4,4],[6,4]], [[3,1]], [3,2], [2,2,1,0]],
];
const out = {};
for (const [name, holes, want, middle, tray] of L) { const p = plate(holes, want.length, middle), found = new Set(); let all = 0; const n = tray.reduce((a, b) => a + b);
  const whole = trains(p, tray, n, 1, (on, ch, sn, sd) => { all++; if (!want.every(([a, b], i) => sn[i + 1] === a && sd[i + 1] === b)) return; const c = ch < 0 ? null : p.chains[ch]; const w = on.slice(1).map((i) => p.c[i]).sort((a, b) => a.h - b.h || a.t - b.t).map((x) => [x.h, x.t, x.s]); const k = c && [p.c[c.i].t, ...[p.c[c.i].h, p.c[c.j].h].sort((a, b) => a - b)]; found.add(JSON.stringify({ wheels: w, chain: k })); }, 2e7);
  out[name] = [...found].map(JSON.parse); console.log(name, 'trains', all, whole ? '' : 'CUT SHORT', 'answers', found.size, [...found].join('  ')); }
