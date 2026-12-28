/**
 * The game installed: what a browser puts on a home screen, and what opens
 * from there with no network. The first of these are played on the game as it
 * is built and served to a player, in a folder of its own with other games
 * beside it, since the dev server has no worker. The browser's own offer to
 * install is made there too, to a browser with a profile, a test's window
 * being a private one that nothing can be installed from; what is pressed is
 * an offer of the test's.
 */
import { readFileSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { build, preview, type PreviewServer } from 'vite';
import { offer, ready, start, watch } from './game';

const app = (page: Page) => page.evaluate(() => window.game!.app());

test.describe('as it is built', () => {
  // the folder the game has on GitHub Pages, so that a path from the root is one that fails here first
  const base = '/clockwork/';
  let out: string, served: PreviewServer, home: string;

  /** The game built, with this for its title: as the next version of it is, where nothing but the page has changed. */
  const built = (title: string) =>
    build({
      base,
      logLevel: 'error',
      build: { outDir: out, emptyOutDir: true },
      plugins: [{ name: 'title', transformIndexHtml: (html) => html.replace('<title>Clockwork', `<title>${title}`) }],
    });
  /** What is kept, by name, once the worker has all of it and answers for the page. */
  const keeping = async (page: Page) => {
    await expect.poll(() => app(page).then((a) => a.worker)).toBe('ready');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    return page.evaluate(() => caches.keys());
  };

  test.beforeAll(async () => {
    out = mkdtempSync(join(tmpdir(), 'clockwork-'));
    await built('Clockwork');
    served = await preview({ base, logLevel: 'silent', build: { outDir: out }, preview: { port: 5212 } });
    home = served.resolvedUrls!.local[0];
  });
  test.afterAll(async () => {
    await served.close();
    rmSync(out, { recursive: true, force: true });
  });

  test('it is kept whole once it is ready, and opens with no network as it was left', async ({ page, context }) => {
    const problems = watch(page);
    // another game's cache, and one this game had before
    await page.addInitScript(() => void ['chess-1', 'clockwork-old'].map((name) => caches.open(name)));
    await page.goto(`${home}?paused=1`);
    await ready(page);
    const names = await keeping(page);
    expect(names).toEqual(['chess-1', expect.stringMatching(/^clockwork-[0-9a-f]{16}$/)]);
    const files = await page.evaluate(async (name) => {
      const keys = await (await caches.open(name)).keys();
      return keys.map((key) => new URL(key.url).pathname);
    }, names[1]);
    expect(files).toEqual([
      expect.stringMatching(/^\/clockwork\/assets\/index-.*\.js$/),
      expect.stringMatching(/^\/clockwork\/assets\/index-.*\.js$/),
      '/clockwork/index.html',
      '/clockwork/manifest.webmanifest',
    ]);

    const left = await page.evaluate(() => {
      const g = window.game!;
      g.open('round-about');
      g.restart();
      g.place(g.answers()[0][0]);
      g.save();
      return g.state().placed;
    });
    expect(left).toHaveLength(1);
    await context.setOffline(true);
    // from the home screen it is opened where the manifest says, and not where it was
    await page.goto(home);
    await ready(page);
    const back = await page.evaluate(() => window.game!.state());
    expect([back.level, back.placed]).toEqual(['round-about', left]);
    expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('the levels being tried are kept with it, and open with no network', async ({ page, context }) => {
    const problems = watch(page);
    await page.goto(`${home}?paused=1`);
    await ready(page);
    await keeping(page);
    await context.setOffline(true);
    await page.goto(`${home}?paused=1&trial`);
    await ready(page);
    const { steps } = JSON.parse(readFileSync('src/trial/levels.json', 'utf8')) as { steps: { name: string }[] };
    await expect(page.locator('h1')).toHaveText(`I${steps[0].name}`);
    await expect(page.locator('#send')).toHaveCount(1);
    // and the levels that are tried by themselves are of the same build
    for (const [which, name] of [
      ['spring', 'The spring waits'],
      ['step', 'A wheel that ticks'],
      ['stamp', 'The stamp'],
    ]) {
      await page.goto(`${home}?paused=1&trial=${which}`);
      await ready(page);
      await expect(page.locator('h1')).toHaveText(`I${name}`);
    }
    await context.setOffline(false);
    expect(problems).toEqual([]);
  });

  test('a new version is played on the next load, and is the one kept', async ({ page, context }) => {
    await page.goto(`${home}?paused=1`);
    await ready(page);
    const [was] = await keeping(page);
    await built('Clockwork, wound');
    try {
      await page.reload();
      await ready(page);
      await expect(page).toHaveTitle('Clockwork, wound');
      await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain(was);
      expect(await page.evaluate(() => caches.keys())).toHaveLength(1);
      await context.setOffline(true);
      await page.goto(home);
      await ready(page);
      await expect(page).toHaveTitle('Clockwork, wound');
    } finally {
      await built('Clockwork');
    }
  });

  test('a browser offers to install it, and finds nothing wrong with it', async ({ playwright }) => {
    const { channel, launchOptions } = test.info().project.use;
    const profile = join(out, 'profile');
    const context = await playwright.chromium.launchPersistentContext(profile, { channel, ...launchOptions });
    try {
      const page = await context.newPage();
      await page.goto(home);
      await ready(page);
      const cdp = await context.newCDPSession(page);
      const { errors, url } = await cdp.send('Page.getAppManifest');
      expect(errors).toEqual([]);
      expect(url).toBe(`${home}manifest.webmanifest`);
      expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
      await expect.poll(() => app(page), { timeout: 20_000 }).toEqual({ worker: 'ready', offered: true });
      await page.getByRole('button', { name: 'Levels' }).click();
      await expect(page.getByRole('button', { name: 'Install' })).toBeVisible();
    } finally {
      await context.close();
    }
  });
});

const asked = (page: Page) => page.evaluate(() => (window as Window & { asked?: number }).asked);

test('Install is in the list while the browser offers it, and asks once', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const problems = watch(page);
  await start(page);
  const install = page.locator('#install');
  // the dev server's page has no worker to keep an old copy of it
  expect(await app(page)).toEqual({ worker: 'none', offered: false });
  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(install).toBeHidden();
  // false is that the browser's own bar was stopped
  expect(await offer(page)).toBe(false);
  await expect(install).toBeVisible();
  // on the narrowest phone, beside what closes the list and what mutes the game, with the title between
  const boxes = await page.locator('#levels .top').evaluate((top) =>
    Array.from(top.querySelectorAll('button, h2'), (el) => {
      const { left, right, height } = el.getBoundingClientRect();
      return { left, right, height };
    }),
  );
  expect(boxes).toHaveLength(4);
  for (const [i, { left, right, height }] of boxes.entries()) {
    if (i) expect(left).toBeGreaterThanOrEqual(boxes[i - 1].right + 4);
    expect(right).toBeLessThanOrEqual(320);
    if (i !== 1) expect(height).toBeGreaterThanOrEqual(44);
  }
  await install.click();
  expect(await asked(page)).toBe(1);
  await expect(install).toBeHidden();
  // offered again, and installed from the browser's own menu
  await offer(page);
  await expect(install).toBeVisible();
  await page.evaluate(() => dispatchEvent(new Event('appinstalled')));
  await expect(install).toBeHidden();
  expect(await asked(page)).toBe(1);
  expect(problems).toEqual([]);
});
