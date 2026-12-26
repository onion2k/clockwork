/** Levels solved and seen from so far round, all of them or those named: node plans/rough/leans.mjs <port> <out> <width> <side°> <up°> <level…> */
import { chromium } from '@playwright/test';
const [, , port, out, w, side, up, ...ids] = process.argv, D = Math.PI / 180;
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu'] });
const p = await b.newPage({ viewport: { width: +w, height: 600 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('PE', e.message));
await p.goto(`http://localhost:${port}/?paused=1`); await p.waitForFunction(() => window.game?.ready, null, { timeout: 20000 });
await p.evaluate(() => window.game.step(60)); await p.waitForTimeout(600);
const all = ids.length ? ids : await p.evaluate(() => window.game.levels().map((l) => l.id));
const rows = [];
for (const one of all) { const [id, s = side, u = up] = one.split(':'); await p.evaluate(([id, a, c]) => { const g = window.game; g.open(id); g.restart(); for (const q of g.answers()[0]) g.place(q); g.step(200); g.turnTo(a, c); }, [id, s * D, u * D]); await p.waitForTimeout(50); rows.push((await p.screenshot({ clip: { x: 0, y: 60, width: +w, height: 340 } })).toString('base64')); }
const per = Math.min(all.length, 9), q = await b.newPage({ viewport: { width: per * (+w + 4), height: 300 }, deviceScaleFactor: Math.min(1, 1960 / (per * (+w + 4))) });
await q.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(${per},${w}px);gap:4px">${rows.map((i) => `<img style="width:${w}px" src="data:image/png;base64,${i}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out, fullPage: true }); await b.close();
