/**
 * The levels with two rows that take turns (`plans/chapters.md`), goats, waiters, robins and penguins, played by the game itself:
 * what their rig is and where it stands, and that no two ever meet once the two wheels take turns, and always do while they do not.
 */
import { describe, expect, it } from 'vitest';
import type { Bridge, Going } from '../src/bridge';
import { CONTENT, type Game } from '../src/game';
import { checkInvariants, checkRig } from '../src/invariants';
import { barsOf, halves, isTurner, onEasel, readLevel, TURNERS, type BridgePlan, type Level } from '../src/level';
import { Rig } from '../src/rig';
import { amiss, seat } from '../src/seat';
import { isChain, wheelsOf, type Piece } from '../src/train';

import { EASEL } from '../src/view';
import { keepsToItsBoard } from './held';
import { DT, newGame } from './helpers';

const GOATS = CONTENT.levels.filter(({ rig }) => rig && isTurner(rig));
const [FIRST] = GOATS;
const planOf = (level: Level) => level.rig as BridgePlan;
const raw = (rig: object, more: object = {}) => ({
  ...FIRST,
  ...more,
  rig: { kind: 'bridge', scale: 1.55, last: planOf(FIRST).last, ...rig },
});

/** A level open with all of its answer on but so many from the end, and a rig that watches it. */
function open(level: Level, but = 0) {
  const { game } = newGame(null, CONTENT),
    rig = new Rig();
  game.open(level.id);
  rig.opened(level);
  const answer = CONTENT.answers[level.id]![0],
    pieces: Piece[] = [...answer.filter((p) => !isChain(p)), ...answer.filter(isChain)];
  for (const piece of pieces.slice(0, pieces.length - but)) expect(game.place(piece), JSON.stringify(piece)).toBe(null);
  return { game, rig };
}
/** Played for so many seconds, with every rule there is of it asked each frame. */
function played({ game, rig }: { game: Game; rig: Rig }, seconds: number, each: (bridge: Bridge) => void = () => {}) {
  for (let i = 0; i < seconds / DT; i++) {
    game.step(DT);
    rig.watch(DT, game.motion, game.solvedFor);
    each(rig.bridge!);
    if (i % 20 === 0) expect([...checkInvariants(game), ...checkRig(rig, game)]).toEqual([]);
  }
}
const steppers = (game: Game) => wheelsOf(game.placed).filter((p) => p.ticks);

describe('a level with goats at a bridge', () => {
  it('has a chain to each row, the first going to the right where its wheel goes as the spring does, on an easel', () => {
    expect(GOATS).toHaveLength(8);
    for (const level of GOATS) {
      const plan = planOf(level);
      expect(onEasel(level)).toBe(true);
      expect(amiss(level)).toEqual([]);
      const { boxes, ports, under } = seat(level)!;
      expect(boxes).toHaveLength(1);
      expect(Math.abs(boxes[0].x - EASEL.x)).toBeLessThan(0.01);
      expect(ports).toEqual([]);
      expect(under.map(({ half }) => half)).toEqual([1, 2]);
      expect(halves(plan).map((steps) => steps.length)).toEqual([0, 1, 1]);
      expect(plan.ways[0]).toBe(-plan.ways[1]);
      // what goes round the way the spring does takes what is over it to the right, and what is under it to the left
      level.dials.forEach(({ want }, i) => {
        expect(want.n > 0 ? 1 : -1, `${level.id} ${i}`).toBe(plan.over[i] ? -plan.ways[i] : plan.ways[i]);
      });
    }
  });

  it('takes turns whichever of the two wheels that tick went on first, or was on the plate first as it was opened', () => {
    for (const level of GOATS) {
      const answer = CONTENT.answers[level.id]![0],
        ticking = answer.filter((p) => !isChain(p) && p.ticks),
        rest = answer.filter((p) => isChain(p) || !p.ticks);
      expect(ticking).toHaveLength(2);
      for (const two of [ticking, [...ticking].reverse()]) {
        const { game } = newGame(null, CONTENT),
          rig = new Rig();
        game.open(level.id);
        rig.opened(level);
        for (const piece of [...rest.filter((p) => !isChain(p)), ...rest.filter(isChain), ...two])
          expect(game.place(piece), JSON.stringify(piece)).toBe(null);
        if (!game.solved) game.face(steppers(game)[0].hole);
        expect(game.solved, level.id).toBe(true);
        const wrong = `${level.id}, ${two[0] === ticking[0] ? 'as answered' : 'the other first'}`,
          isOut = ({ inStep, rows }: Bridge) => !inStep || (rows[0].isOn && rows[1].isOn);
        let out = 0;
        played({ game, rig }, 6);
        played({ game, rig }, 12, (bridge) => {
          if (isOut(bridge)) out++;
        });
        expect(out, wrong).toBe(0);
        // and the same plate opened as it stands, which is right from the first
        const found = new Rig();
        found.opened(level);
        for (let i = 0; i < 12 / DT; i++) {
          game.step(DT);
          found.watch(DT, game.motion, Infinity);
          if (isOut(found.bridge!)) out++;
        }
        expect([out, found.bridge!.amiss()], `${wrong}, opened so`).toEqual([0, []]);
      }
    }
  });

  it('is refused by name where the two do not wait, or a jump does not take one goat over', () => {
    const bad = (from: object, why: RegExp) => {
      expect(() => readLevel(from), String(why)).toThrow(why);
    };
    const [a, b] = FIRST.dials;
    bad(
      raw({}, { dials: [a], steps: 1 }),
      /^level after-you: its rig is a bridge, which is for two wheels to bring right/,
    );
    bad(raw({}, { dials: [a, { ...b, beat: undefined }], steps: 1 }), /one of its wheels is never to wait/);
    bad(raw({ last: [[18, 6]] }), /a bridge without a chain to each of its rows/);
    bad(raw({ last: [[18, 6], [18, 5]] }), /a bridge with a wheel of fewer than 6 teeth/); // prettier-ignore
    bad(raw({ last: [[18, 6], [18]] }), /a bridge with a wheel of fewer than 6 teeth/); // prettier-ignore
    bad(raw({ last: [[18, 6], [12, 6]] }), /that a jump takes 1\/2 of a turn to, and one over is 3\/4/); // prettier-ignore
    bad(raw({ kind: 'door', last: [[18, 6]] }), /a door without a chain to each of its rows/);
  });

  it.each(
    TURNERS.flatMap(
      (kind) =>
      ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([a, b]) => [kind, a, b] as const), // prettier-ignore
    ),
  )('stands on its board, a %s, whichever way its wheels go, %s and %s, right and wrong', (kind, ...signs) => {
    const dials = FIRST.dials.map((d, i) => ({ ...d, want: { n: signs[i], d: 4 } })),
      level = readLevel(raw({ kind }, { dials }));
    expect(planOf(level).kind).toBe(kind);
    const [first, second] = barsOf(planOf(level));
    expect(Math.abs(first.bar - second.bar)).toBeGreaterThan(2);
    /** Both right, both at once, neither waiting, one that stands, and both going back. */
    const how = [
      [1, 0.25, 1],
      [0, 0.25, 1],
      [0, 0.5, 0],
      [0, 0, 1],
      [1, -0.5, 2],
    ] as const;
    let was = 0;
    const jumped = (beats: number) => Math.floor(beats) + Math.min(1, Math.max(0, (beats - Math.floor(beats) - 0.25) * 2)); // prettier-ignore
    keepsToItsBoard(
      level,
      how.map(([half, speed, jumps]) => (rig, spring) => {
        const turns = -spring / (Math.PI * 2),
          right = half === 1 && speed > 0,
          going = (i: number): Going => {
            const at = (t: number) => jumps * t + (i ? half / 2 : 0),
              by = jumps ? (jumped(at(turns)) - jumped(at(was))) / jumps : turns - was;
            return { turned: signs[i] * speed * by * Math.PI * 2, speed: signs[i] * speed, jumps, beat: at(turns) - Math.floor(at(turns)) }; // prettier-ignore
          };
        rig.bridge!.step([going(0), going(1)], { gone: (turns - was) * Math.PI * 2, dt: 8 / 60, right, lit: right, atOnce: false }); // prettier-ignore
        was = turns;
        if (right) expect(rig.bridge!.fell.since).toBe(Infinity);
        return [signs[0] * speed, signs[1] * speed];
      }),
    );
  });
});

