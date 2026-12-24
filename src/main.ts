/**
 * The page: the plate drawn, and the sound. Everything that happens to the
 * plate happens in `game.ts`; this turns what it says into sound, hands the
 * scene a picture of it each frame, and draws that on the game path of
 * artshape-render. It makes the sound's context on the first gesture. There
 * is no game logic here.
 *
 * There is nothing on the page to press yet: the game is worked through
 * `window.game`.
 */
import { FULL_ECONOMY, GameRenderer } from 'artshape-render/game/renderer';
import { createContext } from 'artshape-render/gpu/context';
import { createApi } from './debug';
import { reliefs } from './finishes';
import { frameCost } from './frame-cost';
import { Game, type GameEvents } from './game';
import type { Size } from './level';
import { light } from './lighting';
import { PlateScene, type Picture } from './picture';
import { Progress } from './progress';
import { seeded } from './random';
import { Ladder } from './rungs';
import { GameSound, LazySound } from './sound';
import type { Tier } from './train';
import { eyeFor, holeAt, seenAt, type Eye } from './view';

/** What the renderer is sized for: two lamps, and next to no effects or particles. */
const LIGHT_CAPACITY = 2,
  EFFECT_CAPACITY = 4,
  PARTICLE_CAPACITY = 16,
  MM_PER_UNIT = 1;
/** How many of the game's events the test API keeps, before the oldest go. */
const EVENTS_KEPT = 500;
/** How many frames go by between one asked how long the GPU took over it and the next. */
const ASK_EVERY = 10;
/** The longest a frame counts as, in seconds: a tab come back to does not leap. */
const LONGEST_FRAME = 0.1;

const canvas = document.getElementById('view') as HTMLCanvasElement;
const boot = document.getElementById('boot')!;
const bootMsg = document.getElementById('bootMsg')!;

main().catch((err: unknown) => {
  // a browser without WebGPU has no `navigator.gpu` at all, which the types do not say
  bootMsg.textContent = (navigator as { gpu?: GPU }).gpu
    ? 'The game could not start in this browser.'
    : 'This game needs WebGPU, which this browser does not have.';
  console.error(err);
});

