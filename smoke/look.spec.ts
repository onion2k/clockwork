/**
 * What the game looks like, held to pictures taken before. Every other check
 * is on what the game does; nothing until now noticed a palette gone muddy,
 * a light lost, or a wheel drawn over the dial.
 *
 * Each scene is set through the test API with the game paused and a fixed
 * number of frames stepped, so the same machine draws the same pixels every
 * run. The pictures are in `smoke/screens/`. They are this machine's GPU:
 * another one will draw them a little differently, so the pictures are not
 * worth arguing with from elsewhere.
 *
 *   npm run look               the scenes against the pictures
 *   npm run look:update        the pictures written again, after a change meant to alter them
 *
 * A failure leaves the picture, what was drawn and the difference in
 * `test-results/`. Look at all three before deciding which is right.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { ways } from '../scripts/ways';
import { readDays, type DaysFile } from '../src/days';
import { LEVELS } from '../src/levels';
import { fromSaved, type SavedPiece } from '../src/progress';
import type { Piece } from '../src/train';
import { start, watch } from './game';
import type { GameState } from '../src/debug';
import { HALTED } from './halting';
import { ONE_WAY } from './running';
import { PAIRED } from './pairing';

// as many at a time as there are workers: what else the machine is at does not move a pixel
test.describe.configure({ mode: 'parallel' });

/**
 * How far the pictures may differ before it is a change and not the GPU: not a pixel whose colour is off by more
 * than 0.02, Playwright's own measure of a colour's difference. Drawn on thirty pages just booted, ten of them with
 * every core at other work, the template's scene matched its picture to the pixel even at a threshold of 0, so there
 * is no drift here to allow for. Playwright leaves out a pixel it takes for the edge of a shape smoothed: four such
 * differed, byte for byte, between the picture and one written again two weeks and six renderer versions later. The
 * five-hundredth of the pixels it used to forgive was 2,048 of them, and a button over the scene is 701. A game that
 * draws more (grass, particles, fog) measures its own drift the same way, before it chooses: `/gate-moved` says how.
 */
const TOLERANCE = { maxDiffPixels: 0, threshold: 0.02 };
/**
 * The same, but for one pixel, and for the desktop's page alone. The browser smooths the curve of the icon that clears
 * the plate in one of two ways, a pixel apart: of 92 pictures 88 had it one way and 4 the other, and nothing else
 * moved. The other two pages were pictured 324 times and never drifted as far as the threshold.
 */
const DESKTOP_PAGE = { ...TOLERANCE, maxDiffPixels: 1 };

type DogState = Pick<GameState, 'dog' | 'up' | 'changing'>;
/** The first Sunday's, which is a day whose spring waits. */
const SUNDAY = readDays(JSON.parse(readFileSync('src/days/days.json', 'utf8')) as DaysFile)[6].level;

/** The page's own things put out of sight, so that a picture is of the plate alone; they keep their places. */
const bare = (page: Page) => page.addStyleTag({ content: '#ui { visibility: hidden !important }' });

/** A level with its first answer on, as it stands after a second and a half. */
async function scene(page: Page, id: string) {
  await start(page, { paused: true });
  await bare(page);
  await page.evaluate((level) => {
    const g = window.game!;
    g.open(level);
    g.restart();
    for (const part of g.answers()[0]) g.place(part);
    g.step(90);
  }, id);
}

