/**
 * The sound is a package of its own, artshape-sound, which knows nothing of
 * gears or plates: a patch is a handful of numbers, and what the game hears is
 * whichever it asks for by name. This is the game's side of it: the game's five
 * sounds and one for each kind of toy, and when each is made. There is no music, and the
 * spring turns in silence: a tick to each of its teeth never stopped. Everything in the game
 * that makes a noise goes through here, so the package stays behind one door,
 * and a change it needs goes in its own repo with a version bump here. It
 * knows nothing of the page: the context, the first gesture and the key are
 * main.ts's.
 *
 * `LazySound` is what the page holds: the context is dear to make (about a
 * tenth of a second at boot) and silent until a gesture anyway, so the
 * `GameSound` is made when the user first acts, and until then the save's
 * mute and volume are kept here and the sound is a silence. Without it the
 * boot gate would measure the page with a cost the player never waits on.
 */
import { Audio } from 'artshape-sound/audio';
import { DEFAULT_PATCH, type Patch } from 'artshape-sound/patch';
import { bank } from 'artshape-sound/patches';
import type { RigPlan, Runner, ToyKind } from './level';

/** A small dry metal click: a wheel put on. */
const place: Patch = {
  ...DEFAULT_PATCH,
  wave: 'triangle',
  frequency: 2100,
  slide: -6000,
  attack: 0,
  sustain: 0.008,
  release: 0.04,
  punch: 0.5,
  volume: 0.28,
  cutoff: 7000,
  noise: 0.3,
};

/** What each toy is heard to do at each of its beats: quiet, since it goes on for as long as the plate is looked at. */
const TOYS = {
  bell: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 784,
    attack: 0,
    sustain: 0.02,
    release: 1.1,
    punch: 0.5,
    volume: 0.13,
    cutoff: 5000,
    vibratoDepth: 3,
    vibratoRate: 6,
  },
  // a pipe of a fairground organ
  carousel: {
    ...DEFAULT_PATCH,
    wave: 'square',
    frequency: 523,
    attack: 0.012,
    sustain: 0.1,
    release: 0.12,
    volume: 0.05,
    cutoff: 2200,
  },
  // air, moved by a blade
  fan: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 200,
    attack: 0.09,
    sustain: 0.03,
    release: 0.16,
    volume: 0.05,
    cutoff: 700,
  },
  // a chuff, the first of every four the deepest
  train: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 160,
    attack: 0.004,
    sustain: 0.03,
    release: 0.1,
    punch: 0.4,
    volume: 0.08,
    cutoff: 1700,
    cutoffSlide: -6000,
  },
  // a drop into water
  fish: {
    ...DEFAULT_PATCH,
    frequency: 420,
    slide: 2600,
    attack: 0.004,
    sustain: 0.02,
    release: 0.1,
    volume: 0.08,
  },
  // glass, a long way off
  planets: { ...DEFAULT_PATCH, frequency: 1175, attack: 0.02, sustain: 0.05, release: 0.9, volume: 0.06 },
  butterfly: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 300,
    attack: 0.04,
    sustain: 0.02,
    release: 0.1,
    volume: 0.04,
    cutoff: 2600,
  },
  // a suck and a gurgle
  pump: {
    ...DEFAULT_PATCH,
    wave: 'saw',
    frequency: 90,
    slide: 160,
    attack: 0.05,
    sustain: 0.09,
    release: 0.18,
    volume: 0.07,
    cutoff: 800,
    cutoffSlide: -1500,
    noise: 0.6,
  },
  // a tooth of the comb, plucked
  'music box': {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 1047,
    attack: 0,
    sustain: 0.01,
    release: 0.6,
    punch: 0.5,
    volume: 0.1,
  },
  // the sea against a rock, and against a hull
  lighthouse: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 100,
    attack: 0.5,
    sustain: 0.1,
    release: 0.9,
    volume: 0.06,
    cutoff: 520,
  },
  ship: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 100,
    attack: 0.32,
    sustain: 0.06,
    release: 0.6,
    volume: 0.06,
    cutoff: 850,
    cutoffSlide: -500,
  },
  // a hoot
  owl: {
    ...DEFAULT_PATCH,
    frequency: 350,
    slide: -70,
    attack: 0.05,
    sustain: 0.18,
    release: 0.2,
    volume: 0.1,
    vibratoDepth: 5,
    vibratoRate: 7,
  },
} as const satisfies Readonly<Record<ToyKind, Patch>>;

