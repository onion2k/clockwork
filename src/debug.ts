/**
 * `window.game`: the game, for tests and for poking at from the console.
 * Everything a test needs to set a scene, play it exactly and read back
 * what happened, so no test waits on a clock or reaches into the game's
 * insides.
 *
 * Time is the test's to keep: `pause` stops the game where it is, and
 * `step` plays it on a frame at a time, exactly, drawing the last. There is
 * no chance in the game, so there is nothing to seed. Anything that changes
 * the game goes through here, and `state`, `events` and `invariants` read it
 * back.
 *
 * The types are shared with the smoke tests, so a test that calls something
 * that is not here does not compile.
 */
import { dayOfMonth, numberOfDay } from './days';
import { isHit } from './halts';
import type { Clues } from './clue';
import type { Gilding } from './gilding';
import type { Hands } from './drag';
import type { Game, Kind, Place, Refused } from './game';
import type { Fetch } from './fetch';
import type { Step } from './hint';
import { checkClues, checkInvariants, checkMachine, checkRig, checkToy } from './invariants';
import type { WorkerState } from './install';
import type { Level, RigPlan, Runner, Size, ToyKind } from './level';
import type { Reading } from './motion';
import type { Rung } from './rungs';
import { chainsOf, isChain, wheelsOf, type Chain, type Part, type Piece, type Tier } from './train';
import type { Rig } from './rig';
import type { Toy } from './toy';
import type { Works } from './works';

declare global {
  interface Window {
    game?: GameApi;
  }
}

export interface GameState {
  /** Game time, in seconds. */
  t: number;
  frame: number;
  paused: boolean;
  level: string;
  /** The wheels on the plate, and the chain where there is one. */
  placed: Part[];
  chain: Chain | null;
  /** How many of each size the tray still has, 1 to 4, and how many chains. */
  left: number[];
  chainLeft: number;
  /** And how many steppers. */
  stepLeft: number;
  spent: number;
  locked: boolean;
  solved: boolean;
  /** Whether the spring is held, on a level that waits to be let go. */
  waiting: boolean;
  /**
   * Of a level whose spring's wheel changes over: whether it is up, or on its way there, whether it is on its way, and
   * how far out the dog is, from 0 at home to 1. False, false and null on every other.
   */
  up: boolean;
  changing: boolean;
  dog: number | null;
  /** What each dial reads, in the level's order. */
  readings: Reading[];
  spring: number;
  wheels: (Part & { angle: number })[];
  /** Each dial, and the wheel under it, which is the level's and is not among those placed. */
  dials: (Part & { angle: number; hand: number; frame: number })[];
  /** The step a hint is showing, or null. */
  shown: Step | null;
}

/** A piece's box on the screen, in CSS pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface LevelState {
  id: string;
  name: string;
  /** The fewest wheels it has been solved with, or null. */
  best: number | null;
}

/** A day's puzzle: as a level is, with the day of the month. */
export interface DayState extends LevelState {
  day: number;
}

/** The sound as the game stands: for a test to read, since what is heard cannot be. */
export interface SoundState {
  /** Whether the context has been made: it is, on the first gesture or `wake`, and not before. */
  awake: boolean;
  /** How many sounds are playing now. */
  voices: number;
  muted: boolean;
  volume: number;
}

/** The page as an app: see `install.ts`. */
export interface AppState {
  worker: WorkerState;
  offered: boolean;
}

/** What the hands have going on, as they stand: see `drag.ts`. */
export interface HandState {
  held: { size: Size; x: number; y: number; tier: Tier; ticks: boolean } | null;
  /** The chain in the hand, and the two wheels it is drawn round, which it goes round if it is let go. */
  heldChain: { x: number; y: number; on: Chain | null } | null;
  /** The hole the wheel in the hand is drawn over, which it goes in if it is let go. */
  over: number | null;
  /** The tier it goes to there, and the wheels it would meet, which are lit. */
  going: Tier | null;
  links: Part[];
  rings: number[];
  armed: Kind | null;
  peek: { hole: number; amount: number } | null;
  said: Refused | null;
}

