/**
 * Saves from every shape the game has ever written, kept in `test/saves`, all
 * still loading and playing. A player's save outlives the code that wrote it.
 *
 * A save whose shape is new needs a file here. The last test sees to that: it
 * fails when the game writes a field no file in the corpus has.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkInvariants } from '../src/invariants';
import { readLevel } from '../src/level';
import { KEY, Progress, browserStore, memoryStore, type Save } from '../src/progress';
import type { Piece } from '../src/train';
import { dated } from './dated';
import { chain, newGame, on, play } from './helpers';
import { contentOf, PLATES as TEST_PLATES, TURNS } from './plates';

const DIR = new URL('saves/', import.meta.url);
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort();
const FRESH: Save = { at: '', solved: {}, plates: {}, muted: false, volume: 1 };
const read = (file: string) => readFileSync(new URL(file, DIR), 'utf8');

/**
 * A plate with a stepper, for the save that has one. Nothing on it is in the stepper's teeth, since there is no picture
 * yet of how one would turn. It is this test's own, so that no test of every plate there is meets one.
 */
const TICKING = readLevel({
  id: 'ticking',
  name: 'Ticking',
  holes: [
    [0, 0],
    [0, 3],
    [3, 8],
  ],
  dials: [{ hole: 2, want: { n: 1, d: 2 }, tier: 1, size: 1, beat: { n: 1, d: 1 } }],
  middle: [1.5, 4],
  tray: { kind: 'parts', sizes: [2, 2, 1] },
  steps: 1,
});
/** With days beside the levels, for the save that has some: the third day is the day they are at. */
const CONTENT = dated(2, contentOf([...TEST_PLATES, TICKING, TURNS[0]]));

/** What each save was worth when it was written, and what loading it must keep. */
const KEPT: Record<string, Save> = {
  '01-first.json': {
    at: 'four-holes',
    solved: { 'first-turn': 1, 'the-lost-level': 3 },
    plates: { 'first-turn': [[1, 0, 2]], 'four-holes': [[2, 0, 2]], 'the-lost-level': [[1, 0, 1]] },
    muted: false,
    volume: 1,
  },
  '02-chain.json': {
    at: 'upstairs',
    solved: { 'first-turn': 1, 'a-long-reach': 1 },
    plates: {
      'a-long-reach': [
        [1, 0, 1],
        ['chain', 0, 0, 1],
      ],
      upstairs: [
        [1, 1, 2],
        [3, 1, 1],
        ['chain', 1, 1, 3],
      ],
      'the-lost-level': [
        [1, 0, 1],
        ['chain', 0, 0, 1],
      ],
    },
    muted: false,
    volume: 1,
  },
  '03-step.json': {
    at: 'ticking',
    solved: { 'first-turn': 1 },
    plates: {
      ticking: [
        [1, 0, 2],
        ['step', 1],
      ],
      'a-long-reach': [
        [1, 0, 1],
        ['chain', 0, 0, 1],
      ],
    },
    muted: false,
    volume: 1,
  },
  '04-days.json': {
    at: 'day-3',
    solved: { 'first-turn': 1, 'day-1': 1, 'day-2': 2 },
    plates: {
      'day-1': [[1, 0, 2]],
      'day-3': [[1, 0, 2]],
      'a-long-reach': [
        [1, 0, 1],
        ['chain', 0, 0, 1],
      ],
    },
    muted: false,
    volume: 1,
  },
  '05-turns.json': {
    at: 'turns-four',
    solved: { 'turns-four': 2 },
    plates: {
      'turns-four': [
        [3, 0, 2],
        [4, 0, 2],
        ['step', 3, 1],
        ['step', 4, 1],
      ],
      'a-long-reach': [
        [1, 0, 1],
        ['chain', 0, 0, 1],
      ],
    },
    muted: false,
    volume: 1,
  },
};

/**
 * What is saved again of the level a save opens on, where that is not what was in it: a dial has a wheel of its own
 * now, and one that was put on it goes. The chain that was round it is round the dial's.
 */
