/**
 * The sound as a player gets it, in a real browser with a real AudioContext:
 * a wheel placed and a level solved are told of and heard, the spring ticks with the game's own time and
 * stops with it, the mute is kept in the save and the `m` key works it, and
 * a bank before the first gesture is silent and breaks nothing. What is
 * heard is the package's and a person's ear; what is held here is that the
 * game asks for it at the right moments, and that a console error from the
 * audio fails the test.
 *
 * The launch args let the context run without a gesture (playwright.config.ts),
 * so the API can drive it; the test of the first gesture holds it back.
 */
import { expect, test, type Page } from '@playwright/test';
import { start, watch } from './game';

/** Solve the first level and clear it, as many times as asked, playing `frames` after each, and come back with the voices. */
function solves(page: Page, times: number, frames: number) {
  return page.evaluate(
    ([n, f]) => {
      const g = window.game!;
      g.wake(); // the API drives no key, so it stands in for the first gesture
      const [part] = g.answers()[0];
      const voices: number[] = [];
      for (let i = 0; i < n; i++) {
        g.restart();
        g.place(part);
        for (let s = 0; s < f; s++) {
          g.step(1);
          voices.push(g.sound().voices);
        }
      }
      return voices;
    },
    [times, frames],
  );
}

/** The browser's own next frames, with the game paused, so that nothing the game does can be mistaken for a clock. */
function frames(page: Page, n: number) {
  return page.evaluate(
    (count) =>
      new Promise<void>((resolve) => {
        let left = count;
        const tick = () => (--left > 0 ? requestAnimationFrame(tick) : resolve());
        requestAnimationFrame(tick);
      }),
    n,
  );
}

test('a wheel placed and a level solved are told to the sound, and are heard', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  expect(await page.evaluate(() => window.game!.sound().voices), 'silent before anything is played').toBe(0);
  const voices = await solves(page, 1, 40);
  const events = await page.evaluate(() => window.game!.events());
  expect(
    events.filter((e) => e === 'sound place'),
    'the wheel is told to the sound',
  ).toHaveLength(1);
  expect(
    events.filter((e) => e === 'sound solve'),
    'and so is the solving',
  ).toHaveLength(1);
  expect(Math.max(...voices), 'voices sounding').toBeGreaterThanOrEqual(1);
  expect(problems).toEqual([]);
});

test('a wheel that solves the level adds a voice for itself and one for the chime', async ({ page }) => {
  const problems = watch(page);
  // the same frames twice, one with a wheel placed and one without, and the voices counted at once, before the
  // audio clock can end any: what the wheel adds is all that differs
  const voicesAfter = async (place: boolean) => {
    await start(page, { paused: true });
    return page.evaluate((put) => {
      const g = window.game!;
      g.restart();
      g.wake();
      g.step(30);
      if (put) g.place(g.answers()[0][0]);
      g.step(1);
      return { voices: g.sound().voices, solved: g.state().solved };
    }, place);
  };
  const without = await voicesAfter(false);
  const placed = await voicesAfter(true);
  expect(without.solved).toBe(false);
  expect(placed.solved).toBe(true);
  expect(placed.voices - without.voices, 'the place and the solve').toBe(2);
  expect(problems).toEqual([]);
});

test('never more voices than the pool holds, over 300 frames of solving', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  const voices = await solves(page, 30, 10);
  expect(voices).toHaveLength(300);
  expect(Math.max(...voices), 'the most at once').toBeLessThanOrEqual(16);
  expect(Math.max(...voices), 'and some were heard').toBeGreaterThanOrEqual(1);
  const events = await page.evaluate(() => window.game!.events());
  expect(events.filter((e) => e === 'sound solve')).toHaveLength(30);
  expect(await page.evaluate(() => window.game!.invariants())).toEqual([]);
  expect(problems).toEqual([]);
});

test('the spring ticks with the game’s time, a tooth at a time, and not while paused or locked', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  const ticks = () => page.evaluate(() => window.game!.sound().ticks);
  expect(await ticks()).toBe(0);
  await page.evaluate(() => {
    window.game!.wake();
    window.game!.step(600);
  });
  // ten seconds of a spring at 0.9 radians a second, past a tooth of sixteen
  const ticked = await ticks();
  expect(ticked).toBe(22);
  await frames(page, 5);
  expect(await ticks(), 'paused, with frames drawn').toBe(ticked);
  await page.evaluate(() => {
    const g = window.game!;
    g.open('odd-and-even');
    g.place({ hole: 2, tier: 0, size: 1 });
    g.place({ hole: 4, tier: 0, size: 1 });
    g.place({ hole: 3, tier: 0, size: 2 });
    g.step(1);
  });
  expect((await page.evaluate(() => window.game!.state())).locked).toBe(true);
  const jammed = await ticks();
  await page.evaluate(() => window.game!.step(300));
  expect(await ticks(), 'locked').toBe(jammed);
  // let it run by itself for a moment, then stop it again and see it stop
  await page.evaluate(() => {
    window.game!.restart();
    window.game!.resume();
  });
  await expect.poll(ticks).toBeGreaterThan(jammed);
  await page.evaluate(() => window.game!.pause());
  const stopped = await ticks();
  await frames(page, 5);
  expect(await ticks(), 'paused again').toBe(stopped);
  expect(problems).toEqual([]);
});