/** A thing in the row of a rig that has to stop: how far it is past the stroke, in things, and how long each mark on it is, by the same measure, which for a clean one is nought. */
export interface Halted {
  past: number;
  marks: number[];
  /** Whether it is a duck’s, and she was not clear of what went by. */
  hit: boolean;
}

/** What the level's rig is doing. */
export interface RigState {
  kind: RigPlan['kind'] | null;
  lamps: number;
  cakes: { gone: number; hands: number; topped: number; loose: number } | null;
  trains: { red: number; blue: number; stopped: number } | null;
  stage: { a: number; b: number; red: number; blue: number; jolt: number } | null;
  trio: {
    a: number;
    b: [number, number];
    inStep: [boolean, boolean];
    made: [number, number];
  } | null;
  halt: { strokes: number; gone: number; up: number; inStep: boolean; things: Halted[] } | null;
  drawing: { gone: number; done: number; lifted: number; off: number[]; marks: number[]; over: number[] } | null;
  draughtsman: { gone: number; blue: number; done: number; felt: number; off: number; marks: number } | null;
  /** Two rows that take turns, as goats do at a bridge: how many of each have come to the middle of it, whether one is on it, and how long ago two fell in, or null. */
  bridge: { rows: { gone: number; on: boolean }[]; fell: number | null; inStep: boolean; well: boolean } | null;
  /** Whoever runs out and home: who, where what they are out for is, and how far they are sat down and how far stuck. How far out they are is the game's to say (`GameState.dog`). */
  fetch: { who: Runner; stick: Fetch['stick']; sat: number; stuck: number } | null;
}

export interface GameApi {
  readonly version: 1;
  /** Booted, and the frame loop running. */
  readonly ready: boolean;
  /** How long the boot took, from the page's start to ready, in milliseconds; 0 until it has. */
  readonly bootMs: number;

  pause(): void;
  resume(): void;
  /** Play `frames` frames of 1/60 s exactly, and draw the last. */
  step(frames?: number): void;

  state(): GameState;
  levels(): LevelState[];
  /** The days that are shown, newest first, which are not among the levels. */
  days(): DayState[];
  /** The number of the day the page is at, from the first day there was; given one, the page is at that, as if the clock had gone to it. */
  day(n?: number): number;
  /** Every answer to a level, the open one's unless another is named. */
  answers(id?: string): Piece[][];
  /** What has happened since this was last asked, a line each: "placed 1 0 2". */
  events(): string[];
  /** The rules that must always hold, broken; empty when all is well. */
  invariants(): string[];
  /** What the machine round the puzzle says: its needle, its liquid, its lever and its light from 0 to 1, and how long since it let out steam. */
  machine(): { needle: number; liquid: number; lever: number; light: number; vented: number };

  /** The level's toy: what it is, how far each dial has taken it, and its light from 0 to 1, down its shafts and in its lamps. */
  toy(): { kind: ToyKind | null; turned: number[]; shafts: number; lamps: number };
  /**
   * The level's rig: which it is, or null; its lamps from 0 to 1; how many cakes have gone by and how many hands, how many
   * of the cakes on the belt have a cherry and how many cherries are loose; and where the two trains are, and at which
   * crossing the blue one is stopped, or -1; and on a stage how many beats each of the two has gone through, how far
   * through its part each is seen to be, and how hard one has just been knocked; and of three who keep time how many beats
   * the spring's and each of the others have gone through, whether each of those is in time, and what each did last, which is
   * 1 for a beat in time, -1 for one that was not and 0 for nothing yet; and of what has to stop how many
   * strokes it has made, how many things have gone by, how high the stroke is, and what is in that row; and of a drawing how far what is drawn on
   * has gone, how much of the one that stays is made, how far the sponge is lifted, and of each crank how far its chalk is
   * off what is painted and how many marks there are of it to be seen, and which of a bed of sand's stones, by their places
   * in its garden, a rake has been all the way up on since the train was changed; and of a draughtsman how many times round each of its
   * cams has gone, how much of the picture is made, how far the felt has got, and the same of its one chalk.
   */
  rig(): RigState;
  /** The box the toy or the rig fills on the screen, all of it that is on the plate; null where the level has neither. */
  toyBox(): Box | null;
  /**
   * How bright the arrow round each last wheel is, from 0 to 1, and the spring's; and of the wheels joined to them, by
   * hole, how bright each one's is and how fast it is asked to go.
   */
  clues(): { each: number[]; spring: number; joined: Record<number, { bright: number; asked: number }> };
  /** How fast the arrow round each last wheel says to go, for the spring's one, and backwards where that is under nothing. */
  goals(): number[];
  /** What is known to be right on the plate, and how brightly each of it is lit, from 0 to 1. */
  gold(): { piece: Piece; bright: number }[];
  /** What is looked at, where a level's drawing is beside its plate. */
  gaze(): GazeState;
  /** How far round the eye is to the right and down toward the foot of the plate, in radians; and put there, until time goes on. */
  turned(): { side: number; up: number };
  turnTo(side: number, up: number): void;