async function main() {
  // ---- the renderer ----

  const ctx = await createContext(canvas);
  const renderer = new GameRenderer(ctx, LIGHT_CAPACITY, EFFECT_CAPACITY, PARTICLE_CAPACITY, MM_PER_UNIT);
  light(ctx, renderer);
  // the working of the metals is the same every time: its chance is its own, and none of the game's
  renderer.setRelief(reliefs(seeded(7)));
  const scene = new PlateScene();
  renderer.setDynamic(scene.dynamic());

  // ---- the game, and what it says has happened ----

  const progress = new Progress();
  /** What has happened, a line each, for the test API. */
  const eventLog: string[] = [];
  const log = (line: string) => {
    eventLog.push(line);
    if (eventLog.length > EVENTS_KEPT) eventLog.splice(0, eventLog.length - EVENTS_KEPT);
  };
  // The context is not made at boot: it costs about a tenth of a second and is silent until a gesture anyway, so it
  // is made when the user first acts, and the boot gate measures the page without it. Until then the sound is a
  // silence that keeps the save's mute and volume for when it is made. The page makes the context, because which one
  // the browser has (Safari's older ones only a webkitAudioContext) is the page's to say.
  const sound = new LazySound({
    volume: progress.save.volume,
    muted: progress.save.muted,
    make: (options) => new GameSound({ context: new AudioContext(), ...options }),
  });
  const events: GameEvents = {
    opened(id) {
      log(`opened ${id}`);
      renderer.setStatic(scene.still(game.level));
    },
    placed(part) {
      log(`placed ${part.hole} ${part.tier} ${part.size}`);
      sound.placed();
      log('sound place');
    },
    lifted: (part) => log(`lifted ${part.hole} ${part.tier} ${part.size}`),
    refused: (why) => log(`refused ${why}`),
    locked: () => log('locked'),
    freed: () => log('freed'),
    solved(id, spent, best) {
      log(`solved ${id} ${spent}${best ? ' best' : ''}`);
      sound.solved();
      log('sound solve');
    },
  };
  const game = new Game(progress, events);
  renderer.setStatic(scene.still(game.level));

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  game.calm = still.matches;
  still.addEventListener('change', () => {
    game.calm = still.matches;
  });

  // a browser starts the context only on a gesture, so the first key or click makes it; until then a sound is silent
  const wake = () => sound.wake();
  addEventListener('keydown', wake, { once: true });
  addEventListener('pointerdown', wake, { once: true });
  const setMuted = (on: boolean) => {
    sound.mute(on);
    progress.setMuted(on);
  };
  addEventListener('keydown', (e) => {
    if (!e.repeat && e.key.toLowerCase() === 'm') setMuted(!sound.muted);
  });

  // ---- the camera ----

  let width = 1,
    height = 1;
  let eye: Eye = eyeFor(width, height);
  /** What a slower machine has given up. */
  const ladder = new Ladder();
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, ladder.rung.scale);
    renderer.economy = { ...FULL_ECONOMY, occlusion: ladder.rung.occlusion };
    width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    canvas.width = width;
    canvas.height = height;
    renderer.resize(width, height);
    eye = eyeFor(width, height);
    Object.assign(renderer.camera, {
      position: eye.position,
      target: eye.target,
      fov: eye.fov,
      aspect: eye.aspect,
      near: 40,
      far: 1500,
    });
    renderer.camera.update();
  };
  addEventListener('resize', resize);
  resize();

  // ---- the picture of the game ----

  // one picture, written into each frame: nothing in it is made again while a level is open
  const wheels = Array.from({ length: 18 }, (): { hole: number; tier: Tier; size: Size; angle: number } => ({
    hole: 0,
    tier: 0,
    size: 1,
    angle: 0,
  }));
  const drawn: typeof wheels = [];
  const left = [0, 0, 0, 0];
  const picture: { -readonly [K in keyof Picture]: Picture[K] } = {
    level: game.level,
    wheels: drawn,
    spring: 0,
    dials: game.motion.dials,
    held: null,
    rings: [],
    hint: null,
    peek: null,
    left,
    used: 0,
    shake: 0,
  };

  function upload() {
    const { motion, placed } = game;
    drawn.length = 0;
    for (let i = 0; i < placed.length; i++) {
      const wheel = wheels[i];
      wheel.hole = placed[i].hole;
      wheel.tier = placed[i].tier;
      wheel.size = placed[i].size;
      wheel.angle = motion.angle(wheel.hole, wheel.tier);
      drawn.push(wheel);
    }
    for (let size = 1; size <= 4; size++) left[size - 1] = game.left(size as Size);
    picture.level = game.level;
    picture.spring = motion.spring;
    picture.dials = motion.dials;
    picture.hint = game.shown?.part ?? null;
    picture.used = game.spent;
    picture.shake = motion.shake;
    scene.write(picture, eye);
    for (let i = 0; i < scene.pools.length; i++) {
      const pool = scene.pools[i];
      renderer.move(i, pool.matrices, pool.count);
    }
  }

  const render = (view: GPUTextureView, dt: number) => {
    upload();
    return renderer.frame(view, 'redraw', dt);
  };

  /** Whether a frame is being measured: the frame loop stands still while one is. */
  let measuring = false;

  /**
   * What a frame of the scene as it stands costs, drawn to a texture of our own rather than the canvas, so no wait
   * to be shown is counted. The frame loop draws nothing meanwhile: its frame, sixty times a second, fell in one
   * sample in three and read as a frame taking twice as long.
   */
  async function measureFrame(warm?: number): Promise<number> {
    const target = ctx.device.createTexture({
      label: 'measuring target',
      size: [width, height],
      format: ctx.format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const view = target.createView();
    measuring = true;
    try {
      return await frameCost(
        () => render(view, 1 / 60),
        () => ctx.device.queue.onSubmittedWorkDone(),
        warm,
      );
    } finally {
      measuring = false;
      target.destroy();
    }
  }

  // ---- each frame ----

  let frames = 0;
  function simulate(dt: number) {
    frames++;
    game.step(dt);
    // after the game, so that a game that is not stepping has no music
    sound.step(dt);
  }
  const draw = (dt: number) => {
    render(ctx.context.getCurrentTexture().createView(), dt);
  };

  // a frame is drawn, what it asked to be compiled is waited for, and another drawn: the surfaces are never seen
  // half made
  await renderer.ready;
  draw(0);
  await renderer.prepare();
  draw(0);
  boot.classList.add('gone');

  // ---- the test API, and the frame loop ----

  // ?paused=1 starts the game stopped where it was built, so a test sees the same plate every run: no frame of its
  // own has run, and every one after is the test's, of a length it chose
  let paused = new URLSearchParams(location.search).has('paused');
  let ready = false;
  let bootMs = 0;
  window.game = createApi({
    game,
    ready: () => ready,
    bootMs: () => bootMs,
    paused: () => paused,
    setPaused: (p) => {
      paused = p;
    },
    simulate,
    draw,
    frame: () => frames,
    where(hole) {
      if (!game.level.holes[hole]) return null;
      const [x, y] = holeAt(game.level, hole);
      const [u, v] = seenAt(eye, x, y);
      const box = canvas.getBoundingClientRect();
      return { x: box.left + u * box.width, y: box.top + v * box.height };
    },
    measureFrame,
    wake,
    sound: () => ({
      awake: sound.awake,
      voices: sound.voices,
      muted: sound.muted,
      volume: sound.volume,
      beat: sound.beat,
    }),
    mute: setMuted,
    rung: () => ladder.rung,
    slow(ms) {
      if (ladder.took(ms)) resize();
    },
    events: eventLog,
  });

  /** How long the GPU takes over the frame just drawn, now and then, and a rung given up where it is too long. */
  let asking = false,
    sinceAsked = 0;
  const askGpu = () => {
    if (asking || ++sinceAsked < ASK_EVERY) return;
    asking = true;
    sinceAsked = 0;
    const from = performance.now();
    void ctx.device.queue.onSubmittedWorkDone().then(() => {
      asking = false;
      if (ladder.took(performance.now() - from)) resize();
    });
  };

  let last = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // a frame's own timestamp can come before the moment the loop was set up, and the music refuses time that runs back
    const dt = Math.min(Math.max((now - last) / 1000, 0), LONGEST_FRAME);
    last = now;
    if (measuring) return;
    if (paused) {
      draw(0);
      return;
    }
    simulate(dt);
    draw(dt);
    askGpu();
  };
  ready = true;
  bootMs = performance.now();
  requestAnimationFrame(frame);
}