test.describe('what it looks like', () => {
  test('a plate, solved and turning', async ({ page }) => {
    const problems = watch(page);
    await scene(page, 'which-on-which');
    await expect(page.locator('#view')).toHaveScreenshot('plate.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  test('a small thing added to the plate is a change', async ({ page }, info) => {
    // while the pictures are being written this would write its own, button and all, over the plate's
    test.skip(!['none', 'missing'].includes(info.config.updateSnapshots), 'the pictures are being written');
    // the gate held to itself: a button a fifth the size of a thumb, which a tolerance of a five-hundredth of the
    // pixels let through, and let through four times over in a game copied from here
    await scene(page, 'which-on-which');
    await page.evaluate(() => {
      const button = document.createElement('button');
      button.textContent = 'Go';
      Object.assign(button.style, { position: 'fixed', left: '600px', top: '380px', font: '12px sans-serif' });
      document.body.append(button);
    });
    let seen = '';
    try {
      await expect(page.locator('#view')).toHaveScreenshot('plate.png', { ...TOLERANCE, timeout: 5000 });
    } catch (e) {
      seen = String(e);
    }
    expect(seen, 'the picture with a button on it matched the picture without').toMatch(/pixels \(ratio/);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('a plate with two dials', async ({ page }) => {
    const problems = watch(page);
    await scene(page, 'left-over');
    await expect(page.locator('#view')).toHaveScreenshot('plate-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  test('a chain round two wheels of an upper tier, turning', async ({ page }) => {
    const problems = watch(page);
    await scene(page, 'the-long-way');
    await expect(page.locator('#view')).toHaveScreenshot('chain-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  // each kind there is, on the first level that has it, lit
  for (const id of LEVELS.filter((l, i) => l.toy && LEVELS.findIndex((o) => o.toy === l.toy) === i).map((l) => l.id))
    test(`the toy of ${id}`, async ({ page }) => {
      const problems = watch(page);
      await scene(page, id);
      const { box, kind } = await page.evaluate(() => {
        const g = window.game!;
        g.step(60);
        return { box: g.toyBox()!, kind: g.toy().kind! };
      });
      const { left: x, top: y, right, bottom } = box;
      const clip = { x, y, width: right - x, height: bottom - y };
      await expect(page).toHaveScreenshot(`toy-${kind.replace(' ', '-')}.png`, { ...TOLERANCE, clip });
      expect(problems).toEqual([]);
    });

  // each kind there is, on the first two levels that have it, and the smallest there is: in step, in the window it is
  // seen through
  const RIGGED = LEVELS.flatMap(({ id, rig }) => (rig ? [{ id, rig }] : []));
  const least = Math.min(...RIGGED.map(({ rig }) => rig.scale)),
    // each of those who run out and home is as good as a kind
    sort = ({ rig }: (typeof RIGGED)[number]) => (rig.kind === 'fetch' ? rig.who : rig.kind);
  for (const { id, rig } of RIGGED.filter(
    (one, i) => one.rig.scale === least || RIGGED.slice(0, i).filter((o) => sort(o) === sort(one)).length < 2,
  ))
    test(`the rig of ${id}`, async ({ page }) => {
      const problems = watch(page);
      await scene(page, id);
      const {
        left: x,
        top: y,
        right,
        bottom,
      } = (await page.evaluate(
        // a picture takes a whole turn of its cams, and is wiped of what was there first
        (frames) => {
          const g = window.game!,
            go = document.querySelector<HTMLButtonElement>('#easel')!;
          if (!go.hidden) go.click();
          g.step(frames);
          return g.toyBox();
        },
        rig.kind === 'draughtsman' ? 640 : 420,
      ))!;
      const clip = { x, y, width: right - x, height: bottom - y };
      await expect(page).toHaveScreenshot(`rig-${id}.png`, { ...TOLERANCE, clip });
      expect(problems).toEqual([]);
    });

  test('the arrows of a level just opened: which way the blue wheel should go, and how fast for the red', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await bare(page);
    const { each, spring } = await page.evaluate(() => {
      const g = window.game!;
      g.open('last-of-all');
      g.restart();
      g.step(100);
      return g.clues();
    });
    expect([...each, spring]).toEqual([1, 1]);
    await expect(page.locator('#view')).toHaveScreenshot('clue-bright-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  for (const [picture, id, frames, pieces] of [
    // three that are right, the last of them under a wheel as large as it is that is not, as they come
    ['gold-stack-phone', 'which-on-which', 70, [[2, 1, 1], [3, 0, 1], [4, 0, 2], [4, 1, 2]]], // prettier-ignore
    // a chain and a wheel of each tier, among the arrows of the dials, once they are steady
    ['gold-chain-phone', 'two-for-one', 250, [[3, 0, 1], ['chain', 0, 0, 3], [4, 1, 2], [4, 0, 1]]], // prettier-ignore
    ['gold-belt-phone', 'hand-in-hand', 250, [[3, 1, 2], ['chain', 1, 1, 3], [3, 0, 1]]], // prettier-ignore
  ] as [string, string, number, SavedPiece[]][])
    test(`what is right gone gold, as it is asked: ${picture}`, async ({ page }) => {
      const problems = watch(page);
      await page.setViewportSize({ width: 270, height: 600 });
      await start(page, { paused: true });
      await bare(page);
      const rightly = await page.evaluate(
        ([level, on, n]) => {
          const g = window.game!;
          g.open(level);
          g.restart();
          g.step(300);
          const refused = on.map((piece) => g.place(piece));
          g.ask();
          g.step(n);
          return refused.every((why) => !why) && g.gold().length;
        },
        [id, pieces.map(fromSaved), frames] as const,
      );
      expect(rightly).toBe(pieces.length - 1);
      await expect(page.locator('#view')).toHaveScreenshot(`${picture}.png`, TOLERANCE);
      expect(problems).toEqual([]);
    });

  test('a train built from the blue wheel: an arrow round each wheel of it, the last one put on the brightest', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await bare(page);
    const joined = await page.evaluate(() => {
      const g = window.game!;
      g.open('up-and-over');
      g.restart();
      g.step(240);
      g.place({ hole: 4, tier: 1, size: 2 });
      g.step(140);
      g.place({ hole: 3, tier: 1, size: 1 });
      g.step(50);
      return Object.values(g.clues().joined).map((j) => +j.bright.toFixed(2));
    });
    expect(joined).toEqual([1, 0.25]);
    await expect(page.locator('#view')).toHaveScreenshot('clue-joined-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  // as far round as a finger can take it, the one way and the other: into a toy's well, a stage and an easel
  for (const [what, id, side, up] of [
    ['toy', 'five-in-hand', 0.42, 0.25],
    ['stage', 'up-and-over', -0.42, 0.25],
    ['easel', 'first-flower', 0.42, -0.25],
  ] as const)
    test(`the eye turned to look into the ${what} of ${id}`, async ({ page }) => {
      const problems = watch(page);
      await scene(page, id);
      if (what === 'easel') {
        await page.evaluate(() => {
          document.getElementById('easel')!.click();
          window.game!.step(60);
        });
        expect((await page.evaluate(() => window.game!.gaze())).over).toBe(1);
      }
      await page.evaluate(([a, b]) => window.game!.turnTo(a, b), [side, up] as const);
      await expect(page.locator('#view')).toHaveScreenshot(`turned-${what}-phone.png`, TOLERANCE);
      expect(problems).toEqual([]);
    });

  test('a plate with a rig and nothing on it: the cakes going by bare, and a little of each chain in its port', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await bare(page);
    const { cakes } = await page.evaluate(() => {
      const g = window.game!;
      g.open('the-gap');
      g.restart();
      g.step(400);
      return g.rig();
    });
    // the hands stand between two cakes
    expect([cakes!.hands, cakes!.topped]).toEqual([0.5, 0]);
    await expect(page.locator('#view')).toHaveScreenshot('rig-still-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  // a crank that stands draws only the ring or the line that what is under it goes by in, a cam that stands a line across,
  // and a wrong one what is not painted; a rake that is wrong goes over the stones, and leaves nothing round them
  for (const [how, id, on] of [
    ['still', 'first-flower', []],
    ['still', 'garland', []],
    ['still', 'curiosity', []],
    [
      'wrong',
      'curiosity',
      [
        { hole: 3, tier: 0, size: 3 },
        { hole: 2, tier: 0, size: 1 },
        { hole: 2, tier: 1, size: 1 },
        { tier: 1, from: 1, to: 2 },
      ],
    ],
    [
      'wrong',
      'full-bloom',
      [
        { hole: 4, tier: 0, size: 3 },
        { hole: 4, tier: 1, size: 1 },
        { tier: 1, from: 1, to: 4 },
      ],
    ],
    [
      'wrong',
      'snowflake',
      [
        { hole: 4, tier: 0, size: 2 },
        { hole: 4, tier: 1, size: 2 },
      ],
    ],
    [
      'wrong',
      'garland',
      [
        { hole: 2, tier: 0, size: 1 },
        { hole: 2, tier: 1, size: 1 },
        { tier: 0, from: 0, to: 2 },
      ],
    ],
    // a garden with nothing pressed in it, whose stones are all there is to go by
    ['still', 'stepping-stones', []],
    [
      'wrong',
      'still-water',
      [
        { hole: 2, tier: 0, size: 2 },
        { hole: 2, tier: 1, size: 1 },
        { hole: 3, tier: 0, size: 2 },
        { tier: 1, from: 1, to: 2 },
      ],
    ],
  ] as [string, string, Piece[]][])
    test(`the drawing of ${id}, ${how}`, async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await bare(page);
      const { box, done, lifted, refused } = await page.evaluate(
        ([level, put]) => {
          const g = window.game!;
          g.open(level);
          g.restart();
          const refused = put.map((p) => g.place(p));
          g.step(1);
          document.querySelector<HTMLButtonElement>('#easel')!.click();
          g.step(499);
          const { drawing, draughtsman } = g.rig();
          return { box: g.toyBox()!, done: (drawing ?? draughtsman)!.done, lifted: drawing?.lifted ?? 0, refused };
        },
        [id, on] as const,
      );
      expect(refused).toEqual(on.map(() => null));
      expect([done, lifted]).toEqual([0, 0]);
      const clip = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
      await expect(page).toHaveScreenshot(`drawing-${id}-${how}.png`, { ...TOLERANCE, clip });
      expect(problems).toEqual([]);
    });

  // what is put on, where it is to be wrong: the bird before the doors, the frog under the rope, a hammer and a seal late
  for (const [kind, still, wrong, on] of [
    ['cuckoo', 'odd-and-even', 'odd-and-even', [{ hole: 3, tier: 0, size: 2 }]],
    ['frog', 'piggyback', 'second-helping', [{ tier: 0, from: 0, to: 1 }]],
    [
      'smiths',
      'up-and-over',
      'hand-in-hand',
      [
        { tier: 0, from: 0, to: 2 },
        { hole: 2, tier: 1, size: 2 },
      ],
    ],
    [
      'seals',
      'low-and-high',
      'cold-shoulder',
      [
        { tier: 0, from: 0, to: 2 },
        { hole: 2, tier: 1, size: 2 },
      ],
    ],
    ['bears', 'tight-corner', 'red-dust', [{ hole: 3, tier: 0, size: 2 }]],
    [
      'serpent',
      'set-in-its-ways',
      'the-last-word',
      [
        { hole: 3, tier: 1, size: 1 },
        { tier: 0, from: 0, to: 3 },
      ],
    ],
    [
      'boat',
      'stuck-fast',
      'left-out-in-the-rain',
      [
        { tier: 0, from: 0, to: 2 },
        { hole: 2, tier: 1, size: 1 },
      ],
    ],
    [
      'mouse',
      'on-top-of-it',
      'both-sides',
      [
        { hole: 2, tier: 1, size: 1 },
        { tier: 1, from: 1, to: 2 },
        { hole: 4, tier: 0, size: 2 },
      ],
    ],
    [
      'sweets',
      'any-old-how',
      'rough-and-ready',
      [
        { hole: 2, tier: 0, size: 1 },
        { hole: 4, tier: 0, size: 1 },
        { hole: 4, tier: 1, size: 2 },
        { tier: 0, from: 0, to: 4 },
      ],
    ],
    [
      'horse',
      'crossed-over',
      'elbow-grease',
      [
        { hole: 2, tier: 1, size: 1 },
        { hole: 3, tier: 0, size: 1 },
        { tier: 0, from: 0, to: 1 },
      ],
    ],
  ] as [string, string, string, Piece[]][])
    for (const [how, id, pieces] of [
      ['still', still, []],
      ['wrong', wrong, on],
    ] as const)
      test(`the stage of the ${kind}, ${how}`, async ({ page }) => {
        const problems = watch(page);
        await start(page, { paused: true });
        await bare(page);
        const { box, rig, refused } = await page.evaluate(
          ([level, put]) => {
            const g = window.game!;
            g.open(level);
            g.restart();
            const refused = put.map((p) => g.place(p));
            g.step(500);
            return { box: g.toyBox()!, rig: g.rig(), refused };
          },
          [id, pieces] as const,
        );
        expect(refused).toEqual(pieces.map(() => null));
        expect([rig.kind, rig.lamps]).toEqual([kind, 0]);
        const { left: x, top: y, right, bottom } = box;
        const clip = { x, y, width: right - x, height: bottom - y };
        await expect(page).toHaveScreenshot(`stage-${kind}-${how}.png`, { ...TOLERANCE, clip });
        expect(problems).toEqual([]);
      });

  test('wheels that are rusted on, among those that are not', async ({ page }) => {
    const problems = watch(page);
    await scene(page, 'tight-corner');
    await expect(page.locator('#view')).toHaveScreenshot('rusted-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  test('a belt crossed between two wheels, turning', async ({ page }) => {
    const problems = watch(page);
    await scene(page, 'the-other-way-about');
    await expect(page.locator('#view')).toHaveScreenshot('belt-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  test('a plate with a rig driven the wrong way round: the blue train held at its signal', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await bare(page);
    const { trains } = await page.evaluate(() => {
      const g = window.game!;
      g.open('last-of-all');
      g.restart();
      g.place({ hole: 2, tier: 0, size: 1 });
      g.place({ hole: 2, tier: 1, size: 1 });
      g.place({ tier: 1, from: 1, to: 2 });
      for (let i = 0; i < 6000 && g.rig().trains!.stopped < 0; i++) g.step(1);
      g.step(20);
      return g.rig();
    });
    expect(trains!.stopped).toBeGreaterThanOrEqual(0);
    await expect(page.locator('#view')).toHaveScreenshot('rig-wrong-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  test('the machine as a plate comes right: steam out, the lever going over and the liquid going up', async ({
    page,
  }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await bare(page);
    const machine = await page.evaluate(() => {
      const g = window.game!;
      g.open('cold-shoulder');
      g.restart();
      g.step(60);
      for (const part of g.answers()[0]) g.place(part);
      g.step(30);
      return g.machine();
    });
    expect(machine.vented).toBeLessThan(0.6);
    await expect(page.locator('#view')).toHaveScreenshot('machine-wakes-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });

  for (const [loop, id, on, picture] of [
    ['chain', 'the-long-way', { tier: 1, from: 1, to: 5 }, 'held-chain-phone.png'],
    ['belt', 'crossed-over', { tier: 0, from: 0, to: 1 }, 'held-belt-phone.png'],
  ] as const)
    test(`a ${loop} in the hand, round the two wheels it would go on`, async ({ page }) => {
      const problems = watch(page);
      await scene(page, id);
      const { from, to } = await page.evaluate((lane) => {
        const g = window.game!;
        g.unchain();
        g.step(1);
        return { from: g.inTray('chain')!, to: g.where(lane)! };
      }, on);
      const touch = await page.context().newCDPSession(page);
      for (const [type, at] of [
        ['touchStart', from],
        ['touchMove', to],
      ] as const)
        await touch.send('Input.dispatchTouchEvent', { type, touchPoints: [at] });
      const hand = await page.evaluate(() => {
        window.game!.step(1);
        return window.game!.hand();
      });
      expect(hand.heldChain?.on).toEqual(on);
      await expect(page.locator('#view')).toHaveScreenshot(picture, TOLERANCE);
      expect(problems).toEqual([]);
    });

  test('a wheel in the hand over the plate, and the holes it would go in', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await bare(page);
    // two wheels of its answer on, and a third carried to where it goes
    const { from, to } = await page.evaluate(() => {
      const g = window.game!;
      g.open('fair-wind');
      g.restart();
      g.place({ hole: 2, tier: 0, size: 1 });
      g.place({ hole: 3, tier: 0, size: 1 });
      g.step(90);
      return { from: g.inTray(1)!, to: g.where(4)! };
    });
    const touch = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove', at: { x: number; y: number }) =>
      touch.send('Input.dispatchTouchEvent', { type, touchPoints: [at] });
    await send('touchStart', from);
    await send('touchMove', to);
    const hand = await page.evaluate(() => {
      window.game!.step(1);
      return window.game!.hand();
    });
    expect(hand.held?.size).toBe(1);
    expect(hand.rings).toContain(4);
    await expect(page.locator('#view')).toHaveScreenshot('held-phone.png', TOLERANCE);
    expect(problems).toEqual([]);
  });
});

test('a train that has locked, and the machine with its needle in the red', async ({ page }) => {
  const problems = watch(page);
  await start(page, { paused: true });
  await bare(page);
  const { locked } = await page.evaluate(() => {
    const g = window.game!;
    g.open('odd-and-even');
    g.restart();
    g.step(60);
    for (const [hole, size] of [
      [2, 1],
      [4, 1],
      [3, 2],
    ] as const)
      g.place({ hole, tier: 0, size });
    g.step(75);
    return g.state();
  });
  expect(locked).toBe(true);
  await expect(page.locator('#view')).toHaveScreenshot('machine-locked.png', TOLERANCE);
  expect(problems).toEqual([]);
});

test.describe('a wheel in the hand, and those it would meet', () => {
  for (const [tier, plate] of [
    ['on top', [0, 1]],
    ['underneath', [0]],
  ] as const)
    test(tier, async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await bare(page);
      const { from, to } = await page.evaluate((tiers) => {
        const g = window.game!;
        g.open('up-and-over');
        g.restart();
        for (const tier of tiers) g.place({ hole: 3, tier, size: 1 });
        g.step(90);
        return { from: g.inTray(2)!, to: g.where(4)! };
      }, plate);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 4 });
      const hand = await page.evaluate(() => {
        window.game!.step(1);
        return window.game!.hand();
      });
      expect(hand.links).toHaveLength(tier === 'on top' ? 2 : 1);
      await expect(page.locator('#view')).toHaveScreenshot(`meets-${tier.replace(' ', '-')}.png`, TOLERANCE);
      expect(problems).toEqual([]);
    });
});

/** The page with the plate under it, as it is met: the buttons, the words and the list. */
test.describe('the page round the plate', () => {
  const part = (hole: number, tier: 0 | 1, size: 1 | 2 | 3 | 4) => ({ hole, tier, size });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    test('two dials, one right and one wrong', async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      const readings = await page.evaluate(
        (parts) => {
          const g = window.game!;
          g.open('left-over');
          g.restart();
          for (const p of parts) g.place(p);
          g.step(90);
          return g.state().readings;
        },
        [part(4, 0, 1), part(5, 0, 1)],
      );
      expect(readings).toEqual(['right', 'still']);
      await expect(page.locator('#line')).toHaveText('Lower dial: still');
      await expect(page).toHaveScreenshot('page-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });

    test('an easel with its drawing nearly done, and the plate it is driven from with the drawing on its button', async ({
      page,
    }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await page.evaluate(() => {
        const g = window.game!;
        g.open('full-bloom');
        g.restart();
        g.step(2);
        for (const p of g.answers()[0]) g.place(p);
        g.step(400);
      });
      await expect(page.getByRole('button', { name: 'Back to the plate' })).toBeVisible();
      await expect(page).toHaveScreenshot('easel-phone.png', TOLERANCE);
      await page.getByRole('button', { name: 'Back to the plate' }).tap();
      await page.evaluate(() => window.game!.step(60));
      await expect(page).toHaveScreenshot('easel-plate-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });

    test('a garden with only its stones to go by, raked wrong and seen from the plate, and then raked right', async ({
      page,
    }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await page.evaluate(() => {
        const g = window.game!;
        g.open('stepping-stones');
        g.restart();
        g.step(240);
        for (const p of [
          { hole: 3, tier: 0, size: 3 },
          { hole: 3, tier: 1, size: 1 },
          { tier: 1, from: 1, to: 3 },
        ] as Piece[])
          g.place(p);
        g.step(500);
      });
      await expect(page.locator('#line')).toHaveText('The rake runs over a stone');
      await expect(page).toHaveScreenshot('garden-wrong-phone.png', TOLERANCE);
      await page.evaluate(() => {
        const g = window.game!;
        g.restart();
        for (const p of g.answers()[0]) g.place(p);
        g.step(900);
      });
      await expect(page.locator('#line')).toHaveText('Solved');
      await expect(page).toHaveScreenshot('garden-right-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });

    // a wheel that is not there, in a cell of its own and behind another of its size; and what is said of a long way round
    for (const [how, id, picture] of [
      ['in a cell of its own', 'short-of-one', 'missing-phone.png'],
      ['behind another of its size', 'needs-must', 'missing-too-phone.png'],
    ] as const)
      test(`the empty place of a wheel that is missing, ${how}`, async ({ page }) => {
        const problems = watch(page);
        await start(page, { paused: true });
        await page.evaluate((level) => {
          const g = window.game!;
          g.open(level);
          g.restart();
          g.step(400);
        }, id);
        await expect(page).toHaveScreenshot(picture, TOLERANCE);
        expect(problems).toEqual([]);
      });

    test('any wheels at all, solved the long way', async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await page.evaluate(() => {
        const g = window.game!;
        g.open('take-your-pick');
        g.restart();
        for (const p of g.answers().at(-1)!) g.place(p);
        g.step(400);
      });
      await expect(page.locator('#line')).toHaveText('Solved, but fewer would do it');
      await expect(page).toHaveScreenshot('long-way-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });

    test('the list of levels, some solved and one under par', async ({ page }) => {
      const problems = watch(page);
      const solved = { 'the-gap': 1, 'up-and-over': 3, 'odd-and-even': 2, 'anything-goes': 2, 'opposite-ways': 3 };
      await start(page, { paused: true, save: { at: 'piggyback', solved } });
      await page.getByRole('button', { name: 'Levels', exact: true }).tap();
      await expect(page.locator('#levels')).toBeVisible();
      await expect(page).toHaveScreenshot('levels-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });
  });

  // the day is the one every test has, the seventeenth, so that the same puzzle and the same sixteen before it are there
  test.describe('the puzzle for the day, on the narrowest phone', () => {
    test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    test('the list, with today’s at its head', async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await page.getByRole('button', { name: 'Levels', exact: true }).tap();
      await expect(page.locator('#today')).toBeVisible();
      await expect(page).toHaveScreenshot('days-list-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });

    test('a day’s puzzle open', async ({ page }) => {
      const problems = watch(page);
      await start(page, { paused: true });
      await page.evaluate(() => {
        const g = window.game!;
        g.open(g.days()[0].id);
        g.step(400);
      });
      await expect(page).toHaveScreenshot('day-phone.png', TOLERANCE);
      expect(problems).toEqual([]);
    });
  });

  for (const [name, width, use] of [
    ['the narrowest phone', 270, { viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], // prettier-ignore
    ['a desktop', 1280, { viewport: { width: 1280, height: 800 } }],
  ] as const)
    test.describe(`a day whose spring waits, on ${name}`, () => {
      test.use(use);

      for (const how of ['ready', 'wrong', 'right'] as const)
        test(how, async ({ page }) => {
          const problems = watch(page);
          const on = ways(SUNDAY).find((way) => way.right === (how !== 'wrong'))!.on;
          await start(page, { paused: true });
          const said = await page.evaluate(
            ([pieces, go]) => {
              const g = window.game!;
              g.day(6);
              g.open('day-7');
              const refused = pieces.map((p) => g.place(p));
              // the arrows are as bright however long it waits, and nothing has turned
              g.step(150);
              if (go) g.run();
              g.step(90);
              return refused.filter(Boolean);
            },
            [on as Piece[], how !== 'ready'] as const,
          );
          expect(said, 'the way was laid').toEqual([]);
          await expect(page.locator(how === 'right' ? '#next' : '#run')).toBeVisible();
          await expect(page).toHaveScreenshot(`spring-${how}-${width}.png`, width === 1280 ? DESKTOP_PAGE : TOLERANCE);
          expect(problems).toEqual([]);
        });
    });

  for (const [name, width, use] of [
    ['the narrowest phone', 270, { viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }], // prettier-ignore
    ['a desktop', 1280, { viewport: { width: 1280, height: 800 } }],
  ] as const)
    test.describe(`a stamp, on ${name}`, () => {
      test.use(use);
      const [{ levels: STAMPED }] = HALTED;

      // a clean star on each, and with whole wheels alone a smear, on the plate that is the machine's picture and on its mirror's
      for (const [how, at] of [
        ['right', 0],
        ['smeared', 0],
        ['mirrored', 1],
      ] as const)
        test(how, async ({ page }) => {
          const problems = watch(page);
          await start(page, { paused: true });
          const on = STAMPED[at][how === 'smeared' ? 'whole' : 'answer'];
          const wrong = await page.evaluate(
            ([id, on]) => {
              const g = window.game!;
              g.open(id);
              const refused = on.map((piece) => g.place(piece)).filter(Boolean);
              g.step(1500);
              return [...refused, ...g.invariants()];
            },
            [STAMPED[at].id, on as Piece[]] as const,
          );
          expect(wrong).toEqual([]);
          await expect(page.locator('#next')).toBeVisible({ visible: how !== 'smeared' });
          await expect(page).toHaveScreenshot(`stamp-${how}-${width}.png`, width === 1280 ? DESKTOP_PAGE : TOLERANCE);
          expect(problems).toEqual([]);
        });
    });

  test.describe('a machine that has to stop, on its board', () => {
    test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    // each with what it makes as it should be, and with whole wheels alone, where it is spoilt; and on its button, from the plate
    for (const { kind, levels } of HALTED.slice(1))
      for (const how of ['right', 'spoilt', 'button'] as const)
        test(`${kind}, ${how}`, async ({ page }) => {
          const problems = watch(page);
          await start(page, { paused: true });
          const one = levels.at(-1)!;
          const wrong = await page.evaluate(
            ([id, on, over]) => {
              const g = window.game!;
              g.open(id);
              const refused = on.map((piece) => g.place(piece)).filter(Boolean);
              g.step(1500);
              if (over && !g.gaze().away) document.querySelector<HTMLButtonElement>('#easel')!.click();
              g.step(60);
              return [...refused, ...g.invariants()];
            },
            [one.id, (how === 'right' ? one.answer : one.whole) as Piece[], how !== 'button'] as const,
          );
          expect(wrong).toEqual([]);
          await expect(page).toHaveScreenshot(`stop-${kind}-${how}.png`, TOLERANCE);
          expect(problems).toEqual([]);
        });
  });

  test.describe('a dog who runs out and home', () => {
    test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    // on his way out on one plate and home on another; the red wheel between the tiers, as he comes about; and a train that
    // only takes him out, where he sits down with the stick
    for (const [how, id, on, when] of [
      ['out', 'fetch', 4, (s: DogState) => !s.up && s.dog! > 0.5],
      ['home', 'good-dog', 7, (s: DogState) => s.up && s.dog! < 0.5],
      ['turns', 'good-dog', 7, (s: DogState) => s.changing],
      ['stuck', 'fetch', 2, (s: DogState) => s.up && !s.changing],
    ] as const)
      test(how, async ({ page }) => {
        const problems = watch(page);
        await start(page, { paused: true });
        const wrong = await page.evaluate(
          ([level, pieces]) => {
            const g = window.game!;
            g.open(level);
            const refused = g.answers()[0].slice(0, pieces).map((piece) => g.place(piece)); // prettier-ignore
            return [...refused.filter(Boolean), ...g.invariants()];
          },
          [id, on] as const,
        );
        expect(wrong).toEqual([]);
        // a frame at a time until it is so, and then as many as it takes to be at the middle of it
        for (let i = 0; !when(await page.evaluate(() => window.game!.state())); i++) {
          expect(i).toBeLessThan(400);
          await page.evaluate(() => window.game!.step(6));
        }
        await page.evaluate((n) => window.game!.step(n), how === 'turns' ? 16 : how === 'stuck' ? 90 : 1);
        await expect(page).toHaveScreenshot(`dog-${how}-phone.png`, TOLERANCE);
        expect(problems).toEqual([]);
      });
  });

  test.describe('a mole and a bear who run out and home', () => {
    test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    // as each comes about at the far end with what they went for, and stuck there by a train that turns the one way whatever
    // the red wheel does: earth on the one, and bees round the other
    for (const [who, level] of [
      ['mole', 'rooting-about'],
      ['bear', 'sticky-paws'],
    ] as const)
      for (const how of ['turns', 'stuck'] as const)
        test(`${who}, ${how}`, async ({ page }) => {
          const problems = watch(page);
          await start(page, { paused: true });
          const wrong = await page.evaluate(
            ([level, one]) => {
              const g = window.game!;
              g.open(level);
              const refused = (one ?? g.answers()[0]).map((piece) => g.place(piece)).filter(Boolean);
              return [...refused, ...g.invariants()];
            },
            [level, how === 'stuck' ? ONE_WAY[level] : null] as const,
          );
          expect(wrong).toEqual([]);
          const when = (s: DogState) => (how === 'turns' ? s.changing : s.up && !s.changing);
          for (let i = 0; !when(await page.evaluate(() => window.game!.state())); i++) {
            expect(i).toBeLessThan(400);
            await page.evaluate(() => window.game!.step(6));
          }
          await page.evaluate((n) => window.game!.step(n), how === 'turns' ? 20 : 150);
          await expect(page).toHaveScreenshot(`${who}-${how}-phone.png`, TOLERANCE);
          expect(problems).toEqual([]);
        });
  });

  test.describe('two who meet where there is room for one', () => {
    test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    // two that go at once, on the plate, and taking turns; and at the easel, each of the four pairs as they meet, and as one
    // goes by while the other waits, on one of its two levels and on the other
    for (const [name, id, turned, over] of [
      ['turns-at-once', 'after-you', false, false],
      ['turns-in-turn', 'after-you', true, false],
      ['goats-met', 'the-high-pass', false, true],
      ['goats-by', 'after-you', true, true],
      ['waiters-met', 'no-room-for-two', false, true],
      ['waiters-by', 'table-for-two', true, true],
      ['robins-met', 'two-in-the-bush', false, true],
      ['robins-by', 'early-bird', true, true],
      ['penguins-met', 'in-at-the-deep-end', false, true],
      ['penguins-by', 'thin-ice', true, true],
    ] as const)
      test(name, async ({ page }) => {
        const problems = watch(page);
        await start(page, { paused: true });
        const wrong = await page.evaluate(
          ([level, turned, over]) => {
            const g = window.game!;
            g.open(level);
            const wheels = g.answers()[0].filter((piece) => !('from' in piece)),
              chains = g.answers()[0].filter((piece) => 'from' in piece),
              refused = [...wheels, ...chains].map((piece) => g.place(piece)); // prettier-ignore
            if (g.state().solved !== turned) g.face(g.state().placed.find((p) => p.ticks)!.hole);
            if (over) document.getElementById('easel')!.click();
            g.step(150);
            return [...refused.filter(Boolean), ...g.invariants()];
          },
          [id, turned, over] as const,
        );
        expect(wrong).toEqual([]);
        // a frame at a time until somebody is on it, or in it
        for (let i = 0; over; i++) {
          expect(i).toBeLessThan(1200);
          const { rows, fell } = await page.evaluate(() => window.game!.rig().bridge!);
          if (turned ? rows.some((row) => row.on) : fell !== null) break;
          await page.evaluate(() => window.game!.step(1));
        }
        await page.evaluate((n) => window.game!.step(n), over ? 40 : 1);
        await expect(page).toHaveScreenshot(`${name}-phone.png`, TOLERANCE);
        expect(problems).toEqual([]);
      });
  });

  // the first show of each, on the narrowest phone there is: `the rig of` every level has the rest of them right, on a wider one
  test.describe('three who keep time', () => {
    test.use({ viewport: { width: 270, height: 600 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

    // all of them, and with either wheel right by itself, from the board; and with the yellow one wrong on the button, from the plate
    for (const { kind, levels } of PAIRED)
      for (const how of ['right', 'blue', 'yellow', 'button'] as const)
        test(`${kind}, ${how}`, async ({ page }) => {
          const problems = watch(page);
          await start(page, { paused: true });
          const [one] = levels;
          const wrong = await page.evaluate(
            ([id, on, over]) => {
              const g = window.game!;
              g.open(id);
              const refused = on.map((piece) => g.place(piece)).filter(Boolean);
              g.step(1000);
              if (over && !g.gaze().away) document.querySelector<HTMLButtonElement>('#easel')!.click();
              g.step(60);
              return [...refused, ...g.invariants()];
            },
            [
              one.id,
              how === 'right' ? one.answer : how === 'yellow' ? one.yellow : one.blue,
              how !== 'button',
            ] as const,
          );
          expect(wrong).toEqual([]);
          await expect(page).toHaveScreenshot(`pair-${kind}-${how}.png`, TOLERANCE);
          expect(problems).toEqual([]);
        });
  });

  test('a desktop, with an easel beside the plate', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await page.evaluate(() => {
      const g = window.game!;
      g.open('curiosity');
      g.restart();
      for (const p of g.answers()[0]) g.place(p);
      g.step(640);
    });
    await expect(page.locator('#next')).toBeVisible();
    await expect(page).toHaveScreenshot('easel-desktop.png', DESKTOP_PAGE);
    expect(problems).toEqual([]);
  });

  test('a desktop, solved, with Next', async ({ page }) => {
    const problems = watch(page);
    await start(page, { paused: true });
    await page.evaluate(() => {
      const g = window.game!;
      g.open('which-on-which');
      g.restart();
      for (const p of g.answers()[0]) g.place(p);
      g.step(90);
    });
    await expect(page.locator('#next')).toBeVisible();
    await expect(page).toHaveScreenshot('page-desktop.png', DESKTOP_PAGE);
    expect(problems).toEqual([]);
  });
});
