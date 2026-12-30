/**
 * The addresses where levels were tried. Those pages are closed: whoever still has one is given the game, with their own
 * save, and what a trial kept in their browser is left where it is.
 */
import { expect, test } from '@playwright/test';
import { LEVELS } from '../src/levels';
import { ready, start, watch } from './game';

/** What a trial left behind it, which is nobody's to read now and nobody's to take away. */
const LEFT = {
  'clockwork-trial-v1': '{"at":"t-1","solved":{"t-1":3}}',
  'clockwork-trial-tally-v1': '{"t-1":{"time":20,"solved":true}}',
  'clockwork-trial-spring-v1': '{"at":"t-2","solved":{}}',
  'clockwork-trial-spring-tally-v1': '{"t-2":{"goes":2}}',
  'clockwork-trial-shift-v1': '{"at":"dog-1","solved":{"dog-1":4}}',
};

for (const address of ['trial', 'trial=spring', 'trial=shift', 'trial=anything']) {
  test(`?${address} opens the game with the player’s own save, and leaves a trial’s alone`, async ({ page }) => {
    const problems = watch(page);
    const asked: string[] = [];
    await start(page, { paused: true, save: { at: 'odd-and-even', solved: { 'the-gap': 1 } } });
    await page.evaluate((left) => {
      for (const [key, value] of Object.entries(left)) localStorage.setItem(key, value);
      window.game!.place(window.game!.answers()[0][0]);
      window.game!.save();
    }, LEFT);
    page.on('request', (r) => asked.push(r.url()));
    await page.goto(`/?paused=1&${address}`);
    await ready(page);

    expect((await page.evaluate(() => window.game!.levels())).map(({ id }) => id)).toEqual(LEVELS.map(({ id }) => id));
    const state = await page.evaluate(() => window.game!.state());
    expect([state.level, state.placed.length]).toEqual(['odd-and-even', 1]);
    await page.evaluate(() => {
      window.game!.open('the-gap');
      for (const piece of window.game!.answers()[0]) window.game!.place(piece);
      window.game!.step(90);
    });
    await expect(page.locator('#felt, #send')).toHaveCount(0);
    expect(asked.filter((url) => /\/trial\/|tally/.test(url))).toEqual([]);
    const kept = await page.evaluate(
      (keys) => Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])),
      Object.keys(LEFT),
    );
    expect(kept).toEqual(LEFT);
    expect(problems).toEqual([]);
  });
}
