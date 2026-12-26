/**
 * The game's door to artshape-sound, held to what it hands the package and
 * what it hands back. The package's player of sounds is replaced here by one
 * that writes down what it was asked, because a real Audio needs a browser's
 * AudioContext. The patches are the game's own, and how loud each is is read
 * off the samples the package's synth makes of it, since nothing here can
 * listen.
 */
import { peak, rms } from 'artshape-sound/loudness';
import { checkPatch } from 'artshape-sound/patch';
import { bank } from 'artshape-sound/patches';
import { render } from 'artshape-sound/synth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STAGES, TOYS } from '../src/level';
import { seeded } from '../src/random';

const asked = vi.hoisted(() => ({ calls: [] as unknown[][] }));

vi.mock('artshape-sound/audio', () => ({
  Audio: class {
    volume: number;
    muted: boolean;
    voices = 3;
    constructor(options: { volume?: number; muted?: boolean }) {
      asked.calls.push(['audio', options]);
      this.volume = options.volume ?? 1;
      this.muted = options.muted ?? false;
    }
    load(name: string) {
      asked.calls.push(['load', name]);
    }
    play(name: string, options?: { pitch?: number }) {
      asked.calls.push(options ? ['play', name, options.pitch] : ['play', name]);
    }
    resume() {
      asked.calls.push(['resume']);
      return Promise.resolve();
    }
    mute(on: boolean) {
      asked.calls.push(['mute', on]);
      this.muted = on;
    }
  },
}));

const { GameSound, LazySound, PATCHES, TOOTH } = await import('../src/sound');
const context = {} as BaseAudioContext;
const played = () => asked.calls.filter((c) => c[0] === 'play').map((c) => c.slice(1));
const made = () => {
  const sound = new GameSound({ context });
  asked.calls.length = 0;
  return sound;
};

beforeEach(() => {
  asked.calls.length = 0;
});

describe('the game sound', () => {
  it('loads its own six sounds, one for each kind of toy and of rig, and no music', () => {
    new GameSound({ context });
    expect(asked.calls.filter((c) => c[0] === 'load').map((c) => c[1])).toEqual([
      ...TOYS,
      'cakes',
      'trains',
      ...STAGES,
      'slate',
      'roll',
      'draughtsman',
      'place',
      'lift',
      'tick',
      'locked',
      'refused',
      'solved',
    ]);
  });

  it('hands the package the context, the chance, the volume and the mute it was given', () => {
    const random = () => 0.5;
    new GameSound({ context, random, volume: 0.3, muted: true });
    expect(asked.calls[0]).toEqual(['audio', { context, random, volume: 0.3, muted: true }]);
  });

  it.each([
    ['placed', 'place'],
    ['lifted', 'lift'],
    ['locked', 'locked'],
    ['refused', 'refused'],
    ['solved', 'solved'],
  ] as const)('plays for %s the sound "%s"', (event, name) => {
    const sound = made();
    sound[event]();
    expect(played()).toEqual([[name]]);
  });

  it('plays one of each between two frames, however many wheels came off at once', () => {
    const sound = made();
    sound.lifted();
    sound.lifted();
    sound.placed();
    sound.lifted();
    expect(played()).toEqual([['lift'], ['place']]);
    sound.turn(0);
    sound.lifted();
    expect(played()).toEqual([['lift'], ['place'], ['lift']]);
  });

  it('plays a toy at the note it is told, as many times in a frame as there are dials to drive it', () => {
    const sound = made();
    sound.toy('bell', 0);
    sound.toy('bell', -12);
    sound.toy('owl', 12);
    expect(played()).toEqual([
      ['bell', 1],
      ['bell', 0.5],
      ['owl', 2],
    ]);
  });

  it('plays a rig as it does what it is for', () => {
    const sound = made();
    for (const kind of ['cakes', 'trains', ...STAGES] as const) sound.rig(kind);
    expect(played()).toEqual([['cakes'], ['trains'], ...STAGES.map((kind) => [kind])]);
  });

  it('resumes the context, mutes and unmutes, and keeps the volume across it', () => {
    const sound = new GameSound({ context, volume: 0.6 });
    void sound.resume();
    expect(asked.calls.at(-1)).toEqual(['resume']);
    expect(sound.muted).toBe(false);
    sound.mute(true);
    expect(sound.muted).toBe(true);
    expect(sound.volume).toBe(0.6);
    sound.mute(false);
    expect(sound.muted).toBe(false);
    sound.volume = 0.2;
    expect(sound.volume).toBe(0.2);
  });

  it('reports the voices sounding', () => {
    expect(new GameSound({ context }).voices).toBe(3);
  });
});