  /** As `Game` has them: the level opened, a wheel placed, lifted or moved, and why not where it was not. */
  open(id: string): boolean;
  place(piece: Piece): Refused | null;
  lift(hole: number, tier: Tier): Refused | null;
  /** The chain taken off, and put round another two wheels. */
  unchain(): Refused | null;
  moveChain(to: Chain): Refused | null;
  move(from: Place, to: Place): Refused | null;
  undo(): boolean;
  restart(): boolean;
  hint(): Step | null;
  /** Hint as its button has it: what is right turns gold first, which it is true for, and the step is shown when it is asked again. */
  ask(): boolean;
  /** The spring of a level that waits let go; false where it could not be. */
  run(): boolean;
  /** The spring's wheel changed over, as a tap on it does; false where it could not be. */
  swap(): boolean;
  /** The stepper in this hole turned to the other half of the beat, as a tap on it does; false where it could not be. */
  face(hole: number): boolean;

  /** The save written now, and what it is. */
  save(): string;
  /** The sound as it stands. */
  sound(): SoundState;
  /** The sound turned off or on, as the `m` key does, and the save written. */
  mute(on: boolean): void;
  /** Stands in for the first gesture, which the API drives none of: makes the context, once. */
  wake(): void;

  /**
   * Where the middle of a hole is on the screen, in CSS pixels, or of the line between two wheels; null for a hole
   * that is not there.
   */
  where(target: number | Chain): { x: number; y: number } | null;
  /** The middle of a run of the chain that is on the plate, which is where a finger takes it; null with none on. */
  onChain(): { x: number; y: number } | null;
  hand(): HandState;
  /** The boxes the plate and the tray fill on the screen. */
  extent(): { plate: Box; tray: Box; easel: Box | null };
  /**
   * The middle of this size's cell in the tray, or the chain's, in CSS pixels, or of the outline of the wheel that is
   * missing; null where there is none.
   */
  inTray(kind: Kind | 'lost'): { x: number; y: number } | null;
  /**
   * What drawing a frame of the scene as it stands costs, in milliseconds, once the GPU has been kept drawing for
   * `warm` of them: a quarter of a second unless told otherwise, which is what one that sat idle while the page
   * booted needs. A test that measures scene after scene may ask for less after the first.
   */
  measureFrame(warm?: number): Promise<number>;
  /** The page as an app: where its worker has got to, and whether the browser offers to install it. */
  app(): AppState;
  /** What is being drawn, and what a slower machine has given up. */
  rung(): Rung;
  /** Tells the ladder of a frame that took the GPU this long, and was shown as long after the last, as a slow machine's would. */
  slow(ms: number): void;
}

/** How far the eye is over to the easel, from 0 to 1, whether that is where it is going or is, and whether the two are seen together. */
export interface GazeState {
  over: number;
  away: boolean;
  both: boolean;
  /** Whether the plate can be taken hold of. */
  there: boolean;
}