describe.each(GOATS.map((level) => [level.id, level] as const))('%s', (_, level) => {
  it('has them over one at a time for two minutes, once its wheels take turns, and heard once', () => {
    const on = open(level);
    if (!on.game.solved) on.game.face(steppers(on.game)[1].hole);
    expect(on.game.solved).toBe(true);
    let rang = 0;
    const went = [0, 0];
    played(on, 120, (bridge) => {
      if (on.rig.rang) rang++;
      if (!bridge.inStep) return;
      expect(bridge.rows.filter((row) => row.isOn).length).toBeLessThan(2);
      bridge.rows.forEach((row, i) => (went[i] = Math.max(went[i], row.gone)));
    });
    expect(on.rig.bridge).toMatchObject({ inStep: true, well: true });
    expect(on.rig.bridge!.fell.since).toBe(Infinity);
    expect(on.rig.bridge!.way).toBe(planOf(level).ways[0]);
    expect(rang).toBe(1);
    // seventeen turns of the spring, and one over to each jump
    const jumps = level.dials[0].beat!.n;
    for (const gone of went) expect(gone).toBeGreaterThan(16 * jumps);
  });

  it('has two in the water again and again where both go at once, and nobody from when one is turned', () => {
    const on = open(level);
    if (on.game.solved) on.game.face(steppers(on.game)[0].hole);
    expect([on.game.solved, on.game.atOnce]).toEqual([false, true]);
    let falls = 0,
      was = Infinity;
    const count = ({ fell }: Bridge) => {
      if (fell.since < was) falls++;
      was = fell.since;
    };
    played(on, 40, count);
    expect(falls).toBeGreaterThan(3);
    on.game.face(steppers(on.game)[0].hole);
    expect(on.game.solved).toBe(true);
    falls = 0;
    played(on, 20, count);
    expect(falls).toBe(0);
    expect(on.rig.bridge!.inStep).toBe(true);
  });

  it('is wrong by the rules of the game if there are ever two on it once they take turns', () => {
    const on = open(level);
    expect(checkRig(on.rig, on.game)).toEqual([]);
    on.rig.bridge!.spoilt = true;
    expect(checkRig(on.rig, on.game)).toEqual([
      'the two take turns, and there were two at once where there is room for one',
    ]);
  });

  it('has nobody on the bridge before anything is put on', () => {
    const on = open(level, CONTENT.answers[level.id]![0].length);
    played(on, 10, (bridge) => {
      expect(bridge.rows.some((row) => row.isOn)).toBe(false);
      expect(bridge.made).toBe(false);
    });
  });

  it('is in step at once where it is found right, and is not heard for it', () => {
    const { game } = open(level);
    if (!game.solved) game.face(steppers(game)[1].hole);
    const rig = new Rig();
    rig.opened(level);
    for (let i = 0; i < 600; i++) {
      game.step(DT);
      rig.watch(DT, game.motion, Infinity);
      expect(rig.rang).toBe(false);
      expect(rig.bridge!.inStep).toBe(true);
    }
  });
});
