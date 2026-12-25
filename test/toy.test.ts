/** What a level's toy does: just what its dials do, with its lamps out and nothing heard until they are all right. */
import { describe, expect, it } from 'vitest';
import { ARRIVE } from '../src/arrival';
import { checkToy } from '../src/invariants';
import { TOYS, type Level, type ToyKind } from '../src/level';
import { BEATS, hammer, lampLight, part, RUN, shaftLight, shut, slide, Toy, TUNE, WAKE } from '../src/toy';
import { DT, newGame, small } from './helpers';

const TURN = Math.PI * 2;
const LIT = ARRIVE + RUN + WAKE;
/** A plate with this toy, whose dials are wanted at these speeds. */
const plate = (toy: ToyKind | null, ...wants: number[]): Level => ({
  ...small(1, 2),
  toy,
  dials: wants.map((n, i) => ({ hole: i + 1, want: { n, d: 1 }, tier: 0, size: 1 })),
});
const opened = (toy: ToyKind | null, ...wants: number[]) => {
  const made = new Toy();
  made.opened(plate(toy, ...wants));
  return made;
};

describe('the light that comes to a toy', () => {
  it('starts down the shafts as it comes to the last dial, and is in the lamps only once it is there', () => {
    expect([shaftLight(-1), lampLight(-1)]).toEqual([0, 0]);
    expect(shaftLight(ARRIVE)).toBe(0);
    expect(shaftLight(ARRIVE + RUN / 2)).toBeCloseTo(0.5, 9);
    expect(lampLight(ARRIVE + RUN)).toBeCloseTo(0, 9);
    expect(shaftLight(ARRIVE + RUN + 0.01)).toBe(1);
    expect(lampLight(ARRIVE + RUN + WAKE / 2)).toBeCloseTo(0.5, 9);
    expect(lampLight(LIT + 0.01)).toBe(1);
    // with less motion asked for it is there at once
    expect([shaftLight(Infinity), lampLight(Infinity)]).toEqual([1, 1]);
  });
});

describe('what a toy does', () => {
  it('has a beat for every kind there is, a whole number of them to a turn, so that a turn ends as it began', () => {
    expect(Object.keys(BEATS).sort()).toEqual([...TOYS].sort());
    for (const beats of Object.values(BEATS)) {
      expect(Number.isInteger(beats)).toBe(true);
      expect(beats).toBeGreaterThan(0);
    }
  });

  it('goes as far as its dials have gone, each by its own, and the right way is up', () => {
    // the spring goes down, so a dial wanted at its speed goes down
    const toy = opened('bell', 1, -2);
    expect(toy.facing).toEqual([-1, 1]);
    toy.step([{ hand: -TURN }, { hand: TURN / 3 }], -1);
    expect(toy.turned).toEqual([-TURN, TURN / 3]);
    expect(toy.beat(0)).toBeCloseTo(3, 9);
    expect(toy.beat(1)).toBeCloseTo(1.5, 9);
    toy.step([{ hand: TURN }, { hand: 0 }], -1);
    expect(toy.beat(0)).toBeCloseTo(-3, 9);
    expect(toy.beat(1)).toBeCloseTo(0.5, 9);
  });

  it('is heard once at each beat, and only with its lamps lit and going the right way', () => {
    const heard = (solvedFor: number, way: number) => {
      const toy = opened('bell', -1);
      let n = 0;
      for (let i = 0; i <= 300; i++) {
        toy.step([{ hand: (way * TURN * i) / 300 }], solvedFor);
        if (toy.rang[0]) n++;
      }
      return n;
    };
    expect(heard(LIT + 1, 1)).toBe(3);
    expect(heard(LIT - 0.1, 1)).toBe(0);
    expect(heard(-1, 1)).toBe(0);
    expect(heard(LIT + 1, -1)).toBe(0);
  });

  it('is not heard as a plate is opened with its dials far round, nor for the beats of the plate before', () => {
    const toy = opened('train', -1);
    toy.step([{ hand: 40 }], LIT + 1);
    expect(toy.rang).toEqual([false]);
    toy.step([{ hand: 40 + TURN / BEATS.train }], LIT + 1);
    expect(toy.rang).toEqual([true]);
    toy.opened(plate('bell', -1, 1));
    expect([toy.kind, toy.lamps, toy.shafts]).toEqual(['bell', 0, 0]);
    expect([toy.turned, toy.facing, toy.rang]).toEqual([
      [0, 0],
      [1, -1],
      [false, false],
    ]);
    toy.step([{ hand: TURN * 14 }, { hand: 0 }], LIT + 1);
    expect(toy.rang).toEqual([false, false]);
  });

  it('stands still with less motion asked for, unheard, with its lamps still to be lit', () => {
    const toy = opened('fan', -1);
    toy.calm = true;
    for (let i = 0; i < 100; i++) {
      toy.step([{ hand: i }], Infinity);
      expect(toy.rang).toEqual([false]);
    }
    expect(toy.turned).toEqual([0]);
    expect([toy.shafts, toy.lamps]).toEqual([1, 1]);
  });

  it('is nothing on a plate that has none', () => {
    const toy = opened(null, -1);
    toy.step([{ hand: 9 }], LIT + 1);
    expect(toy.beat(0)).toBe(0);
    expect(toy.note(0)).toBe(0);
    expect(toy.rang).toEqual([false]);
  });

  it('has its light as the plate stands, without going on', () => {
    const toy = opened('bell', -1);
    toy.step([{ hand: 1 }], LIT + 1);
    toy.light(-1);
    expect([toy.shafts, toy.lamps]).toEqual([0, 0]);
    expect(toy.turned).toEqual([1]);
  });
});

