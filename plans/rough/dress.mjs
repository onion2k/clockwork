/** One level at a phone's, a small phone's and a desktop's size: node plans/rough/dress.mjs <out folder> <port> level[:frames[:bare]] ... */
import { chromium } from '@playwright/test';
const [out, port, ...shots] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal'] });
const sizes = process.env.ALL ? [[320, 568, 2], [844, 390, 2], [768, 1024, 1]] : [[390, 844, 2], [1280, 800, 1]];
await Promise.all(
  sizes.map(async ([width, height, deviceScaleFactor]) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
    page.on('pageerror', (e) => console.log('page error', e.message));
    page.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
    await page.goto(`http://localhost:${port}/?paused=1`);
    await page.waitForFunction(() => window.game?.ready, null, { timeout: 60_000 });
    for (const shot of shots) {
      const [id, frames = '90', how = ''] = shot.split(':');
      await page.evaluate(
        ([id, frames, how]) => {
          const g = window.game;
          if (!g.open(id)) throw new Error(`no level ${id}`);
          g.restart();
          // it is seen as it was before anything is put on, so that what comes about is news
          g.step(120);
          if (how !== 'bare') for (const part of g.answers()[0]) g.place(part);
          g.step(+frames);
        },
        [id, frames, how],
      );
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/${id}${how && '-' + how}-${width}.png` });
    }
    const ms = await page.evaluate(() => window.game.measureFrame());
    console.log(width, 'frame', ms.toFixed(2), 'boot', (await page.evaluate(() => window.game.bootMs)).toFixed?.(0));
  }),
);
await browser.close();
