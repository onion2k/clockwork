// Each of the twelve at every speed a level could give it, from many places to begin: right at the one, and at no other.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({ console, Math, Map });
const here = new URL('.', import.meta.url).pathname;
vm.runInContext(['draw.js', 'one.js', 'two.js'].map((f) => readFileSync(here + f, 'utf8').replace("'use strict';", '')).join('\n') + '\nthis.M = MACHINES;', ctx);
const only = process.argv[2], KS = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 4 / 3, 3 / 2, 2, 3, 4, -1 / 4, -1 / 3, -1 / 2, -2 / 3, -3 / 4, -1, -4 / 3, -3 / 2, -2, -3, -4];
for (const m of ctx.M) {
  if (only && !m.name.includes(only)) continue;
  const run = (k, start, secs = 26) => {
    const s = m.make(), dt = 1 / 60; let u = 0, v = start, sum = 0, n = 0, at = 0;
    for (let t = 0; t < secs; t += dt) { const du = dt / m.every, dv = du * k; u += du; v += dv; if (k === 1) { const e = v - u; v -= (e - Math.round(e)) * (1 - Math.exp(-5 * dt)); } s.step(dt, u, v, du, dv, k === 1); if (t > secs * 0.6 && ++at % 10 === 0) { sum += s.ok(); n++; } }
    return sum / n;
  };
  const right = Math.min(...[0, 0.3, 0.7].map((p) => run(1, p)));
  const wrong = KS.map((k) => [Math.max(...[0, 0.13, 0.25, 0.38, 0.5, 0.63, 0.75, 0.88].map((p) => run(k, p, 18))), k]).sort((a, b) => b[0] - a[0]);
  console.log(m.name.padEnd(26), 'right', right.toFixed(2), ' nearest wrong:', wrong.slice(0, 5).map(([w, k]) => `${w.toFixed(2)} at ${k.toFixed(2)}`).join(', '));
}
