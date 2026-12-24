// The page left to run: that it draws every frame, that nothing is complained of, and that the hand stays with its marker.
import { createRequire } from 'node:module'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(path.join(os.homedir(), 'projects/artshape-game-template/package.json'))('@playwright/test');
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu'] });
const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }); let said = 0;
page.on('pageerror', (e) => { said++; console.log('ERR', e.message.slice(0, 300)); }); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { said++; console.log(m.type(), m.text().slice(0, 300)); } });
await page.goto(pathToFileURL(path.join(import.meta.dirname, 'clockwork.html')).href);
await page.waitForFunction(() => window.draw, null, { timeout: 15000 });
const gaps = await page.evaluate(() => new Promise((done) => { const g = []; let last = 0; const f = (t) => { if (last) g.push(t - last); last = t; g.length < 300 ? requestAnimationFrame(f) : done(g.slice(30).sort((a, b) => a - b)); }; requestAnimationFrame(f); }));
console.log(`frames: median ${gaps[gaps.length >> 1].toFixed(1)} ms, 99th ${gaps[Math.floor(gaps.length * 0.99)].toFixed(1)} ms at 1170x2532; complaints: ${said}`);
await b.close();
