/** The reader of levels: what it makes of a good one, and every way it turns a bad one away by name. */
import { describe, expect, it } from 'vitest';
import { lacking, parts } from '../src/chapters/making';
import { fraction, readLevel, sameFraction, TOYS } from '../src/level';

/** A level with nothing wrong with it, and one thing changed. */
const raw = (change: Record<string, unknown> = {}) => ({
  id: 'five',
  name: 'Four holes',
  holes: [
    [0, 0],
    [3, 4],
    [3, 0],
    [0, 4],
  ],
  dials: [{ hole: 1, want: { n: 1, d: 6 }, tier: 1, size: 1 }],
  middle: [2, 2],
  tray: { kind: 'parts', sizes: [1, 2, 3] },
  chains: 0,
  steps: 0,
  crossed: false,
  rusted: [],
  tells: '',
  toy: null,
  rig: null,
  waits: false,
  ...change,
});

/** One thing of its dial changed. */
const dialled = (change: Record<string, unknown>) =>
  raw({ dials: [{ hole: 1, want: { n: 1, d: 6 }, tier: 1, size: 1, ...change }] });
const wanting = (n: unknown, d: unknown) => dialled({ want: { n, d } });
const holed = (...holes: unknown[]) => raw({ holes: [[0, 0], [3, 4], ...holes] });

/** The level is refused, by its name, for this reason. */
function refused(level: unknown, why: RegExp): void {
  expect(() => readLevel(level)).toThrow(/^level five: /);
  expect(() => readLevel(level)).toThrow(why);
}

describe('a fraction', () => {
  it('is kept in lowest terms with its sign on top', () => {
    expect(fraction(2, 4)).toEqual({ n: 1, d: 2 });
    expect(fraction(3, -6)).toEqual({ n: -1, d: 2 });
    expect(fraction(-4, -2)).toEqual({ n: 2, d: 1 });
    expect(fraction(0, -5)).toEqual({ n: 0, d: 1 });
  });

  it('is the same as another only where both its figures are', () => {
    expect(sameFraction(fraction(1, 2), fraction(2, 4))).toBe(true);
    expect(sameFraction(fraction(1, 2), fraction(-1, 2))).toBe(false);
    expect(sameFraction(fraction(1, 2), fraction(1, 3))).toBe(false);
  });
});

