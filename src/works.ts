/**
 * What the machine round the puzzle is doing: how high its liquid stands, how
 * far its needle has gone, whether its lever is over and its gems lit, and how
 * far round the works behind the glass are. It wakes as the plate comes
 * right, stops where the train locks, and lets out steam at either. It is told how the plate stands and
 * tells the game nothing: only the picture reads it.
 */

/** How the plate stands, as the machine is told it. */
export interface Plate {
  /** The share of the dials that are right, 0 to 1. */
  readonly right: number;
  readonly solved: boolean;
  readonly locked: boolean;
  /** Whether the spring is held, and the machine stands with it. */
  readonly waiting?: boolean;
}

/** Where the needle stands with nothing right, with everything, and in the red, from 0 at one end to 1 at the other. */
export const NEEDLE = { rest: 0.12, right: 0.7, red: 0.94 } as const;
/** Where the red on the gauge begins: the needle is in it where the train is locked, and never else. */
export const RED = 0.84;
/** And the same of the liquid. */
export const LIQUID = { rest: 0.3, right: 0.92 } as const;

/** How stiffly the needle is held to where it should be, and how soon it stops swinging about it. */
const PULL = 60,
  DRAG = 7;
/** How soon each of the rest is most of the way there, in seconds. */
const FILLS = 0.9,
  THROWS = 0.12,
  LIGHTS = 0.35;
/** How far the needle shakes, as a share of its whole swing. */
const TREMBLE = 0.006;
/** How fast the bubbles go with nothing right, and how much faster with everything. */
export const SIMMER = 0.35,
  BOIL = 1.3;

const within = (x: number) => Math.min(1, Math.max(0, x));
const toward = (from: number, to: number, dt: number, soon: number) => to + (from - to) * Math.exp(-dt / soon);

export class Works {
  /** Less motion was asked for: what the machine says is there at once, and nothing in it moves of itself. */
  calm = false;
  /** How far the bubbles have come, in a tube's whole lengths, and how long the machine has run, in seconds. */
  bubbles = 0;
  time = 0;
  liquid: number = LIQUID.rest;
  lever = 0;
  light = 0;
  /** How far round the works behind the glass are, as an angle of the spring's. */
  turned = 0;
  /** How long since steam was let out, in seconds. */
  vented = Infinity;
  /** How long the train has been locked, or has not. */
  private since = 0;
  /** How the plate stood, for what has only now come about: nothing, where another has been opened. */
  private was: 'solved' | 'locked' | 'going' | null = null;
  private at: number = NEEDLE.rest;
  private speed = 0;

  /** Where the needle is seen, from 0 to 1. */
  get needle(): number {
    const shake = this.calm ? 0 : TREMBLE * Math.sin(this.time * 23) * Math.sin(this.time * 7.3);
    return within(this.at + shake);
  }

  /** Whether it has had the time to say how the plate stands: a second since the train last locked, or was freed. */
  get settled(): boolean {
    return this.since > 1;
  }

  /** Another plate has been put before it: how that one stands is not news. */
  opened() {
    this.was = null;
  }

  /** `spring` is how far round the spring is, which is what the works go by. */
  step(dt: number, { right, solved, locked, waiting }: Plate, spring: number) {
    const wanted = locked ? NEEDLE.red : NEEDLE.rest + (NEEDLE.right - NEEDLE.rest) * right,
      full = LIQUID.rest + (LIQUID.right - LIQUID.rest) * right,
      on = solved ? 1 : 0;
    const now = locked ? 'locked' : solved ? 'solved' : 'going';
    this.vented = this.was && now !== this.was && now !== 'going' ? 0 : this.vented + dt;
    this.since = (now === 'locked') === (this.was === 'locked') ? this.since + dt : 0;
    this.was = now;
    if (this.calm) {
      this.at = wanted;
      this.speed = 0;
      this.liquid = full;
      this.lever = this.light = on;
      return;
    }
    this.turned = spring;
    this.time += dt;
    this.bubbles += dt * (locked || waiting ? 0 : SIMMER + (BOIL - SIMMER) * right);
    this.speed += dt * PULL * (wanted - this.at);
    this.speed *= Math.exp(-dt * DRAG);
    const to = this.at + this.speed * dt;
    this.at = within(to);
    // a needle that comes up against the pin at either end has lost its swing
    if (this.at !== to) this.speed = 0;
    this.liquid = toward(this.liquid, full, dt, FILLS);
    this.lever = toward(this.lever, on, dt, THROWS);
    this.light = toward(this.light, on, dt, LIGHTS);
  }
}
