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
import { KEY, Progress, browserStore, memoryStore, type Save } from '../src/progress';
import { newGame, on, play } from './helpers';

const DIR = new URL('saves/', import.meta.url);
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort();
const FRESH: Save = { at: '', solved: {}, plates: {}, muted: false, volume: 1 };
const read = (file: string) => readFileSync(new URL(file, DIR), 'utf8');

/** What each save was worth when it was written, and what loading it must keep. */
const KEPT: Record<string, Save> = {
  '01-first.json': {
    at: 'four-holes',
    solved: { 'first-turn': 1, 'the-lost-level': 3 },
    plates: { 'first-turn': [[1, 0, 2]], 'four-holes': [[2, 0, 2]], 'the-lost-level': [[1, 0, 1]] },
    muted: false,
    volume: 1,
  },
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
        const { game, store } = newGame(read(file));
        expect(game.level.id).toBe('four-holes');
        expect(game.placed).toEqual([on(2, 0, 2)]);
        expect(store.json, 'loading alone must not write').toBe(read(file));
        play(game, 300);
        expect(checkInvariants(game)).toEqual([]);
      });

      it('comes back as it went, the level the game does not know left alone', () => {
        const { game, store } = newGame(read(file));
        game.persist();
        expect(load(store.json!)).toEqual(KEPT[file]);
        game.open('first-turn');
        game.open('the-lost-level');
        expect(game.level.id).toBe('first-turn');
        expect(load(store.json!).plates['the-lost-level']).toEqual([[1, 0, 1]]);
      });
    });
  }

  it('takes defaults for what it cannot read, piece by piece', () => {
    expect(load('not json')).toEqual(FRESH);
    expect(load('null')).toEqual(FRESH);
    expect(load('7')).toEqual(FRESH);
    expect(load('{"at": 3, "solved": [1], "plates": "x", "muted": "true", "volume": 7}')).toEqual(FRESH);
    expect(load('{"at": "locked", "muted": true}')).toEqual({ ...FRESH, at: 'locked', muted: true });
    expect(load('{"solved": {"a": 2, "b": 0, "c": -1, "d": 1.5, "e": "3", "f": null}}').solved).toEqual({ a: 2 });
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

  it('saves a mute when it is made, and a reload keeps it', () => {
    const store = memoryStore();
    const progress = new Progress(store);
    progress.setMuted(true);
    expect(load(store.json!).muted).toBe(true);
    progress.setMuted(false);
    expect(load(store.json!).muted).toBe(false);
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
