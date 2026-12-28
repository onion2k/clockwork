// Puts the machine into the five levels that `stamp-search.ts` found (`plans/stamp.md`): as large as there is room for on the plate, with some of
// both its chains to be seen in their slots whatever is put on. `npx tsx plans/rough/stamp-place.ts <picks.json>` writes `src/trial/stamp.json`.
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { answers } from '../../src/solve';
import { readLevel, type Level, type Point } from '../../src/level';
import { amiss } from '../../src/seat';
import { seen } from '../../src/stand';
import { WAYS } from '../../src/halts';
import { fits, type Piece } from '../../src/train';
import { entryOf } from '../../scripts/trial';

/** Which of what was found, in the order they are played, and what is new in each. */
const CHOSEN: readonly (readonly [number, string])[] = [[2, 'the smear'], [1, 'cogs alone'], [0, 'how often'], [4, 'a chain after'], [3, 'a belt after']];
const RATIOS: Readonly<Record<number, readonly (readonly [number, number])[]>> = { 1: [[8, 8], [12, 12], [6, 6], [16, 16]], 2: [[12, 6], [16, 8]], 0.5: [[6, 12], [8, 16]] };

export function placed(level: Level, answer: readonly Piece[], coarse = false, least = 0.8): Level | null {
  const { want, beat } = level.dials[0], turns = (beat!.n * want.d) / (2 * Math.abs(want.n)), [mx, my] = level.middle;
  if (!RATIOS[turns]) return null;
  const middles: Point[] = [];
  for (let dx = -3; dx <= 3; dx += coarse ? 1 : 0.5) for (let dy = -4; dy <= 4; dy += coarse ? 1 : 0.5) middles.push([mx + dx, my + dy]);
  middles.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
  const there = middles.flatMap((middle) => {
    try {
      const at = readLevel({ ...level, rig: null, steps: 1, middle });
      let on: Piece[] = [];
      if (answer.some((p) => { if (fits(at, on, p)) return true; on = [...on, p]; return false; })) return [];
      return [{ at, room: seen(at) }];
    } catch { return []; }
  });
  for (let scale = 1.2; scale >= least; scale -= 0.05)
    for (const { at, room } of there)
      for (let y = at.middle[1] - 4.4; y <= at.middle[1] + 4.4; y += coarse ? 0.4 : 0.2)
        for (let x = at.middle[0] - 3; x <= at.middle[0] + 3; x += coarse ? 0.4 : 0.2) {
          const w = (WAYS.stamp.box.w / 20) * scale, h = ((WAYS.stamp.box.top - WAYS.stamp.box.foot) / 20) * scale, X = (x - at.middle[0]) * 10, Y = (y - at.middle[1]) * 10 + 25 + ((WAYS.stamp.box.top + WAYS.stamp.box.foot) / 2) * scale;
          if ([-1, -0.5, 0, 0.5, 1].some((u) => [-1, 0, 1].some((v) => room.round(X + u * w * 10, Y + v * h * 10) < -1))) continue;
          for (const spring of RATIOS[1]) for (const last of RATIOS[turns]) {
            const level = readLevel({ ...at, name: 'Stamp', rig: { kind: 'stamp', scale: +scale.toFixed(2), at: [+x.toFixed(2), +y.toFixed(2)], flip: want.n < 0, spring, last, beats: [beat!.n, 2] } });
            if (!amiss(level, room).length) return level;
          }
        }
  return null;
}

async function choose() {
  const picks = JSON.parse(readFileSync(process.argv[2], 'utf8')) as { level: Level; answer: Piece[] }[], levels: unknown[] = [];
  for (const [i, what] of CHOSEN) {
    const { level: was, answer } = picks[i], level = placed({ ...was, rig: null }, answer);
    if (!level) { console.log(what, 'has no room'); continue; }
    const all = answers(level);
    console.log(what, JSON.stringify(level.rig), 'moved', level.middle, 'from', was.middle, all.length, 'answer');
    // the pretend player knows nothing of a wheel that ticks, and so has nothing to say of these
    levels.push(entryOf({ level, answers: all, off: 0 } as never));
  }
  writeFileSync('src/trial/stamp.json', await format(JSON.stringify({ steps: [{ name: 'The stamp', levels }] }), { parser: 'json', printWidth: 120 }));
}
if (process.argv[1].includes('stamp-place')) await choose();