describe('the tick of the spring', () => {
  // the spring turns clockwise, so its angle goes down
  const turned = (sound: InstanceType<typeof GameSound>, teeth: number) => sound.turn(-teeth * TOOTH);

  it('comes once as each tooth goes by, at two pitches by turns', () => {
    const sound = made();
    for (let f = 0; f < 400; f++) turned(sound, f / 100);
    const ticks = played();
    expect(ticks).toHaveLength(3);
    expect(ticks.map((t) => t[0])).toEqual(['tick', 'tick', 'tick']);
    expect(ticks[0][1]).not.toBe(ticks[1][1]);
    expect(ticks[2][1]).toBe(ticks[0][1]);
    expect(sound.ticks).toBe(3);
  });

  it('comes about 2.3 times a second at the spring’s speed', () => {
    const sound = made();
    for (let f = 0; f <= 600; f++) sound.turn((-0.9 * f) / 60);
    expect(sound.ticks).toBe(Math.floor((0.9 * 10) / TOOTH));
  });

  it('is not heard when the spring stands, as it does in a locked train', () => {
    const sound = made();
    turned(sound, 0.5);
    for (let f = 0; f < 100; f++) turned(sound, 0.5);
    expect(played()).toEqual([]);
  });

  it('takes a tooth to be a sixteenth of a turn', () => {
    expect(TOOTH).toBeCloseTo(Math.PI / 8, 12);
  });

  it('is not heard the first time it is told, however far round the spring is', () => {
    const sound = made();
    turned(sound, 1.5);
    expect(played()).toEqual([]);
  });

  it('is not heard the first time it is told, nor where time has leapt', () => {
    const sound = made();
    turned(sound, 7.5);
    expect(played()).toEqual([]);
    turned(sound, 12.5);
    turned(sound, 0);
    turned(sound, -1.5);
    expect(played()).toEqual([]);
    // and goes on from where it has got to
    turned(sound, -2.5);
    expect(played(), 'going back').toEqual([]);
    turned(sound, -1.5);
    expect(played()).toHaveLength(1);
  });
});

describe('how loud the sounds are', () => {
  const readings = () =>
    Object.fromEntries(
      Object.entries(PATCHES).map(([name, patch]) => {
        const samples = render(patch, 48_000, seeded(1));
        return [name, { peak: peak(samples), rms: rms(samples), seconds: samples.length / 48_000 }];
      }),
    );

  it('are all sound patches, and what each reads is told', () => {
    for (const [name, patch] of Object.entries(PATCHES)) expect(checkPatch(patch), name).toBe(null);
    console.log(
      Object.entries(readings())
        .map(([name, r]) => `${name}: peak ${r.peak.toFixed(3)} rms ${r.rms.toFixed(4)} ${r.seconds.toFixed(3)} s`)
        .join('\n'),
    );
  });

  it('are quiet beside each other: the tick much the quietest, the chime the loudest', () => {
    const { tick, place, lift, locked, refused, solved } = readings();
    for (const other of [place, lift, locked, refused, solved]) expect(tick.peak).toBeLessThan(other.peak / 2);
    for (const other of [place, lift, locked, refused]) expect(other.peak).toBeLessThan(solved.peak);
    expect(lift.peak, 'a lift is softer than a place').toBeLessThan(place.peak);
  });

  it('are short, but for the clunk and the chime', () => {
    const read = readings();
    expect(read.tick.seconds).toBeLessThan(0.03);
    for (const name of ['place', 'lift', 'refused']) expect(read[name].seconds, name).toBeLessThan(0.15);
  });

  it('are quietest of the toys and the rigs, which are heard for as long as a plate is looked at', () => {
    const read = readings();
    for (const kind of [...TOYS, 'cakes', 'trains', ...STAGES]) {
      expect(read[kind].peak, kind).toBeLessThan(read.place.peak / 2);
      expect(read[kind].seconds, kind).toBeLessThan(1.6);
    }
  });

  it('keeps the chime it had, and lifts a little higher than it places', () => {
    expect(PATCHES.solved).toEqual(bank);
    expect(PATCHES.lift.frequency).toBeGreaterThan(PATCHES.place.frequency);
  });
});

