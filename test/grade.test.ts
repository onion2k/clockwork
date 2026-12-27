/** The kind a level is given, on answers made up for it, and over the sixty that were played, whose kinds were counted. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { freeHoles, gradeOf, ROOMY } from '../scripts/grade';
import type { Trial } from '../scripts/trial';
import type { Level } from '../src/level';
import type { Piece } from '../src/train';

const plate = (more: Partial<Level> = {}) =>
  ({
    holes: [0, 1, 2, 3, 4, 5, 6, 7].map((x) => [x, 0]),
    dials: [{ hole: 1, want: { n: 1, d: 1 }, tier: 0, size: 1 }],
    rusted: [],
    ...more,
  }) as unknown as Level;

const WHEEL: Piece = { hole: 2, tier: 0, size: 1 };
const FROM_SPRING: Piece = { tier: 0, from: 0, to: 3 };
const FURTHER: Piece = { tier: 1, from: 2, to: 3 };
const RUSTED = [{ hole: 4, tier: 0, size: 1 }] as const;

describe('the kind of a level', () => {
  it('is gentle where something is rusted on, whatever else it has', () => {
    const rusted = plate({ rusted: RUSTED });
    for (const answer of [[WHEEL], [WHEEL, FROM_SPRING], [WHEEL, FURTHER]])
      expect(gradeOf(rusted, answer)).toBe('gentle');
  });

  it('is hard where the chain is round the spring’s own wheel, at either end of it', () => {
    expect(gradeOf(plate(), [WHEEL, FROM_SPRING])).toBe('hard');
    expect(gradeOf(plate(), [{ tier: 0, from: 3, to: 0 }])).toBe('hard');
  });

  it('is middling where the chain is further along, and of wheels where there is none', () => {
    expect(gradeOf(plate(), [WHEEL, FURTHER])).toBe('middling');
    expect(gradeOf(plate(), [WHEEL, { hole: 0, tier: 1, size: 2 }])).toBe('wheels');
  });

  it('gives the sixty the counts they were found to have', () => {
    const { steps } = JSON.parse(readFileSync('scripts/trial-first.json', 'utf8')) as Trial;
    const counts: Record<string, number> = {};
    for (const entry of steps.flatMap((s) => s.levels)) {
      const grade = gradeOf(entry as unknown as Level, entry.answers[0]);
      counts[grade] = (counts[grade] ?? 0) + 1;
    }
    expect(counts).toEqual({ wheels: 20, gentle: 12, middling: 18, hard: 10 });
  });
});

describe('the holes a player has to put things on', () => {
  it('are those with none of the level’s own wheels on, each counted once', () => {
    expect(freeHoles(plate())).toBe(6);
    expect(freeHoles(plate({ rusted: RUSTED }))).toBe(5);
    expect(ROOMY).toBe(5);
  });
});