/** What is heard of a rig: its kind's own sound, or that of whoever runs, where somebody does. */
export type Heard = Exclude<RigPlan['kind'], 'fetch'> | Runner;
export const heardOf = (plan: RigPlan): Heard => (plan.kind === 'fetch' ? plan.who : plan.kind);

/** What a rig is heard to do once it is in step: a cherry set on a cake, a train that has come round, and what is done on a stage. */
const RIGS = {
  // the bell that a goat has on, as one has been over from either side
  bridge: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 830,
    slide: 0,
    attack: 0.002,
    sustain: 0.03,
    release: 0.45,
    punch: 0.4,
    volume: 0.09,
  },
  // the bell on the kitchen's counter, for a dinner that has gone out
  door: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 1320,
    slide: 0,
    attack: 0.001,
    sustain: 0.02,
    release: 0.5,
    punch: 0.6,
    volume: 0.08,
  },
  // a chirp, from somebody who has been fed
  nest: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 1900,
    slide: 2600,
    attack: 0.004,
    sustain: 0.03,
    release: 0.09,
    punch: 0.3,
    volume: 0.07,
    vibratoDepth: 5,
    vibratoRate: 16,
  },
  // somebody gone into the water, with hardly a splash
  icehole: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 300,
    slide: 900,
    attack: 0.006,
    sustain: 0.03,
    release: 0.12,
    punch: 0.4,
    volume: 0.09,
  },
  // a bark: down, and gone
  dog: {
    ...DEFAULT_PATCH,
    wave: 'saw',
    frequency: 330,
    slide: -520,
    attack: 0.004,
    sustain: 0.035,
    release: 0.09,
    punch: 0.5,
    volume: 0.05,
  },
  // a bite out of a carrot: short, and mostly noise
  mole: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 820,
    slide: -900,
    attack: 0.001,
    sustain: 0.02,
    release: 0.07,
    punch: 0.6,
    volume: 0.07,
    noise: 0.55,
  },
  // the lid put back on a pot of honey: low, round, and it rings a little
  bear: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 290,
    slide: 60,
    attack: 0.003,
    sustain: 0.04,
    release: 0.32,
    punch: 0.45,
    volume: 0.09,
  },
  cakes: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 620,
    slide: 420,
    attack: 0,
    sustain: 0.02,
    release: 0.12,
    punch: 0.4,
    volume: 0.13,
  },
  trains: { ...TOYS.train, volume: 0.05 },
  // a hammer on hot iron
  smiths: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 940,
    slide: -60,
    attack: 0,
    sustain: 0.015,
    release: 0.22,
    punch: 0.6,
    volume: 0.09,
  },
  // the first of its two notes, and down to the second
  cuckoo: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 660,
    slide: -330,
    attack: 0.02,
    sustain: 0.14,
    release: 0.2,
    volume: 0.09,
  },
  // a croak
  frog: {
    ...DEFAULT_PATCH,
    wave: 'square',
    frequency: 150,
    slide: 60,
    attack: 0.01,
    sustain: 0.05,
    release: 0.08,
    volume: 0.04,
    cutoff: 900,
  },
  // a ball met by a nose
  seals: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 300,
    slide: 260,
    attack: 0,
    sustain: 0.02,
    release: 0.1,
    punch: 0.3,
    volume: 0.1,
  },
  // a saw drawn once through a log
  bears: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 900,
    slide: -200,
    attack: 0.06,
    sustain: 0.12,
    release: 0.12,
    volume: 0.05,
    cutoff: 1800,
  },
  // a wave that breaks a long way off
  serpent: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 300,
    slide: -60,
    attack: 0.18,
    sustain: 0.2,
    release: 0.4,
    volume: 0.07,
    cutoff: 700,
  },
  // two blades put in the water
  boat: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 500,
    slide: 300,
    attack: 0.01,
    sustain: 0.05,
    release: 0.18,
    punch: 0.3,
    volume: 0.06,
    cutoff: 1100,
  },
  // a squeak
  mouse: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 1850,
    slide: 900,
    attack: 0.01,
    sustain: 0.03,
    release: 0.05,
    volume: 0.05,
  },
  // the last of a run of sweets on the top of the rest
  sweets: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 1500,
    slide: -500,
    attack: 0,
    sustain: 0.01,
    release: 0.07,
    punch: 0.5,
    volume: 0.08,
  },
  // a hoof
  horse: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 420,
    slide: -260,
    attack: 0,
    sustain: 0.012,
    release: 0.07,
    punch: 0.6,
    volume: 0.12,
  },
  // a sifter let down on a biscuit, heard once
  stamp: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 520,
    slide: 180,
    attack: 0.01,
    sustain: 0.05,
    release: 0.3,
    volume: 0.1,
  },
  // the first picture that stands still: a chord of it, and no more
  show: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 660,
    slide: 90,
    attack: 0.01,
    sustain: 0.06,
    release: 0.4,
    volume: 0.09,
  },
  // a hen that has laid an egg and it is whole
  hen: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 480,
    slide: 620,
    attack: 0.01,
    sustain: 0.03,
    release: 0.13,
    volume: 0.09,
  },
  // the last of the milk, near the top of its bottle
  milk: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 380,
    slide: 520,
    attack: 0.02,
    sustain: 0.05,
    release: 0.2,
    volume: 0.1,
  },
  // a thread drawn tight
  sew: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 900,
    slide: -260,
    attack: 0.005,
    sustain: 0.02,
    release: 0.12,
    volume: 0.09,
  },
  // a slice that comes down on the board
  bread: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 300,
    slide: -140,
    attack: 0.002,
    sustain: 0.03,
    release: 0.14,
    punch: 0.4,
    volume: 0.12,
  },
  // somebody who is on the big wheel, and is glad of it
  wheel: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 560,
    slide: 480,
    attack: 0.02,
    sustain: 0.06,
    release: 0.24,
    volume: 0.09,
  },
  // two pipes of a whistle
  station: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 740,
    slide: 60,
    attack: 0.03,
    sustain: 0.12,
    release: 0.2,
    volume: 0.09,
  },
  // a lift that is there: it is called a hoist, for what is heard of a wheel that is lifted has the other name
  hoist: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 1180,
    slide: 0,
    attack: 0.002,
    sustain: 0.03,
    release: 0.5,
    volume: 0.09,
  },
  // a duck, who is across
  ducks: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 430,
    slide: -150,
    attack: 0.006,
    sustain: 0.05,
    release: 0.09,
    punch: 0.3,
    volume: 0.12,
  },
  // something that is taken out of the water
  heron: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 260,
    slide: 640,
    attack: 0.004,
    sustain: 0.02,
    release: 0.13,
    volume: 0.12,
  },
  // a hand or two that clap
  theatre: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 1500,
    slide: -500,
    attack: 0.002,
    sustain: 0.05,
    release: 0.22,
    punch: 0.5,
    volume: 0.08,
  },
  // a drum and a pair of cymbals, on the one beat
  band: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 130,
    slide: -60,
    attack: 0,
    sustain: 0.05,
    release: 0.3,
    punch: 0.6,
    volume: 0.12,
  },
  // butter in a hot pan
  fry: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 3200,
    slide: 900,
    attack: 0.01,
    sustain: 0.12,
    release: 0.35,
    volume: 0.05,
  },
  // two hands that meet
  swings: {
    ...DEFAULT_PATCH,
    wave: 'noise',
    frequency: 1300,
    slide: -500,
    attack: 0,
    sustain: 0.02,
    release: 0.12,
    punch: 0.6,
    volume: 0.12,
  },
  // the last of a line, joined to the first: a glass that is touched
  slate: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 1046,
    slide: 0,
    attack: 0.005,
    sustain: 0.05,
    release: 0.9,
    volume: 0.09,
  },
  roll: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 880,
    slide: 0,
    attack: 0.005,
    sustain: 0.05,
    release: 0.8,
    volume: 0.09,
  },
  // the chalk lifted off a picture that is done
  draughtsman: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 988,
    slide: 0,
    attack: 0.005,
    sustain: 0.05,
    release: 1,
    volume: 0.09,
  },
} as const satisfies Readonly<Record<Heard, Patch>>;