describe('the sound made on the first gesture', () => {
  const lazy = (volume = 1, muted = false) => {
    const made: { volume: number; muted: boolean }[] = [];
    const sound = new LazySound({
      volume,
      muted,
      make: (options) => {
        made.push(options);
        return new GameSound({ context, ...options });
      },
    });
    return { sound, made };
  };
  const everything = (sound: InstanceType<typeof LazySound>) => {
    sound.solved();
    sound.placed();
    sound.lifted();
    sound.locked();
    sound.refused();
    sound.toy('fan', 0);
    sound.rig('cakes');
    sound.turn(0);
    sound.turn(-TOOTH);
  };

  it('makes nothing until it is woken, and says so', () => {
    const { sound, made } = lazy();
    expect(sound.awake).toBe(false);
    expect(made).toEqual([]);
    expect(asked.calls).toEqual([]);
  });

  it('is silent, and plays and ticks nothing, before it is woken', () => {
    const { sound } = lazy();
    everything(sound);
    expect(asked.calls).toEqual([]);
    expect(sound.voices).toBe(0);
    expect(sound.ticks).toBe(0);
  });

  it('answers the save before it is woken, and a mute made meanwhile', () => {
    const { sound } = lazy(0.4, true);
    expect(sound.muted).toBe(true);
    expect(sound.volume).toBe(0.4);
    sound.mute(false);
    expect(sound.muted).toBe(false);
  });

  it('makes the sound with what the save said, and the last mute, and resumes it at once', () => {
    const { sound, made } = lazy(0.4, true);
    sound.mute(false);
    sound.wake();
    expect(made).toEqual([{ volume: 0.4, muted: false }]);
    expect(asked.calls[0]).toMatchObject(['audio', { volume: 0.4, muted: false }]);
    expect(asked.calls.at(-1)).toEqual(['resume']);
    expect(sound.awake).toBe(true);
  });

  it('makes the sound muted when the save was muted, and nothing is changed in between', () => {
    const { sound, made } = lazy(0.7, true);
    sound.wake();
    expect(made).toEqual([{ volume: 0.7, muted: true }]);
    expect(sound.muted).toBe(true);
  });

  it('is made once however many times it is woken', () => {
    const { sound, made } = lazy();
    sound.wake();
    sound.wake();
    expect(made).toHaveLength(1);
    expect(asked.calls.filter((c) => c[0] === 'resume')).toHaveLength(1);
  });

  it('plays, ticks and mutes through the sound once it is woken', () => {
    const { sound } = lazy();
    sound.wake();
    asked.calls.length = 0;
    everything(sound);
    sound.mute(true);
    expect(asked.calls.map((c) => c.slice(0, 2))).toEqual([
      ['play', 'solved'],
      ['play', 'place'],
      ['play', 'lift'],
      ['play', 'locked'],
      ['play', 'refused'],
      ['play', 'fan'],
      ['play', 'cakes'],
      ['play', 'tick'],
      ['mute', true],
    ]);
    expect(sound.muted).toBe(true);
    expect(sound.voices).toBe(3);
    expect(sound.ticks).toBe(1);
  });
});