describe('reading a level', () => {
  it('reads a good one as it is written', () => {
    expect(readLevel(raw())).toEqual(raw());
  });

  it('has no chain where it says nothing of one, and keeps the one it says', () => {
    expect(readLevel(raw({ chains: undefined })).chains).toBe(0);
    expect(readLevel(raw({ chains: 1 })).chains).toBe(1);
  });

  it('sets nothing working where it says nothing of it, keeps what it says, and is refused one there is none of', () => {
    expect(readLevel(raw({ toy: undefined })).toy).toBe(null);
    for (const toy of TOYS) expect(readLevel(raw({ toy })).toy).toBe(toy);
    refused(raw({ toy: 'rocket' }), /what it sets working is nothing there is/);
  });

  it('reads again as itself', () => {
    for (const chains of [undefined, 0, 1]) {
      const once = readLevel(raw({ chains }));
      expect(readLevel(once)).toEqual(once);
    }
  });

  it('has nothing to tell where it says nothing, and refuses what is not words', () => {
    expect(readLevel(raw({ tells: undefined })).tells).toBe('');
    expect(readLevel(raw({ tells: 'Turn it' })).tells).toBe('Turn it');
    for (const tells of [1, null, ['Turn it']]) refused(raw({ tells }), /what it tells is not words/);
  });

  it('refuses chains other than 0 or 1', () => {
    for (const chains of [2, -1, 0.5, '1', true, null]) refused(raw({ chains }), /it has chains other than 0 or 1/);
  });

  it('takes a hole whose size 1 reaches right to the edge of the room', () => {
    // 23 - 19.9 + 1 is 4.1, half the width, though in binary it comes out a shade over
    const holes = [
      [18, 2],
      [23, 2],
    ];
    expect(() => readLevel(raw({ holes, middle: [19.9, 2] }))).not.toThrow();
    // and up and down: 4 + 0.3 + 1 is 5.3, half the height
    const tall = [
      [0, 0],
      [0, 4],
    ];
    expect(() => readLevel(raw({ holes: tall, middle: [0, -0.3] }))).not.toThrow();
  });

  it('reads a budget, with par at the cap', () => {
    const tray = { kind: 'budget', par: 4, cap: 4 };
    expect(readLevel(raw({ tray })).tray).toEqual(tray);
  });

  it('reduces a wanted speed as it reads it', () => {
    expect(readLevel(wanting(2, -12)).dials[0].want).toEqual({ n: -1, d: 6 });
  });

  it('refuses a level with no id', () => {
    for (const bad of [raw({ id: undefined }), raw({ id: '' }), raw({ id: 5 }), null, 'five'])
      expect(() => readLevel(bad)).toThrow(/^a level with no id: it has no id/);
  });

  it('refuses a level with no name', () => {
    for (const name of [undefined, '', 7]) refused(raw({ name }), /no name/);
  });

  it('refuses a hole that is not two whole numbers', () => {
    for (const hole of [[1.5, 0], [0, 1.5], [3], [3, 0, 0], ['3', 0], 'here'])
      refused(holed(hole), /hole 2 is not two whole numbers/);
    refused(raw({ holes: undefined }), /no holes/);
  });

  it('refuses two holes less than 2 apart', () => {
    refused(holed([3, 0], [4, 1]), /holes 2 and 3 are less than 2 apart/);
    refused(holed([3, 0], [3, 0]), /less than 2 apart/);
    expect(() => readLevel(holed([3, 0], [3, 2]))).not.toThrow();
  });

  it('refuses a level with no dials', () => {
    for (const dials of [[], undefined]) refused(raw({ dials }), /no dials/);
  });

  it('refuses a dial on the spring', () => {
    refused(dialled({ hole: 0 }), /a dial is on the spring/);
  });

  it('refuses a dial on a hole that is not there', () => {
    for (const hole of [4, -1, 1.5, '1', undefined])
      refused(dialled({ hole }), /a dial is on a hole that is not there/);
  });

  it('refuses two dials on one hole', () => {
    const [dial] = raw().dials;
    refused(raw({ dials: [dial, dial] }), /two dials are on hole 1/);
  });

  it('refuses a wanted speed of nothing, or one that is not a fraction of whole numbers', () => {
    for (const [n, d] of [
      [0, 1],
      [1, 0],
      [0.5, 1],
      [1, 1.5],
      ['1', 6],
      [1, undefined],
    ])
      refused(wanting(n, d), /wanted speed/);
    refused(dialled({ want: undefined }), /wanted speed/);
  });

  it('takes a dial with a wheel of any size on either tier, and keeps just that of it', () => {
    for (const tier of [0, 1])
      for (const size of [1, 2, 3])
        expect(readLevel(dialled({ tier, size, colour: 'red' })).dials).toEqual([
          { hole: 1, want: { n: 1, d: 6 }, tier, size },
        ]);
  });

  it('refuses a dial with no wheel, or with one that is on no tier or of no size there is', () => {
    for (const tier of [undefined, 2, -1, '0', true])
      refused(dialled({ tier }), /the dial on hole 1 has a wheel on no tier/);
    for (const size of [undefined, 0, 5, 1.5, '2'])
      refused(dialled({ size }), /the dial on hole 1 has a wheel that is not 1 to 4/);
  });

  it("refuses a dial's wheel that would be outside the plate's room", () => {
    // at 3,4 a 3 reaches 7 up, and the room ends at 7.3; a 4 would be past it
    expect(() => readLevel(dialled({ size: 3 }))).not.toThrow();
    refused(dialled({ size: 4 }), /the wheel of the dial on hole 1 is outside the plate's room/);
  });

  it('takes every size from 1 to 4 in a tray', () => {
    const tray = { kind: 'parts', sizes: [1, 2, 3, 4] };
    expect(readLevel(raw({ tray })).tray).toEqual(tray);
  });

  it('reads the size a tray of parts has lost, and leaves it out where there is none', () => {
    const tray = { kind: 'parts', sizes: [1, 2], lost: 3 };
    expect(readLevel(raw({ tray })).tray).toEqual(tray);
    expect(readLevel(raw({ tray })).tray.kind === 'parts' && readLevel(raw({ tray })).tray).toMatchObject({
      sizes: [1, 2],
    });
    expect('lost' in readLevel(raw()).tray).toBe(false);
    // and again, as it is written
    expect(readLevel(readLevel(raw({ tray }))).tray).toEqual(tray);
    expect(lacking(parts(1, 2), 3)).toEqual(tray);
  });

  it('refuses a lost size that is not 1 to 4, and one lost by a budget', () => {
    for (const lost of [0, 5, 1.5, '2', null])
      refused(raw({ tray: { kind: 'parts', sizes: [1], lost } }), /size its tray has lost is not 1 to 4/);
    refused(raw({ tray: { kind: 'budget', par: 1, cap: 2, lost: 2 } }), /a budget has lost nothing/);
  });

  it('refuses a tray size that is not 1 to 4', () => {
    for (const size of [0, 5, 1.5, '2']) refused(raw({ tray: { kind: 'parts', sizes: [1, size] } }), /size/);
  });

  it('refuses an empty tray of parts', () => {
    for (const sizes of [[], undefined]) refused(raw({ tray: { kind: 'parts', sizes } }), /tray is empty/);
  });

  it('takes one with no wheels in it where there is a chain', () => {
    const tray = { kind: 'parts', sizes: [] };
    expect(readLevel(raw({ tray, chains: 1 })).tray).toEqual(tray);
  });

  it('refuses a par or cap that is not a whole number above 0', () => {
    for (const bad of [0, -1, 2.5, '4', undefined]) {
      refused(raw({ tray: { kind: 'budget', par: bad, cap: 8 } }), /par is not a whole number above 0/);
      refused(raw({ tray: { kind: 'budget', par: 1, cap: bad } }), /cap is not a whole number above 0/);
    }
  });

  it('refuses a cap under par', () => {
    refused(raw({ tray: { kind: 'budget', par: 4, cap: 3 } }), /cap is under par/);
  });

  it('refuses a tray that is neither parts nor a budget', () => {
    for (const tray of [undefined, { kind: 'bag' }]) refused(raw({ tray }), /tray/);
  });

  it("refuses a middle that is not a point, and takes one between the holes' lines", () => {
    for (const middle of [undefined, [1], [1, 2, 3], [1, 'a'], [Infinity, 0]]) refused(raw({ middle }), /middle/);
    expect(readLevel(raw({ middle: [1.5, 2] })).middle).toEqual([1.5, 2]);
  });

  it("refuses a hole that a size 1 round it would take outside the plate's room", () => {
    // the room is 8.2 by 10.6, so from a middle of 2,2 a wheel of size 1 may be centred 3.1 off across and 4.3 up
    for (const hole of [
      [6, 2],
      [-2, 2],
      [2, 7],
      [2, -3],
    ])
      refused(holed(hole), /hole 2 is outside the plate's room/);
    expect(() => readLevel(holed([5, 2], [-1, 2], [2, 6], [2, -2]))).not.toThrow();
  });
});