export const PATCHES = {
  ...TOYS,
  ...RIGS,
  place,
  // the same, a little higher and softer: a wheel taken off
  lift: { ...place, frequency: 2700, punch: 0.3, volume: 0.2, noise: 0.2 },
  // a low dull clunk: the train jammed
  locked: {
    ...DEFAULT_PATCH,
    wave: 'triangle',
    frequency: 120,
    slide: -150,
    attack: 0,
    sustain: 0.06,
    release: 0.22,
    punch: 0.6,
    volume: 0.4,
    cutoff: 700,
    noise: 0.35,
  },
  // a soft low knock: it would not go on
  refused: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 210,
    slide: -500,
    attack: 0.002,
    sustain: 0.02,
    release: 0.09,
    punch: 0.4,
    volume: 0.3,
    cutoff: 1500,
  },
  // the chime: a level solved
  solved: bank,
} as const satisfies Readonly<Record<string, Patch>>;

type Name = keyof typeof PATCHES;

export interface SoundOptions {
  /** The page's own AudioContext, so that which one the browser has is the page's to say. */
  context: BaseAudioContext;
  /** Chance for the sounds' small variations: its own source, never the game's. */
  random?: () => number;
  volume?: number;
  muted?: boolean;
}

export class GameSound {
  private readonly audio: Audio;
  /** Which sounds have been made since the last frame, a bit each. */
  private made = 0;