describe('what a toy is heard as', () => {
  /** What is heard of a dial at each of its beats, from the first, so many of them. */
  const notes = (kind: ToyKind, dial: number, beats: number) => {
    const toy = opened(kind, -1, -1),
      out: number[] = [];
    toy.step([{ hand: 0 }, { hand: 0 }], LIT + 1);
    for (let i = 1; i <= beats * 50; i++) {
      const hand = (TURN * i) / BEATS[kind] / 50 + 1e-6;
      toy.step([{ hand }, { hand }], LIT + 1);
      if (toy.rang[dial]) out.push(toy.note(dial));
    }
    return out;
  };

  it('is the same from one turn of its dial to the next, and never far from its own sound', () => {
    for (const kind of TOYS) {
      const beats = BEATS[kind],
        two = notes(kind, 0, beats * 2);
      expect(two, kind).toHaveLength(beats * 2);
      expect(two.slice(beats), kind).toEqual(two.slice(0, beats));
      expect(two[0], kind).toBe(0);
      expect(Math.max(...two.map(Math.abs)), kind).toBeLessThanOrEqual(12);
    }
  });

  it('is a tune where it is a music box, each pin of its drum heard as the tooth it plucks', () => {
    const heard = notes('music box', 0, 12),
      scale = [...new Set(heard)].sort((a, b) => a - b);
    // the higher the tooth, the higher the note, and the same tooth is the same note
    expect(heard).toEqual(TUNE.map((tooth) => scale[tooth]));
    expect(scale).toEqual([0, 2, 4, 5, 7, 9, 11, 12]);
  });

  it('is lower for the second of two than for the first, by as much at every beat', () => {
    for (const kind of TOYS) {
      const [first, second] = [0, 1].map((dial) => notes(kind, dial, BEATS[kind]));
      expect(second, kind).toEqual(first.map((n) => n - 4));
    }
  });

  it('is a note of its own even where its dial has gone back past where it began', () => {
    const toy = opened('carousel', -1);
    toy.step([{ hand: -TURN * 1.5 }], LIT + 1);
    expect(Number.isInteger(toy.note(0))).toBe(true);
  });
});

