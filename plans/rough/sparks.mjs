/** Looks for sparks: pixels far too bright for what is there, which the bloom smears. node plans/rough/sparks.mjs <port> [levels] */
import { chromium } from '@playwright/test';
const [port, some] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal'] });
await Promise.all(
  [[390, 844, 1], [390, 844, 2], [1280, 800, 1]].map(async ([width, height, deviceScaleFactor]) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
    await page.goto(`${port.startsWith("http") ? port : `http://localhost:${port}/`}?paused=1`);
    await page.waitForFunction(() => window.game?.ready, null, { timeout: 60_000 });
    await page.addStyleTag({ content: '#ui,#boot{visibility:hidden!important}' });
    const ids = some ? some.split(',') : await page.evaluate(() => window.game.levels().map((l) => l.id));
    const counter = await browser.newPage();
    let worst = [];
    for (const id of ids)
      for (const frames of [30, 47, 61]) {
        await page.evaluate(([id, n]) => { const g = window.game; if (g.state().level !== id) { g.open(id); g.restart(); } g.step(n); }, [id, frames]);
        await page.waitForTimeout(60);
        const shot = (await page.screenshot()).toString('base64');
        const white = await counter.evaluate(async (b64) => {
          const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
          const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
          c.drawImage(image, 0, 0);
          const d = c.getImageData(0, 0, image.width, image.height).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 215) n++;
          return n;
        }, shot);
        worst.push([white, id, frames]);
      }
    worst.sort((a, b) => b[0] - a[0]);
    console.log(width, 'x' + deviceScaleFactor, 'white pixels, the most first:', worst.slice(0, 6).map((w) => w.join(' ')).join(' | '));
  }),
);
await browser.close();