  constructor({ context, random, volume, muted }: SoundOptions) {
    this.audio = new Audio({ context, random, volume, muted });
    for (const [name, patch] of Object.entries(PATCHES)) this.audio.load(name, patch);
  }

  /** A level solved. */
  solved() {
    this.once('solved', 1);
  }

  /** A wheel put on the plate. */
  placed() {
    this.once('place', 2);
  }

  /** A wheel taken off it. */
  lifted() {
    this.once('lift', 4);
  }

  /** The train jammed. */
  locked() {
    this.once('locked', 8);
  }

  /** A wheel that would not go on. */
  refused() {
    this.once('refused', 16);
  }

  /** The level's toy at one of its beats, so many semitones over the sound of its kind. */
  toy(kind: ToyKind, note: number) {
    this.audio.play(kind, { pitch: 2 ** (note / 12) });
  }

  /** The level's rig, in step, at what it is for. */
  rig(kind: Heard) {
    this.audio.play(kind);
  }

  /** A frame has gone by, so each sound may be made again. It makes none itself. */
  frame() {
    this.made = 0;
  }

  /** One of each to a frame: a plate cleared is one sound, not seven on top of one another. */
  private once(name: Name, bit: number) {
    if (this.made & bit) return;
    this.made |= bit;
    this.audio.play(name);
  }

  /** Start the context, on the first gesture: a browser keeps it suspended until one. */
  resume() {
    return this.audio.resume();
  }

  mute(on: boolean) {
    this.audio.mute(on);
  }

  get muted() {
    return this.audio.muted;
  }

  get volume() {
    return this.audio.volume;
  }

  set volume(value: number) {
    this.audio.volume = value;
  }

  /** How many sounds are playing now. */
  get voices() {
    return this.audio.voices;
  }
}

export interface LazySoundOptions {
  /** What the save says now: they go into the sound when it is made. */
  volume: number;
  muted: boolean;
  /** Makes the sound, and so the context: the page's, since which one the browser has is the page's to say. */
  make: (options: { volume: number; muted: boolean }) => GameSound;
}

/** The game's sound, made on the first gesture; before it, every call is a silence and the setting is only kept. */
export class LazySound {
  private sound: GameSound | null = null;
  private muteSetting: boolean;
  private volumeSetting: number;
  private readonly make: LazySoundOptions['make'];

  constructor({ volume, muted, make }: LazySoundOptions) {
    this.volumeSetting = volume;
    this.muteSetting = muted;
    this.make = make;
  }

  /** Whether the context has been made. */
  get awake() {
    return this.sound !== null;
  }

  /** Make the sound, with the setting as it stands, and start it; once, however often it is asked. */
  wake() {
    if (this.sound) return;
    this.sound = this.make({ volume: this.volumeSetting, muted: this.muteSetting });
    void this.sound.resume();
  }

  solved() {
    this.sound?.solved();
  }

  placed() {
    this.sound?.placed();
  }

  lifted() {
    this.sound?.lifted();
  }

  locked() {
    this.sound?.locked();
  }

  refused() {
    this.sound?.refused();
  }

  toy(kind: ToyKind, note: number) {
    this.sound?.toy(kind, note);
  }
  rig(kind: Heard) {
    this.sound?.rig(kind);
  }

  frame() {
    this.sound?.frame();
  }

  mute(on: boolean) {
    this.muteSetting = on;
    this.sound?.mute(on);
  }

  get muted() {
    return this.sound?.muted ?? this.muteSetting;
  }

  get volume() {
    return this.sound?.volume ?? this.volumeSetting;
  }

  get voices() {
    return this.sound?.voices ?? 0;
  }
}
