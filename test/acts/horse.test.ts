/** A horse in two halves, on two reels of cards. */
import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/acts/act';
import { card, CARDS, flick, Horse, LANDS, SPRINGS } from '../../src/acts/horse';
import type { StagePlan } from '../../src/level';
import { Stage } from '../../src/stage';
import { level, played, poses, SPRING, told } from '../staging';

/** What it is told in one step, where nothing else is said. */
const cue = (more: Partial<Cue>): Cue => ({
  a: 0,
  b: 0,
  red: 0,
  blue: 0,
  dt: 1 / 60,
  whole: false,
  half: false,
  right: false,
  heard: false,
  calm: false,
  ...more,
});
/** Where each half of it is in its gallop, in cards, with as much of the next as has been seen. */
const all = (speed: number) =>
  poses('horse', speed, ({ a, b, act, jolted }) => {
    const { cards, falls } = act as Horse;
    return { a, b, cards: [...cards], falls: [...falls], jolted };
  });
/** How many cards there are from one to the other, by the shorter way round the reel. */
const between = ([one, other]: number[]) => {
  const far = Math.abs(one - other);
  return Math.min(far, CARDS - far);
};

describe('a card', () => {
  it('is one of sixteen, each before the eye for as long as any other, and then the first again', () => {
    expect(CARDS).toBe(16);
    for (let i = 0; i < CARDS; i++) {
      expect(card((i + 0.01) / CARDS)).toBe(i);
      expect(card((i + 0.99) / CARDS)).toBe(i);
      // however many times the reel has gone round, and backwards
      expect(card(7 + (i + 0.5) / CARDS)).toBe(i);
      expect(card(-3 + (i + 0.5) / CARDS)).toBe(i);
    }
    expect(card(1)).toBe(0);
    // so near to the end of a beat that there is no figure between
    expect(card(-1e-17)).toBe(15);
  });

  it('stands still for most of its time, and then goes the whole way down in what is left of it', () => {
    const down = (part: number) => flick((3 + part) / CARDS);
    for (const part of [0, 0.2, 0.5, 0.63]) expect(down(part)).toBe(0);
    expect(down(0.66)).toBeGreaterThan(0);
    expect(down(0.82)).toBeCloseTo(0.5, 6);
    expect(down(0.98)).toBeLessThan(1);
    expect(down(0.9999)).toBeCloseTo(1, 4);
    let was = 0;
    for (let part = 0.64; part < 1; part += 0.01) {
      expect(down(part)).toBeGreaterThanOrEqual(was);
      was = down(part);
    }
    // and is up again with the next
    expect(flick(4 / CARDS)).toBe(0);
  });
});