test('wake stands in for the first gesture, makes the context once, and the saved mute and volume go into it', async ({
  page,
}) => {
  const problems = watch(page);
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    (window as unknown as { made: number }).made = 0;
    window.AudioContext = class extends Real {
      constructor(...args: ConstructorParameters<typeof Real>) {
        super(...args);
        (window as unknown as { made: number }).made++;
      }
    };
  });
  await start(page, { save: { muted: true, volume: 0.4 }, paused: true });
  const made = () => page.evaluate(() => (window as unknown as { made: number }).made);
  expect(await made(), 'no context at boot').toBe(0);
  expect(await page.evaluate(() => window.game!.sound())).toEqual({
    awake: false,
    voices: 0,
    muted: true,
    volume: 0.4,
    ticks: 0,
  });
  await page.evaluate(() => window.game!.wake());
  await page.evaluate(() => window.game!.wake());
  await page.keyboard.press('x');
  expect(await made(), 'one context however it is woken').toBe(1);
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ awake: true, muted: true, volume: 0.4 });
  expect(problems).toEqual([]);
});

test('a mute made before any gesture is kept in the save and goes into the context when it is made', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page, { paused: true });
  await page.evaluate(() => window.game!.mute(true));
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ awake: false, muted: true });
  expect(JSON.parse(await page.evaluate(() => window.game!.save()))).toMatchObject({ muted: true });
  await page.evaluate(() => window.game!.wake());
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ awake: true, muted: true });
  expect(problems).toEqual([]);
});

test('mute through the API is kept in the save', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ muted: false, volume: 1 });
  await page.evaluate(() => window.game!.mute(true));
  expect((await page.evaluate(() => window.game!.sound())).muted).toBe(true);
  expect(JSON.parse(await page.evaluate(() => window.game!.save()))).toMatchObject({ muted: true, volume: 1 });
  await page.evaluate(() => window.game!.mute(false));
  expect((await page.evaluate(() => window.game!.sound())).muted).toBe(false);
  expect(problems).toEqual([]);
});

test('the m key toggles the mute, and a reload keeps it', async ({ page }) => {
  const problems = watch(page);
  await start(page);
  await page.keyboard.press('m');
  await expect.poll(() => page.evaluate(() => window.game!.sound().muted)).toBe(true);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.game?.ready ?? false), { timeout: 60_000 }).toBe(true);
  expect((await page.evaluate(() => window.game!.sound())).muted, 'kept across the reload').toBe(true);
  await page.keyboard.press('m');
  await expect.poll(() => page.evaluate(() => window.game!.sound().muted)).toBe(false);
  expect(problems).toEqual([]);
});

test('a save without the sound set plays with the defaults', async ({ page }) => {
  const problems = watch(page);
  await start(page, { save: { at: 'round-about' } });
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ muted: false, volume: 1 });
  expect((await page.evaluate(() => window.game!.state())).level).toBe('round-about');
  expect(problems).toEqual([]);
});

test('a save that was kept with the sound set comes back with it', async ({ page }) => {
  const problems = watch(page);
  await start(page, { save: { muted: true, volume: 0.4 } });
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ muted: true, volume: 0.4 });
  expect(problems).toEqual([]);
});

test('a save with the sound wrong is played with the defaults and no error', async ({ page }) => {
  const problems = watch(page);
  // a hand-made or damaged save: a string for the mute, a volume past the top
  await start(page, { save: { muted: 'yes', volume: 7 } as never });
  expect(await page.evaluate(() => window.game!.sound())).toMatchObject({ muted: false, volume: 1 });
  expect(problems).toEqual([]);
});

test('a wheel placed before any gesture is told of, silent, and breaks nothing; the first key wakes it', async ({
  page,
}) => {
  const problems = watch(page);
  // the browser's own rule, put back for this page: a context that says it is suspended until resume is called
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    let resumed = false;
    window.AudioContext = class extends Real {
      get state() {
        return resumed ? super.state : 'suspended';
      }
      resume() {
        resumed = true;
        return super.resume();
      }
    };
  });
  await start(page, { paused: true });
  expect(await page.evaluate(() => window.game!.sound().awake), 'no context before a gesture').toBe(false);
  // placed through the API without waking it: the API's wake stands in for a gesture, and this test holds it back
  const voices = await page.evaluate(() => {
    const g = window.game!;
    g.place(g.answers()[0][0]);
    const out: number[] = [];
    for (let s = 0; s < 40; s++) {
      g.step(1);
      out.push(g.sound().voices);
    }
    return out;
  });
  const events = await page.evaluate(() => window.game!.events());
  expect(events, 'told of').toContain('sound solve');
  expect(Math.max(...voices), 'silent, and not queued').toBe(0);
  expect(await page.evaluate(() => window.game!.sound().ticks), 'no tick either').toBe(0);
  expect(await page.evaluate(() => window.game!.sound().awake), 'still no context').toBe(false);
  await page.keyboard.press('x');
  expect(await page.evaluate(() => window.game!.sound().awake), 'made by the key').toBe(true);
  await expect
    .poll(async () => {
      await page.evaluate(() => window.game!.step(10));
      return page.evaluate(() => window.game!.sound().voices);
    })
    .toBeGreaterThanOrEqual(1);
  expect(problems).toEqual([]);
});
