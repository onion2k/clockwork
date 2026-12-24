// node shot.mjs <out.png> <turned> [json of settings] [w] [h] [scale]
import { createRequire } from 'node:module'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(path.join(os.homedir(), 'projects/artshape-game-template/package.json'))('@playwright/test');
const [out, t = '2', k = '{}', w = '390', h = '844', s = '3'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu'] });
const page = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +s });
page.on('pageerror', async (e) => { console.log('ERR', e.message.slice(0, 400)); await b.close(); process.exit(1); }); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 500)));
const url = pathToFileURL(path.join(import.meta.dirname, 'clockwork.html')); url.searchParams.set('t', t); url.searchParams.set('k', k);
await page.goto(url.href);
await page.waitForFunction(() => window.done, null, { timeout: 15000 }).catch(async () => { console.log('never drew'); await b.close(); process.exit(1); });
await page.waitForTimeout(150); await page.screenshot({ path: out }); await b.close();
