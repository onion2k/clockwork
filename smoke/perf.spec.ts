/**
 * What the game costs a player, held to a budget and to what it cost
 * before: how long it takes to boot, what a frame costs to draw at the
 * standard view, and how much is downloaded. The budget is what a good
 * browser game may cost at all; the baseline is what this one cost at the
 * last commit, so a step toward the budget is noticed as much as a step
 * over it.
 *
 *   npm run perf               the figures, held to smoke/perf-baseline.json and the budget
 *   npm run perf:update        the baseline written again, after a change meant to move it
 *
 * In `npm run smoke` it is run alone, after every other test is done: those run three at a time, and a frame timed
 * beside them would read the others' work.
 *
 * The boot and the frame are this machine's, headless on its own GPU, and
 * both wobble from run to run; the tolerances were set by running it several
 * times first. The frame is the least of many samples, and one that reads
 * slow is measured again before it is believed. The download is the built
 * bundle, gzipped, and does not wobble at all, so it is held to the byte. How
 * each is judged is in `judging.ts`, with its tests.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { start, watch } from './game';
import { moved as hasMoved, type Figures } from './judging';

const BASELINE = 'smoke/perf-baseline.json';
/** What the game may cost at all, on this machine, whatever it cost before. */
export const BUDGET = { bootMs: 3000, frameMs: 8, bundleBytes: 400 * 1024 };

/** How many times a frame that reads slow is measured, before it is believed. */
const LOOKS = 5;

/** The figures written down, or null where there are none, or they are about to be written again. */
function written(): Partial<Figures> | null {
  if (process.env.PERF_UPDATE) return null;
  try {
    return JSON.parse(readFileSync(BASELINE, 'utf8')) as Partial<Figures>;
  } catch {
    throw new Error('no baseline: run npm run perf:update first');
  }
}

/** The built game's download: every script and stylesheet in dist/, gzipped, in bytes. */
function bundleBytes(): number {
  execFileSync('npx', ['vite', 'build', '--logLevel', 'silent'], { stdio: 'ignore' });
  const dir = 'dist/assets';
  let bytes = 0;
  for (const f of readdirSync(dir)) {
    if (!/\.(js|css)$/.test(f)) continue;
    if (!statSync(join(dir, f)).isFile()) continue;
    bytes += gzipSync(readFileSync(join(dir, f))).length;
  }
  return bytes;
}

test('boots, draws and downloads within budget, and as it did before', { tag: '@perf' }, async ({ page }, info) => {
  test.setTimeout(180_000);
  const problems = watch(page);
  const baseline = written();
  const bundle = bundleBytes();
  await start(page, { paused: true });
  const boot = await page.evaluate(() => window.game!.bootMs);
  // the standard view: one level solved, with a bed of sand on its easel. It is named, for it was whichever came last, and when
  // that was another the frame got quicker with nothing done to it
  const seen = await page.evaluate(() => {
    const g = window.game!;
    g.open('the-long-shore');
    g.restart();
    for (const part of g.answers()[0]) g.place(part);
    g.step(90);
    return g.state();
  });
  expect([seen.level, seen.solved]).toEqual(['the-long-shore', true]);
  // Another program at work on the GPU doubles a frame for seconds at a time, and nothing ever makes one quicker than
  // it is. So one that reads slow is measured again, a little later, and the least is what it costs: a frame that has
  // truly grown slower reads slow every time.
  let frame = Infinity;
  for (let go = 0; go < LOOKS; go++) {
    if (go) await page.waitForTimeout(1500);
    // it keeps the GPU drawing for a quarter of a second before it times
    frame = Math.min(frame, await page.evaluate(() => window.game!.measureFrame()));
    const was = baseline?.frameMs;
    if (was !== undefined && (frame <= was || !hasMoved('frameMs', was, frame))) break;
  }
  const now: Figures = { bootMs: Math.round(boot), frameMs: Math.round(frame * 1000) / 1000, bundleBytes: bundle };
  info.annotations.push({ type: 'perf', description: JSON.stringify(now) });
  console.log(
    `perf: boot ${now.bootMs} ms, frame ${now.frameMs} ms, download ${now.bundleBytes} bytes (${(now.bundleBytes / 1024).toFixed(1)} kB)`,
  );

  if (!baseline) {
    writeFileSync(BASELINE, `${JSON.stringify(now, null, 2)}\n`);
    console.log('perf baseline written');
  } else {
    const moved: string[] = [];
    for (const key of ['bootMs', 'frameMs', 'bundleBytes'] as const) {
      const was = baseline[key];
      if (was === undefined) {
        moved.push(`${key} ${now[key]} (not in the baseline)`);
        continue;
      }
      const out = hasMoved(key, was, now[key]);
      console.log(`  ${key}: ${was} -> ${now[key]} (${out ? 'MOVED' : 'within tolerance'})`);
      if (out) moved.push(`${key} ${was} -> ${now[key]}`);
    }
    expect(moved, 'moved from the baseline: if that was meant, npm run perf:update, and say why').toEqual([]);
  }
  expect(now.bootMs, 'boot within budget').toBeLessThanOrEqual(BUDGET.bootMs);
  expect(now.frameMs, 'frame within budget').toBeLessThanOrEqual(BUDGET.frameMs);
  expect(now.bundleBytes, 'download within budget').toBeLessThanOrEqual(BUDGET.bundleBytes);
  expect(problems).toEqual([]);
});
