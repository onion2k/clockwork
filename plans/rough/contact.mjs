/** Every level's bare plate, and one locked, side by side: node plans/rough/contact.mjs <out folder> <port> */
import { chromium } from '@playwright/test';
const [out, port] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => console.log('page error', e.message));
await page.goto(`http://localhost:${port}/?paused=1`);
await page.waitForFunction(() => window.game?.ready, null, { timeout: 60_000 });
const taken = [];
for (const id of await page.evaluate(() => window.game.levels().map((l) => l.id))) {
  await page.evaluate((id) => {
    const g = window.game;
    g.open(id);
    g.restart();
    g.step(90);
  }, id);
  await page.waitForTimeout(120);
  taken.push((await page.screenshot({ clip: { x: 0, y: 95, width: 390, height: 460 } })).toString('base64'));
}
const sheet = await browser.newPage({ viewport: { width: 390 * 8, height: 460 * 4 }, deviceScaleFactor: 0.6 });
await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${taken.map((t) => `<img width=390 height=460 src="data:image/png;base64,${t}">`).join('')}`);
await sheet.waitForTimeout(300);
await sheet.screenshot({ path: `${out}/contact.png` });
await browser.close();
