/**
 * The sound is a package of its own, artshape-sound, which knows nothing of
 * gears or plates: a patch is a handful of numbers, and what the game hears is
 * whichever it asks for by name. This is the game's side of it: the game's six
 * sounds, and when each is made. There is no music. Everything in the game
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
import { TEETH } from './phase';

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

export const PATCHES = {
  place,
  // the same, a little higher and softer: a wheel taken off
  lift: { ...place, frequency: 2700, punch: 0.3, volume: 0.2, noise: 0.2 },
  // a tooth of the spring going by: very quiet, since it is heard for as long as the game is
  tick: {
    ...DEFAULT_PATCH,
    wave: 'sine',
    frequency: 3200,
    slide: -20000,
    attack: 0,
    sustain: 0.002,
    release: 0.014,
    punch: 0.3,
    volume: 0.06,
    noise: 0.2,
  },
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

/** How far the spring turns, in radians, for one of its teeth to go by. */
export const TOOTH = (Math.PI * 2) / TEETH;

/** The two pitches the tick takes by turns. */
const TICKS = [{ pitch: 1 }, { pitch: 0.84 }] as const;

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
  /** Which of the spring's teeth was last by; null until it has been told of. */
  private tooth: number | null = null;
  /** How many ticks there have been. */
  ticks = 0;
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

  /**
   * The spring stands at this angle, told once a frame: a tick as each tooth goes by. It goes clockwise, so its
   * teeth go down one at a time; a spring that stands makes none, and nor does a leap, which is more than one.
   */
  turn(spring: number) {
    this.made = 0;
    const tooth = Math.ceil(spring / TOOTH);
    if (this.tooth !== null && this.tooth - tooth === 1) this.audio.play('tick', TICKS[this.ticks++ % 2]);
    this.tooth = tooth;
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

  turn(spring: number) {
    this.sound?.turn(spring);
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

  get ticks() {
    return this.sound?.ticks ?? 0;
  }
}