/** What the page gives the API that is not the game's: time, the screen and the renderer. */
export interface DebugHost {
  game: Game;
  day(n?: number): number;
  ready(): boolean;
  bootMs(): number;
  paused(): boolean;
  setPaused(paused: boolean): void;
  /** Play one frame of `dt`, without drawing. */
  simulate(dt: number): void;
  draw(dt: number): void;
  frame(): number;
  where(target: number | Chain): { x: number; y: number } | null;
  onChain(): { x: number; y: number } | null;
  hand(): Hands;
  extent(): { plate: Box; tray: Box; easel: Box | null };
  inTray(kind: Kind | 'lost'): { x: number; y: number } | null;
  measureFrame(warm?: number): Promise<number>;
  sound(): SoundState;
  mute(on: boolean): void;
  wake(): void;
  app(): AppState;
  machine(): Works;
  toy(): Toy;
  rig(): Rig;
  toyBox(): Box | null;
  clues(): Clues;
  gilding(): Gilding;
  gaze(): GazeState;
  turned(): { side: number; up: number };
  turnTo(side: number, up: number): void;
  rung(): Rung;
  slow(ms: number): void;
  events: string[];
}

export function createApi(host: DebugHost): GameApi {
  const { game } = host;
  const wheel = ({ hole, tier, size, ticks, faces }: Part): Part =>
    ticks ? { hole, tier, size, ticks, ...(faces !== undefined && { faces }) } : { hole, tier, size };
  const link = ({ tier, from, to }: Chain): Chain => ({ tier, from, to });
  const copy = (piece: Piece): Piece => (isChain(piece) ? link(piece) : wheel(piece));
  const levelState = ({ id, name }: Level): LevelState => ({
    id,
    name,
    best: game.progress.save.solved[id] ?? (null as number | null),
  });
  return {
    version: 1,
    get ready() {
      return host.ready();
    },
    get bootMs() {
      return host.bootMs();
    },
    pause: () => host.setPaused(true),
    resume: () => host.setPaused(false),
    step(frames = 1) {
      for (let f = 0; f < frames; f++) host.simulate(1 / 60);
      host.draw(1 / 60);
    },

    state() {
      const { motion } = game;
      const placed = wheelsOf(game.placed),
        [chain] = chainsOf(game.placed) as [Chain?];
      return {
        t: game.t,
        frame: host.frame(),
        paused: host.paused(),
        level: game.level.id,
        placed: placed.map(wheel),
        chain: chain ? link(chain) : null,
        left: [1, 2, 3, 4].map((s) => game.left(s as Size)),
        chainLeft: game.left('chain'),
        stepLeft: game.left('step'),
        spent: game.spent,
        locked: game.locked,
        solved: game.solved,
        waiting: game.waiting,
        up: game.up,
        changing: motion.changing,
        dog: game.shuttle?.at ?? null,
        readings: game.level.dials.map((_, i) => game.reading(i)),
        spring: motion.spring,
        wheels: placed.map((p) => ({ ...wheel(p), angle: motion.angle(p.hole, p.tier) })),
        dials: game.level.dials.map((d, i) => {
          const { hand, frame } = motion.dials[i];
          return { ...wheel(d), angle: motion.angle(d.hole, d.tier), hand, frame };
        }),
        shown: game.shown && { do: game.shown.do, part: copy(game.shown.part) },
      };
    },
    levels: () => game.levels.map(levelState),
    days: () => game.days.map((level) => ({ ...levelState(level), day: dayOfMonth(numberOfDay(level.id)!) })),
    day: (n) => host.day(n),
    answers: (id) => (game.answers[id ?? game.level.id] ?? []).map((a) => a.map(copy)),
    events: () => host.events.splice(0),
    invariants: () => [
      ...checkInvariants(game),
      ...checkMachine(host.machine(), game),
      ...checkToy(host.toy(), game),
      ...checkRig(host.rig(), game),
      ...checkClues(host.clues(), game.level),
    ],
    machine() {
      const { needle, liquid, lever, light, vented } = host.machine();
      return { needle, liquid, lever, light, vented };
    },
    toy() {
      const { kind, turned, shafts, lamps } = host.toy();
      return { kind, turned: [...turned], shafts, lamps };
    },
    rig() {
      const { kind, cakes, trains, stage, halt, trio, drawing, draughtsman, bridge, fetch, lamps } = host.rig();
      return {
        kind,
        lamps,
        cakes: cakes && {
          gone: cakes.gone,
          hands: cakes.hands,
          topped: cakes.cakes.filter((c) => c.live && c.topped).length,
          loose: cakes.loose.filter((c) => c.live).length,
        },
        trains: trains && { red: trains.red, blue: trains.blue, stopped: trains.stopped },
        stage: stage && { a: stage.a, b: stage.b, red: stage.act.red, blue: stage.act.blue, jolt: stage.jolt },
        trio: trio && { a: trio.a, b: [...trio.b], inStep: [...trio.inStep], made: [...trio.made] },
        halt: halt && {
          strokes: halt.a,
          gone: halt.b,
          up: halt.up,
          inStep: halt.inStep,
          things: halt.things
            .filter(({ live, fell }) => live && !fell)
            .sort((a, b) => a.past - b.past)
            .map((thing) => ({
              past: thing.past,
              marks: thing.mark.slice(0, thing.marks).map(({ from, to }) => to - from),
              hit: halt.plan.kind === 'ducks' && isHit(thing),
            })),
        },
        drawing: drawing && {
          gone: drawing.gone,
          done: drawing.done,
          lifted: drawing.lifted,
          off: drawing.cranks.map((crank) => crank.off(drawing.at)),
          marks: drawing.cranks.map((crank) => crank.marks.ends.filter((_, i) => drawing.bright(crank, i) > 0).length),
          over: drawing.over.flatMap((on, i) => (on ? [i] : [])),
        },
        draughtsman: draughtsman && {
          gone: draughtsman.gone,
          blue: draughtsman.blue,
          done: draughtsman.done,
          felt: draughtsman.felt,
          off: draughtsman.off,
          marks: draughtsman.marks.ends.filter((_, i) => draughtsman.bright(i) > 0).length,
        },
        fetch: fetch && { who: fetch.who, stick: fetch.stick, sat: fetch.sat, stuck: fetch.stuck },
        bridge: bridge && {
          rows: bridge.rows.map(({ gone, isOn }) => ({ gone, on: isOn })),
          fell: bridge.fell.since < Infinity ? bridge.fell.since : null,
          inStep: bridge.inStep,
          well: bridge.well,
        },
      };
    },
    toyBox: () => host.toyBox(),
    clues: () => {
      const { each, spring, joined, asked } = host.clues();
      return {
        each: each.slice(0, game.level.dials.length),
        spring,
        joined: Object.fromEntries(
          joined.flatMap((bright, hole) => (bright ? [[hole, { bright, asked: asked[hole] }]] : [])),
        ),
      };
    },
    goals: () => host.clues().goals.slice(0, game.level.dials.length),
    gold: () => game.gold.map((piece) => ({ piece: copy(piece), bright: host.gilding().of(piece) })),
    gaze: () => host.gaze(),
    turned: () => host.turned(),
    turnTo: (side, up) => host.turnTo(side, up),

    open: (id) => game.open(id),
    place: (part) => game.place(part),
    lift: (hole, tier) => game.lift(hole, tier),
    unchain: () => game.unchain(),
    moveChain: (to) => game.moveChain(to),
    move: (from, to) => game.move(from, to),
    undo: () => game.undo(),
    restart: () => game.restart(),
    hint: () => game.hint(),
    ask: () => game.ask(),
    run: () => game.run(),
    swap: () => game.swap(),
    face: (hole) => game.face(hole),

    save() {
      game.persist();
      return JSON.stringify(game.progress.save);
    },

    sound: () => host.sound(),
    mute: (on) => host.mute(on),
    wake: () => host.wake(),

    where: (target) => host.where(target),
    onChain: () => host.onChain(),
    hand() {
      const { held, heldChain, over, going, links, rings, armed, peek, said } = host.hand();
      return {
        held: held && { ...held },
        heldChain: heldChain && { ...heldChain },
        over,
        going,
        links: links.map((p) => ({ ...p })),
        rings: [...rings],
        armed,
        peek: peek && { ...peek },
        said,
      };
    },
    inTray: (kind) => host.inTray(kind),
    extent: () => host.extent(),
    measureFrame: (warm) => host.measureFrame(warm),
    app: () => host.app(),
    rung: () => ({ ...host.rung() }),
    slow: (ms) => host.slow(ms),
  };
}