const AGAIN: Record<string, Save['plates']> = {
  '02-chain.json': {
    upstairs: [
      [3, 1, 1],
      ['chain', 1, 1, 3],
    ],
  },
};

/** The plate each save opens on. */
const PLATES: Record<string, Piece[]> = {
  '01-first.json': [on(2, 0, 2)],
  '02-chain.json': [on(3, 1, 1), chain(1, 3, 1)],
  '03-step.json': [on(1, 0, 2), { ...on(1, 1, 2), ticks: true }],
  '04-days.json': [on(1, 0, 2)],
  '05-turns.json': [
    on(3, 0, 2),
    on(4, 0, 2),
    { ...on(3, 1, 2), ticks: true, faces: 1 },
    { ...on(4, 1, 2), ticks: true, faces: 1 },
  ],
};

const load = (json: string) => new Progress(memoryStore(json)).save;

describe('saves from every shape the game has written', () => {
  it('has a file for every shape, oldest first', () => {
    expect(files).toEqual(Object.keys(KEPT).sort());
  });

  for (const file of files) {
    describe(file, () => {
      it('loads with what it held kept', () => {
        expect(load(read(file))).toEqual(KEPT[file]);
      });

      it('plays on from where it left off, and breaks no rule', () => {
        const { game, store } = newGame(read(file), CONTENT);
        expect(game.level.id).toBe(KEPT[file].at);
        expect(game.placed).toEqual(PLATES[file]);
        expect(store.json, 'loading alone must not write').toBe(read(file));
        play(game, 300);
        expect(checkInvariants(game)).toEqual([]);
      });

      it('comes back as it went on, the level the game does not know left alone', () => {
        const { game, store } = newGame(read(file), CONTENT);
        game.persist();
        const plates = { ...KEPT[file].plates, ...AGAIN[file] };
        expect(load(store.json!)).toEqual({ ...KEPT[file], plates });
        game.open('first-turn');
        game.open('the-lost-level');
        expect(game.level.id).toBe('first-turn');
        expect(load(store.json!).plates['the-lost-level']).toEqual(KEPT[file].plates['the-lost-level']);
      });
    });
  }

  it('takes defaults for what it cannot read, piece by piece', () => {
    expect(load('not json')).toEqual(FRESH);
    expect(load('null')).toEqual(FRESH);
    expect(load('7')).toEqual(FRESH);
    expect(load('{"at": 3, "solved": [1], "plates": "x", "muted": "true", "volume": 7}')).toEqual(FRESH);
    expect(load('{"at": "locked", "muted": true}')).toEqual({ ...FRESH, at: 'locked', muted: true });
    expect(load('{"solved": {"a": 2, "b": 0, "c": -1, "d": 1.5, "e": "3", "f": null}}').solved).toEqual({
      a: 2,
      b: 0,
    });
    expect(load('{"solved": null, "plates": null}')).toEqual(FRESH);
    const plates = load(
      JSON.stringify({
        plates: {
          a: [[1, 0, 2], [1, 2, 1], [1, 0, 5], [1, 0, 0], [1.5, 0, 1], [1, 0], 'x', null, [2, 1, 4]],
          b: 4,
          c: [],
        },
      }),
    ).plates;
    expect(plates).toEqual({
      a: [
        [1, 0, 2],
        [2, 1, 4],
      ],
    });
  });

  it('keeps what it can read beside what it cannot', () => {
    expect(load('{"at": "locked", "solved": null, "plates": null}')).toEqual({ ...FRESH, at: 'locked' });
    expect(load('{"plates": {"a": [[1, 0, 2, 9], [1, 1, 1]]}}').plates).toEqual({ a: [[1, 1, 1]] });
  });

  it('takes a chain only with a tier and two whole holes', () => {
    const good = ['chain', 1, 0, 3];
    const bad = [
      ['chain', 2, 0, 3],
      ['chain', 0, -1, 3],
      ['chain', 0, 0, -3],
      ['chain', 0, 0.5, 3],
      ['chain', 0, 0, 3.5],
      ['chain', 0, 0],
      ['chain', 0, 0, 3, 1],
      ['chain', 0, '0', 3],
      ['rope', 0, 0, 3],
      ['chain'],
    ];
    expect(load(JSON.stringify({ plates: { a: [...bad, good, [1, 0, 2]] } })).plates).toEqual({
      a: [good, [1, 0, 2]],
    });
  });

  it('takes sound as saved only when it is a boolean and a volume from 0 to 1', () => {
    const sound = (json: string) => {
      const { muted, volume } = load(json);
      return { muted, volume };
    };
    expect(sound('{"muted": true, "volume": 0.25}')).toEqual({ muted: true, volume: 0.25 });
    expect(sound('{"muted": false, "volume": 0}')).toEqual({ muted: false, volume: 0 });
    expect(sound('{"muted": 1}'), 'a number is not a boolean').toEqual({ muted: false, volume: 1 });
    for (const v of ['1.5', '-0.1', '"loud"', '1e999', 'null'])
      expect(sound(`{"muted": true, "volume": ${v}}`), `volume ${v}`).toEqual({ muted: true, volume: 1 });
  });

  it('leaves out of a saved plate what no longer fits or the tray no longer has', () => {
    const save = {
      at: 'turn-back',
      plates: {
        'turn-back': [
          [2, 0, 1],
          [2, 0, 1],
          [1, 0, 2],
          [0, 1, 1],
          [1, 0, 1],
          [1, 1, 1],
        ],
      },
    };
    const { game } = newGame(JSON.stringify(save));
    expect(game.placed).toEqual([on(2, 0, 1), on(1, 0, 1)]);
    expect(game.progress.save.plates['turn-back']).toEqual([
      [2, 0, 1],
      [1, 0, 1],
    ]);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('does not take a record lower than the best there is', () => {
    const { game } = newGame(JSON.stringify({ at: 'turn-back', solved: { 'turn-back': 1 } }));
    expect(game.progress.save.solved['turn-back']).toBe(2);
    expect(checkInvariants(game)).toEqual([]);
  });

  it('keeps a level solved with a chain alone, which spends no wheel, solved', () => {
    const { game, store } = newGame(JSON.stringify({ at: 'a-long-reach' }));
    expect(game.place(chain(0, 1))).toBe(null);
    expect(game.solved).toBe(true);
    const again = newGame(store.json).game;
    expect(again.progress.save.solved).toEqual({ 'a-long-reach': 0 });
    expect(again.marks().find((m) => m.id === 'a-long-reach')).toMatchObject({ solved: true });
  });

  it('saves a mute when it is made, and a reload keeps it', () => {
    const store = memoryStore();
    const progress = new Progress(store);
    progress.setMuted(true);
    expect(load(store.json!).muted).toBe(true);
    progress.setMuted(false);
    expect(load(store.json!).muted).toBe(false);
  });

  it('has a chain on a plate in the newest file, which is a shape of its own', () => {
    const { plates } = JSON.parse(read(files[files.length - 1])) as Save;
    expect(
      Object.values(plates)
        .flat()
        .some((p) => p[0] === 'chain'),
    ).toBe(true);
  });

  it('has the shape the game writes now: a new field means a new file here', () => {
    const { game, store } = newGame();
    game.persist();
    const now = Object.keys(JSON.parse(store.json!) as object).sort();
    const newest = Object.keys(JSON.parse(read(files[files.length - 1])) as object).sort();
    expect(newest, 'add a save in the new shape to test/saves').toEqual(now);
  });
});

describe("the browser's storage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps the save under the game’s own key', () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
    expect(KEY).toBe('clockwork-save-v1');
    expect(browserStore().load()).toBe(null);
    browserStore().store('{"at":"locked"}');
    expect(kept.get('clockwork-save-v1')).toBe('{"at":"locked"}');
    expect(new Progress().save.at).toBe('locked');
  });

  it('is nothing at all where there is none, or it throws', () => {
    const no = () => {
      throw new Error('no');
    };
    vi.stubGlobal('localStorage', { getItem: no, setItem: no });
    expect(browserStore().load()).toBe(null);
    expect(() => browserStore().store('x')).not.toThrow();
  });
});
