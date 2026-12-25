/** Pictures of levels at a phone's size: node plans/rough/shoot.mjs <out folder> <port> level[:frames[:bare]] ... */
import { chromium } from '@playwright/test';
const [out, port, ...shots] = process.argv.slice(2);
const taken = [];
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
page.on('pageerror', (e) => console.log('page error', e.message));
await page.goto(`http://localhost:${port}/?paused=1`);
await page.waitForFunction(() => window.game?.ready, null, { timeout: 60_000 });
for (const shot of shots) {
  const [id, frames = '90', how = ''] = shot.split(':');
  await page.evaluate(
    ([id, frames, how]) => {
      const g = window.game;
      if (!g.open(id)) throw new Error(`no level ${id}`);
      g.restart();
      if (how !== 'bare') for (const part of g.answers()[0]) g.place(part);
      g.step(+frames);
    },
    [id, frames, how],
  );
  await page.waitForTimeout(700);
  const file = `${out}/${id}-${frames}${how && '-' + how}.png`;
  taken.push(file);
  await page.screenshot({ path: file });
  console.log(shot, JSON.stringify(await page.evaluate(() => window.game.state().readings)));
}
// and all of them side by side, a plate each
const sheet = await browser.newPage({ viewport: { width: 390 * Math.min(4, taken.length), height: 460 * Math.ceil(taken.length / 4) } });
const { readFileSync } = await import('node:fs');
await sheet.setContent(
  `<body style="margin:0;display:flex;flex-wrap:wrap">${taken
    .map((f) => `<div style="width:390px;height:460px;overflow:hidden"><img style="width:390px;margin-top:-110px" src="data:image/png;base64,${readFileSync(f, 'base64')}"></div>`)
    .join('')}`,
);
await sheet.waitForTimeout(300);
await sheet.screenshot({ path: `${out}/sheet.png` });
await browser.close();