describe('how the parts of one go', () => {
  it('is through a part of a whole whichever way it goes', () => {
    expect(part(2.25)).toBeCloseTo(0.25, 9);
    expect(part(-0.25)).toBeCloseTo(0.75, 9);
  });

  it('lifts a hammer slowly, lets it go, and has it on the bell as the beat ends', () => {
    expect(hammer(0)).toBe(0);
    expect(hammer(0.45)).toBeCloseTo(0.5, 9);
    expect(hammer(0.9)).toBeCloseTo(1, 9);
    expect(hammer(0.95)).toBeCloseTo(0.75, 9);
    expect(hammer(0.9999)).toBeLessThan(0.01);
    expect(hammer(7.45)).toBeCloseTo(0.5, 9);
  });

  it('has a rod of one length from a crank to what slides under it', () => {
    for (let a = 0; a < 7; a += 0.3) {
      const down = slide(a, 1.6, 4.2);
      expect(Math.hypot(1.6 * Math.cos(a), 1.6 * Math.sin(a) + down)).toBeCloseTo(4.2, 9);
    }
    expect(slide(Math.PI / 2, 1.6, 4.2)).toBeCloseTo(2.6, 9);
    expect(slide(-Math.PI / 2, 1.6, 4.2)).toBeCloseTo(5.8, 9);
  });

  it('has an eye that is heavy until its lamps are lit, and then open but for a blink at each beat', () => {
    expect(shut(0.5, 0)).toBeCloseTo(0.62, 9);
    expect(shut(0.5, 1)).toBe(0);
    expect(shut(3.045, 1)).toBeCloseTo(1, 9);
    expect(shut(3.045, 0)).toBeCloseTo(1, 9);
    expect(shut(0.09, 1)).toBe(0);
  });
});

describe('what must always be so of a toy', () => {
  /** A plate that a 1 in its middle hole solves, played with its toy beside it. */
  const played = (solve: boolean, seconds: number) => {
    const { game } = newGame(null, { levels: [{ ...small(-1, 1), toy: 'train' }], answers: {} });
    const toy = new Toy();
    toy.opened(game.level);
    if (solve) game.place({ hole: 1, tier: 0, size: 1 });
    for (let i = 0; i < seconds / DT; i++) {
      game.step(DT);
      toy.step(game.motion.dials, game.solvedFor);
    }
    return { game, toy };
  };

  it('holds as it is played', () => {
    const { game, toy } = played(false, 3);
    expect(checkToy(toy, game)).toEqual([]);
    const done = played(true, 3);
    expect(done.game.solved).toBe(true);
    expect(done.toy.lamps).toBe(1);
    expect(done.toy.turned[0]).not.toBe(0);
    expect(checkToy(done.toy, done.game)).toEqual([]);
  });

  it('is broken by lamps lit on a plate that is not solved, or that say what is no share of anything', () => {
    const { game, toy } = played(false, 1);
    toy.lamps = 0.5;
    toy.shafts = 1;
    expect(checkToy(toy, game)).toEqual(["the toy's lamps are lit, and the plate is not solved"]);
    toy.lamps = 0;
    toy.shafts = 2;
    expect(checkToy(toy, game)).toEqual(["the light on the toy's shafts stands at 2"]);
    toy.shafts = 0;
    toy.lamps = NaN;
    expect(checkToy(toy, game)).toEqual(["the light on the toy's lamps stands at NaN"]);
  });

  it('is broken by a toy that is not where its dial is, or is not the level’s', () => {
    const { game, toy } = played(false, 1);
    toy.turned[0] = 1;
    expect(checkToy(toy, game)).toEqual(['the toy is at 1 by dial 0, whose hand is at 0']);
    toy.calm = true;
    expect(checkToy(toy, game)).toEqual(['the toy is at 1, and was asked to stand']);
    toy.turned[0] = 0;
    toy.kind = 'owl';
    expect(checkToy(toy, game)).toEqual(['the toy is owl, and the level has train']);
  });
});
