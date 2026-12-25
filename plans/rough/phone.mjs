// The game as a phone would have it: a screen of 411 points at 2.625 pixels each, and a GPU whose word that a frame is
// done comes 25 ms late whatever was drawn. Says which rungs it goes to in twelve seconds, and how many pixels it draws.
//   node plans/rough/phone.mjs <url> [milliseconds between frames, for one that shows them late as well]
import { chromium } from '@playwright/test';
const [, , url, late = '0'] = process.argv;
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal'] });
const page = await browser.newPage({
  viewport: { width: 411, height: 760 },
  deviceScaleFactor: 2.625,
  isMobile: true,
  hasTouch: true,
});
await page.addInitScript((late) => {
  const done = GPUQueue.prototype.onSubmittedWorkDone;
  GPUQueue.prototype.onSubmittedWorkDone = function () {
    return done.call(this).then(() => new Promise((r) => setTimeout(r, 25)));
  };
  if (!late) return;
  const next = window.requestAnimationFrame.bind(window);
  let last = 0;
  window.requestAnimationFrame = (each) =>
    next(function again(now) {
      if (now - last < late - 4) return next(again);
      last = now;
      each(now);
    });
}, Number(late));
await page.goto(url);
await page.waitForFunction(() => window.game?.ready, null, { timeout: 60_000 });
const went = await page.evaluate(async () => {
  const out = [],
    from = performance.now();
  while (performance.now() - from < 12_500) {
    const rung = JSON.stringify(window.game.rung());
    if (out.at(-1)?.rung !== rung) out.push({ at: Math.round(performance.now() - from) / 1000, rung });
    await new Promise((r) => setTimeout(r, 100));
  }
  return out;
});
for (const { at, rung } of went) console.log(`${at.toFixed(1)} s`, rung);
console.log(await page.evaluate(() => document.getElementById('view').width), 'pixels across, of', Math.round(411 * 2.625));
await browser.close();