describe('a horse in two halves', () => {
  it('is one horse where the two keep time: the same card of each, and as far down', () => {
    let one = 0;
    for (const { cards, falls, a, b } of all(1).slice(300)) {
      expect(a - b - Math.round(a - b)).toBeCloseTo(0, 6);
      if (cards[0] === cards[1]) {
        one++;
        expect(falls[0]).toBeCloseTo(falls[1], 3);
      }
    }
    // all of it but where a reel is on the very edge of a card
    expect(one).toBeGreaterThan(3290);
  });

  it('has every card of each half seen, in the order that they are on the reel', () => {
    for (const half of [0, 1]) {
      const seen = all(1)
        .slice(300)
        .map(({ cards }) => cards[half]);
      expect(new Set(seen).size).toBe(CARDS);
      for (let i = 1; i < seen.length; i++) expect([0, 1]).toContain((seen[i] - seen[i - 1] + CARDS) % CARDS);
    }
  });

  it('has the last wheel’s half go back through them where that goes backwards, and keep to one where it is still', () => {
    const back = all(-1).slice(300);
    for (let i = 1; i < back.length; i++)
      expect([0, 1]).toContain((back[i - 1].cards[1] - back[i].cards[1] + CARDS) % CARDS);
    expect(new Set(back.map(({ cards }) => cards[1])).size).toBe(CARDS);
    // up in the air, over the hedge
    expect(all(0).every(({ cards, falls }) => cards[1] === CARDS / 2 && !falls[1])).toBe(true);
  });

  it('has its two halves on either side of the reel from each other, now and then, wherever they do not keep time', () => {
    for (const speed of [0, 0.5, 2, -1, 1.5, 1 / 3]) {
      const wrong = all(speed).slice(600);
      // one card short of it where they go by each other just as both change
      expect(Math.max(...wrong.map(({ cards }) => between(cards))), `at ${speed}`).toBeGreaterThanOrEqual(
        CARDS / 2 - 1,
      );
    }
  });

  it('is heard as it springs and as it comes down, and at no other time', () => {
    const at: number[] = [];
    played('horse', 1, 40, ({ a, rang }) => {
      if (rang) at.push((a - Math.floor(a)) * CARDS);
    });
    expect(at.length).toBeGreaterThan(18);
    at.forEach((v, i) => {
      // in the first step of its card
      const from = at[0] < LANDS ? [SPRINGS, LANDS] : [LANDS, SPRINGS];
      expect(v - from[i % 2]).toBeGreaterThanOrEqual(0);
      expect(v - from[i % 2]).toBeLessThan(0.1);
    });
    expect([SPRINGS, LANDS]).toEqual([6, 11]);
    // the hedge is under it half way round the reel, and so between the two
    expect(SPRINGS).toBeLessThan(CARDS / 2);
    expect(LANDS).toBeGreaterThan(CARDS / 2);
  });

  it('is not heard where nothing is to be', () => {
    const horse = new Horse();
    for (let a = 0; a < 3; a += 0.01) {
      horse.step(cue({ a, b: a, right: true }));
      expect(horse.rang).toBe(false);
    }
    // nor in the first step of all, where it has come to no card that it was not on
    const found = new Horse();
    found.step(cue({ a: 0.01, b: 0.01, right: true, heard: true }));
    expect(found.rang).toBe(false);
  });

  it('is told of once to a gallop where its halves are not of one horse', () => {
    for (const speed of [0, 0.5, -1]) {
      const knocks = all(speed).filter(({ jolted }) => jolted),
        { a } = all(speed).at(-1)!;
      expect(knocks.length, `at ${speed}`).toBeGreaterThanOrEqual(Math.floor(a) - 1);
      expect(knocks.length, `at ${speed}`).toBeLessThanOrEqual(Math.floor(a) + 1);
    }
  });

  it('is not of one horse from half a card apart, whichever is before the other', () => {
    for (const [apart, wrong] of [
      [0, false],
      [0.49, false],
      [-0.49, false],
      [0.51, true],
      [-0.51, true],
      [8, true],
      // all the way round is the same card again
      [16.2, false],
      [15.4, true],
    ] as const) {
      const horse = new Horse();
      horse.step(cue({ a: 5.3, b: 5.3 + apart / CARDS }));
      expect(horse.jolted, `${apart}`).toBe(wrong);
    }
  });

  it('has nothing wrong with it while it is being put right', () => {
    const horse = new Horse();
    horse.step(cue({ a: 5, b: 5.4, right: true }));
    expect(horse.jolted).toBe(false);
    horse.step(cue({ a: 5, b: 5.4 }));
    expect(horse.jolted).toBe(true);
  });

  it('has a card followed by the next with none seen to fall, with less motion asked for', () => {
    const at = level('horse', 1, 1),
      stage = new Stage(at.rig as StagePlan, at),
      seen = new Set<number>();
    for (let i = 0; i < 1500; i++) {
      stage.step(told({ gone: SPRING / 60, speed: 0.5, calm: true }));
      const { cards, falls } = stage.act as Horse;
      expect(falls).toEqual([0, 0]);
      seen.add(cards[0]);
    }
    expect(seen.size).toBe(CARDS);
    // where none is asked for they do, both of them
    const falls = all(0.5).map((p) => p.falls);
    for (const half of [0, 1]) expect(Math.max(...falls.map((f) => f[half]))).toBeGreaterThan(0.95);
  });

  it('says how far round each reel is, by the reel that it is', () => {
    const horse = new Horse();
    horse.step(cue({ a: 3.25, b: -0.4 }));
    expect(horse.red).toBeCloseTo(0.25, 9);
    expect(horse.blue).toBeCloseTo(0.6, 9);
    expect(horse.cards).toEqual([4, 9]);
  });

  it('is amiss where there is no such card, or one is further than down', () => {
    const horse = new Horse();
    horse.step(cue({ a: 0.99, b: 0.4 }));
    expect(horse.amiss()).toEqual([]);
    for (const half of [0, 1]) {
      const was = horse.cards[half];
      for (const [i, wrong] of [
        [0, 0],
        [15, 0],
        [16, 1],
        [-1, 1],
        [NaN, 1],
      ]) {
        horse.cards[half] = i;
        expect(horse.amiss(), `card ${i}`).toHaveLength(wrong);
      }
      horse.cards[half] = was;
      const down = horse.falls[half];
      for (const [f, wrong] of [
        [0, 0],
        [1, 0],
        [1.01, 1],
        [-0.01, 1],
        [NaN, 1],
      ]) {
        horse.falls[half] = f;
        expect(horse.amiss(), `${f} down`).toHaveLength(wrong);
      }
      horse.falls[half] = down;
    }
    horse.cards[1] = 20;
    expect(horse.amiss()[0]).toMatch(/no card 20 on a reel/);
    horse.falls[0] = 2;
    expect(horse.amiss()[0]).toMatch(/2 of the way down/);
  });
});
