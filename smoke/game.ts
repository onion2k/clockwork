/**
 * What the smoke tests share: starting the game in a page, from a save if
 * the test wants one, and waiting until it is ready; and watching the page
 * for errors. Everything else a test does goes through `window.game`, the
 * game's test API (`src/debug.ts`), whose types these tests compile against.
 */
import { expect, type CDPSession, type Page } from '@playwright/test';
import type { GameApi } from '../src/debug';
import type { Kind } from '../src/game';
import type { Save } from '../src/progress';
import type { Piece } from '../src/train';

declare global {
  interface Window {
    game?: GameApi;
  }
}

/** Errors on the page, and requests that failed, collected as they happen. */
export function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()} ${m.location().url}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`));
  return problems;
}

/** What day the smoke tests are on, so that no picture of the list changes with the day: a Wednesday, at noon. */
export const TEST_DATE = new Date(2027, 0, 13, 12);

/**
 * The date the page has, given to it before its own scripts run: the date alone, and not the browser's clock, which would
 * take the game's frames and timers and what the perf gate measures with it.
 */
export const dateIs = (page: Page, date: Date) =>
  page.addInitScript((at) => {
    const Real = Date;
    class Fixed extends Real {
      constructor(...args: unknown[]) {
        super(...((args.length ? args : [at]) as [number]));
      }
      static override now() {
        return at;
      }
    }
    window.Date = Fixed as DateConstructor;
  }, date.getTime());

/**
 * The game in the page, from a save if given (written before the page's own
 * scripts run, and only on the first load, so a reload keeps what was
 * played), and ready. `paused` stops it before a frame of its own has run,
 * so everything after is the test's own stepping. The date is the tests' own unless another is given, and the levels the
 * game's own unless a `trial` is, which is by its address.
 */
export async function start(
  page: Page,
  options: { save?: Partial<Save>; paused?: boolean; date?: Date; trial?: string } = {},
) {
  const { save, paused, date = TEST_DATE, trial } = options;
  await dateIs(page, date);
  if (save)
    await page.addInitScript((s) => {
      if (sessionStorage.getItem('game-test-seeded')) return;
      localStorage.setItem('clockwork-save-v1', JSON.stringify(s));
      sessionStorage.setItem('game-test-seeded', '1');
    }, save);
  await page.goto(`/?${[paused && 'paused=1', trial && `trial=${trial}`].filter(Boolean).join('&')}`);
  await ready(page);
}

/** Wait until the game is booted and its frame loop running, or say what the boot screen was stuck on. */
export async function ready(page: Page) {
  try {
    await expect.poll(() => page.evaluate(() => window.game?.ready ?? false), { timeout: 60_000 }).toBe(true);
    await expect(page.locator('#boot')).toHaveClass(/gone/);
    // and faded right away: a picture taken in the middle of the fade is dim, and a busy machine takes it then
    await expect(page.locator('#boot')).toHaveCSS('opacity', '0');
  } catch {
    throw new Error(`the game did not boot: ${await page.locator('#bootMsg').textContent()}`);
  }
}

/** The browser's offer, told to the page: `window.asked` is how many times the page has taken one up. */
export const offer = (page: Page) =>
  page.evaluate(() => {
    const w = window as Window & { asked?: number };
    w.asked ??= 0;
    const prompt = () => Promise.resolve(void w.asked!++);
    return dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt }));
  });

export interface At {
  x: number;
  y: number;
}

/** Real fingers, through the browser's own protocol. */
export async function fingers(page: Page) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: (At & { id?: number })[]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(({ x, y, id }) => ({ x, y, id: id ?? 1 })),
    });
  return {
    send,
    async tap(at: At) {
      await send('touchStart', at);
      await send('touchEnd');
    },
    async drag(from: At, to: At) {
      await send('touchStart', from);
      await send('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
      await send('touchMove', to);
      await send('touchEnd');
    },
  };
}

/** Hint pressed, and what it then shows. */
export async function hinted(page: Page) {
  await page.getByRole('button', { name: 'Hint', exact: true }).tap();
  // the plate is come back to for it, where an easel was looked at
  await page.evaluate(() => window.game!.step(45));
  return (await page.evaluate(() => window.game!.state().shown))!;
}

/** A wheel or the chain taken from the tray by a finger and let go where it is to be, and what is then on the plate. */
export async function dragged(page: Page, touch: Awaited<ReturnType<typeof fingers>>, piece: Piece) {
  const kind: Kind = 'from' in piece ? 'chain' : piece.ticks ? 'step' : piece.size;
  const from = await page.evaluate((k) => window.game!.inTray(k), kind);
  const to = await page.evaluate((t) => window.game!.where(t), 'from' in piece ? piece : piece.hole);
  await touch.drag(from!, to!);
  await page.evaluate(() => window.game!.step(2));
  const { placed, chain } = await page.evaluate(() => window.game!.state());
  return [...placed, chain];
}
