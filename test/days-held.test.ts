/**
 * The puzzles for the days, held to all that the game's own levels are held to by the tests that go through them one by
 * one: the checks are the same ones (`held.ts`), and here they are asked of the store.
 */
import { describe, expect, it } from 'vitest';
import { idle } from '../scripts/levels';
import { daysAt, readDays, type DaysFile } from '../src/days';
import file from '../src/days/days.json';
import { dress } from '../src/dress';
import { isDrawn, isHalt, isStage, onEasel, type Level } from '../src/level';
import { LEVELS } from '../src/levels';
import { seat } from '../src/seat';
import { words, type Telling } from '../src/words';
import {
  rigsClearOfChains,
  rigsClearOfHoles,
  rigsOnThePlate,
  rigsSeen,
  stagesRun,
  standsOnItsBoard,
  toysClearOfChains,
  toysClearOfWheels,
  toysFewEnough,
  toysInTheirWells,
  toysLampsSeen,
  toysLined,
  toysOnThePlate,
  toysShafts,
  traysFingered,
  traysFit,
  wheelGap,
} from './held';
import { LONG, newGame } from './helpers';

const STORE = readDays(file as unknown as DaysFile);
const DAYS: readonly Level[] = STORE.map(({ level }) => level),
  ANSWERS = Object.fromEntries(STORE.map(({ level, answers }) => [level.id, answers]));
const TOYED = DAYS.filter((l) => l.toy),
  IN_PLATE = DAYS.filter((l) => l.rig && !onEasel(l)),
  STAGED = DAYS.filter((l) => l.rig && isStage(l.rig)),
  BOARDED = DAYS.filter((l) => l.rig && isHalt(l.rig) && onEasel(l));

describe('the days’ toys', LONG, () => {
  it('are lined, and their lamps seen', () => {
    expect(TOYED.length).toBeGreaterThan(0);
    toysLined(TOYED);
    toysLampsSeen(TOYED);
  });

  it('are each all in its own well', () => {
    toysInTheirWells(TOYED);
  });

  it('are few enough to draw', () => {
    toysFewEnough(TOYED);
  });

  it('have the room for it, clear of every wheel and chain there could be', () => {
    toysClearOfWheels(TOYED);
    toysClearOfChains(TOYED, ANSWERS);
    toysOnThePlate(TOYED);
    toysShafts(TOYED);
  });
});

describe('the days’ rigs', LONG, () => {
  it('stand where they are seen, with nothing over them and nothing taken for a hole', () => {
    expect(IN_PLATE.length).toBeGreaterThan(0);
    rigsSeen(IN_PLATE, seat);
    rigsClearOfHoles(IN_PLATE, seat);
    rigsClearOfChains(IN_PLATE, seat);
    rigsOnThePlate(IN_PLATE, seat);
  });

  it('have their stages go with nothing wrong, and be heard, at the pace they are turned', () => {
    expect(STAGED.length).toBeGreaterThan(0);
    stagesRun(STAGED);
  });

  it('have what stands on a board drawn inside it, and by no more than there may be', () => {
    expect(BOARDED.length).toBeGreaterThan(0);
    for (const level of BOARDED) {
      const [{ want, beat }] = level.dials,
        w = want.n / want.d;
      standsOnItsBoard(level, [
        [0, 0, false],
        [w / 2, 0, false],
        [-w * 2, 0, false],
        [w * 2, 0, false],
        [w / 2, 2, false],
        [w, 1, false],
        [w, beat!.n, true],
      ]);
    }
  });

  it('have their drawings and their stones as the gate has the levels’', () => {
    expect(DAYS.some((l) => l.rig && isDrawn(l.rig))).toBe(true);
    expect(idle(DAYS)).toEqual([]);
  });
});

describe('the days’ trays and plates', LONG, () => {
  it('have each tray’s things where a finger can have them', () => {
    traysFit(DAYS);
    traysFingered(DAYS);
  });

  it('are dressed as richly as can be with nothing where a wheel could be put', () => {
    const close = DAYS.flatMap((level) =>
      dress(level, 1).flatMap((f) =>
        wheelGap(level, ([x, y]) => Math.hypot(f.x - x, f.y - y)) - f.r < 1 ? [`${level.id}: the ${f.kind}`] : [],
      ),
    );
    expect(close).toEqual([]);
  });

  it('have words for how the blue wheel or the dial should go while it stands', () => {
    const said = (level: Level) =>
      words(
        { level, said: null, shown: null, solved: false, spent: 0, locked: false, told: null, tiered: true, offered: null, went: null, wants: { never: false }, reading: () => 'still' } satisfies Telling, // prettier-ignore
        null,
      );
    expect(DAYS.filter((l) => !l.waits && l.dials.length < 2 && /still/i.test(said(l))).map((l) => l.name)).toEqual([]);
  });

  it('are solved by hints alone, and where they wait by letting the spring go', () => {
    expect(DAYS.some((l) => l.waits)).toBe(true);
    for (const level of DAYS) {
      const { game } = newGame(null, { levels: DAYS, answers: ANSWERS });
      game.open(level.id);
      for (let i = 0; i < 40 && !game.solved; i++) {
        const step = game.hint();
        if (!step) break;
        expect(step.do, level.id).toBe('add');
        expect(game.place(step.part), level.id).toBeNull();
      }
      if (level.waits) {
        expect(game.solved, `${level.id}: nothing is solved while it is held`).toBe(false);
        expect(game.run(), level.id).toBe(true);
      }
      expect(game.solved, level.id).toBe(true);
    }
  });

  it('are whole weeks, shown four at a time, under ids of their own', () => {
    expect(STORE.length % 7).toBe(0);
    const { levels } = daysAt(STORE, STORE.length + 3);
    expect(levels).toHaveLength(28);
    for (const { id } of levels) expect(LEVELS.map((l) => l.id)).not.toContain(id);
  });
});
