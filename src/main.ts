/**
 * The page: the plate drawn, the pointers handed to the hands, the buttons
 * and keys to the game, and the sound. Everything that happens to the plate
 * happens in `game.ts`; this turns what it says into sound and words, hands
 * the scene a picture of it each frame, and draws that on the game path of
 * artshape-render. It makes the sound's context on the first gesture. There
 * is no game logic here.
 */
import { arrivals } from './arrival';
import { FULL_ECONOMY, GameRenderer } from 'artshape-render/game/renderer';
import { createContext } from 'artshape-render/gpu/context';
import { dayOf, dayOfMonth, daysAt, numberOfDay, readDays, type DaysFile } from './days';
import daysFile from './days/days.json';
import { createApi } from './debug';
import { Hands } from './drag';
import { reliefs } from './finishes';
import { frameCost } from './frame-cost';
import { Clues } from './clue';
import { whereDog } from './fetch';
import { Gilding } from './gilding';
import { Gaze } from './gaze';
import { Orbit } from './orbit';
import { Little } from './little';
import { Facing } from './facing';
import { CONTENT, Game, type GameEvents } from './game';
import { InstallOffer, registerWorker, type WorkerState } from './install';
import { PARTS, placing } from './levels';
import { guideOf, onEasel, type Size } from './level';
import { light } from './lighting';
import { Page, type PageState } from './page';
import { MOST_HOLES, PlateScene, type DrawnChain, type Picture } from './picture';
import { Progress } from './progress';
import { seeded } from './random';
import { Rig } from './rig';
import { Ladder } from './rungs';
import { reach, seat } from './seat';
import { GameSound, heardOf, LazySound } from './sound';
import { stand } from './stand';
import { air, FLOATS, MOST } from './steam';
import { chainsOf, isChain, runs, type Chain, type Part, type Piece, type Tier } from './train';
import { planTray } from './tray';
import {
  PLATE,
  TIER_Z,
  TRAY,
  across,
  between,
  EASEL,
  eyeFor,
  eyesFor,
  holeAt,
  leaned,
  seenAt,
  slid,
  UNIT,
  type Eye,
  type Eyes,
} from './view';
import { Toy } from './toy';
import { words } from './words';
import { Works } from './works';

/** What the renderer is sized for: two lamps, and next to no effects or particles. */
const LIGHT_CAPACITY = 4,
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

// listened for before anything is waited for, since a browser can offer while the game is still being made
const offer = new InstallOffer(window);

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
  const lightWell = light(ctx, renderer);
  // the working of the metals is the same every time: its chance is its own, and none of the game's
  renderer.setRelief(reliefs(seeded(7)));
  const scene = new PlateScene();

  // ---- the game, and what it says has happened ----

  // levels that are being tried, which are not the game's and are not fetched with it: only this address asks for them
  const tried =
      new URLSearchParams(location.search).get('trial') === 'shift' ? (await import('./trial')).trial() : null,
    parts = tried?.parts ?? PARTS,
    placeOf = tried?.placeOf ?? placing(PARTS),
    progress = new Progress(tried?.store);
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
  const piece = (p: Piece) => (isChain(p) ? `chain ${p.tier} ${p.from} ${p.to}` : `${p.hole} ${p.tier} ${p.size}`);
  const events: GameEvents = {
    opened(id) {
      log(`opened ${id}`);
      laid();
      look();
      works.opened();
    },
    placed(part) {
      log(`placed ${piece(part)}`);
      sound.placed();
      log('sound place');
    },
    lifted(part) {
      log(`lifted ${piece(part)}`);
      sound.lifted();
      log('sound lift');
    },
    refused(why) {
      log(`refused ${why}`);
      sound.refused();
      log('sound refuse');
    },
    locked() {
      log('locked');
      sound.locked();
      log('sound lock');
    },
    faced(hole) {
      log(`faced ${hole}`);
      facing.faced(hole, game.motion.angle(hole, 1));
      // it is dropped on its axle again, as any wheel is
      sound.placed();
      log('sound place');
    },
    freed: () => log('freed'),
    turned(up) {
      log(`turned ${up ? 'up' : 'down'}`);
      clues.turned(game.half.dials);
    },
    ran: () => log('ran'),
    ended: (right) => log(`ended ${right}`),
    solved(id, spent, best) {
      log(`solved ${id} ${spent}${best ? ' best' : ''}`);
      sound.solved();
      log('sound solve');
    },
  };
  // ---- the days, which this alone reads the clock for ----

  const store = readDays(daysFile as unknown as DaysFile);
  /** How many days on from the clock the page is: none, but where a test has said what day it is. */
  let shift = 0;
  const clock = () => Math.max(0, dayOf(new Date()) + shift);
  let today = clock();
  const game = new Game(progress, events, tried?.content ?? { ...CONTENT, days: daysAt(store, today) });
  /** The days of the date it now is put in, where that has changed. */
  const turnOver = () => {
    // what is tried has no days
    if (!tried && clock() !== today) game.setDays(daysAt(store, (today = clock())));
  };
  const works = new Works(),
    toy = new Toy(),
    rig = new Rig(),
    gaze = new Gaze(),
    orbit = new Orbit(),
    clues = new Clues(),
    gilding = new Gilding(),
    facing = new Facing(MOST_HOLES),
    right: boolean[] = [];
  /** What the open level is numbered over the plate. */
  let figure = 1;
  /** The open level laid out: what of it stands still, and what moves, which is another toy's with every level, or a rig's. */
  function laid() {
    // a plate is dressed the more the further on in its own part it is. A day's is numbered by the day of
    // the month, and dressed as the last level of a part is
    const day = numberOfDay(game.level.id),
      { number, of } = day === null ? placeOf(game.level) : { number: dayOfMonth(day), of: dayOfMonth(day) };
    figure = number;
    renderer.setStatic(scene.still(game.level, number, of));
    renderer.setDynamic(scene.dynamic());
    toy.opened(game.level);
    rig.opened(game.level);
    clues.opened(
      game.level.dials.map((d) => d.hole),
      guideOf(game.level),
      game.level.waits,
    );
    clues.wants(game.half.dials);
    gilding.opened(game.gold);
    facing.opened();
    right.length = game.level.dials.length;
    gaze.opened(onEasel(game.level));
  }
  laid();
  /** Where the dog is, on a level that has one: one thing, written over each frame. */
  const dog = { at: 0, up: false, lift: 0, changing: false };
  const inAir = new Float32Array(MOST * FLOATS);

  const hands = new Hands(game);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => {
    game.calm = hands.calm = works.calm = toy.calm = rig.calm = gaze.calm = orbit.calm = still.matches;
  };
  calm();
  still.addEventListener('change', calm);

  // a browser starts the context only on a gesture, so the first key or click makes it; until then a sound is silent
  const wake = () => sound.wake();
  addEventListener('keydown', wake, { once: true });
  addEventListener('pointerdown', wake, { once: true });
  const setMuted = (on: boolean) => {
    sound.mute(on);
    progress.setMuted(on);
  };

  // ---- the pointers ----

  /** The pointers this page has told the hands are down. */
  const down = new Set<number>();
  /** Where on the canvas a pointer is, in CSS pixels. */
  const at = (e: PointerEvent): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const cancel = () => {
    down.clear();
    hands.cancel();
  };
  // ---- the buttons, the words and the list round the plate ----

  const openList = () => {
    // nothing is dragged under the list
    cancel();
    game.hush();
    turnOver();
    page.list(
      game.marks(),
      parts.map(({ name, chapters }) => ({
        name,
        chapters: chapters.map((c) => ({ name: c.name, levels: c.levels.length })),
      })),
      game.level.id,
      game.dayMarks().map((mark) => ({ ...mark, day: dayOfMonth(numberOfDay(mark.id)!) })),
    );
  };
  /** What is done to the plate is seen done. */
  const toPlate =
    (does: () => void): (() => void) =>
    () => {
      gaze.back();
      does();
    };
  const hint = toPlate(() => void game.hint()),
    undo = toPlate(() => void game.undo());
  const page = new Page({
    levels: openList,
    hint,
    undo,
    clear: toPlate(() => void game.restart()),
    easel: () => {
      // nothing is carried over to it
      cancel();
      gaze.turn();
    },
    next: () => {
      if (!game.next()) openList();
    },
    run: toPlate(() => void game.run()),
    choose: (id) => game.open(id),
    mute: () => {
      game.hush();
      setMuted(!sound.muted);
    },
    install: () => offer.take(),
  });
  // one of these too, written into each frame
  const round: PageState = {
    number: 1,
    name: '',
    line: '',
    canUndo: false,
    canClear: false,
    canHint: true,
    next: false,
    run: false,
    canRun: false,
    won: false,
    muted: sound.muted,
    installable: false,
    easel: false,
    draws: true,
    away: false,
    over: false,
  };
  const present = () => {
    round.number = figure;
    round.name = game.level.name;
    round.line = words(game, hands.going, rig.drawing?.over.includes(true));
    round.canUndo = game.undoDepth > 0;
    // whatever is on it, a chain or a wheel that ticks as well, neither of which is counted as spent
    round.canClear = game.placed.length > 0;
    round.canHint = !game.solved;
    round.next = game.onward;
    round.run = game.level.waits && !game.solved;
    round.canRun = game.waiting && game.placed.length > 0;
    round.won = game.solved;
    round.muted = sound.muted;
    round.installable = offer.offered;
    round.easel = gaze.apart;
    round.draws = !rig.halt && !rig.bridge && !rig.trio;
    round.away = gaze.away;
    round.over = gaze.over > 0.5;
    page.show(round);
  };
  present();

  addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const command = e.ctrlKey || e.metaKey;
    if (key === 'm' && !command && !e.altKey) {
      if (!e.repeat) setMuted(!sound.muted);
      return;
    }
    if (page.listing) return;
    if (key === 'z' && command && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      undo();
    } else if (command || e.altKey || e.repeat) return;
    else if (key === 'h') hint();
    else if (key === 'd' && gaze.apart) page.press('easel');
    else if (key === 'escape') cancel();
  });

  // ---- the camera ----

  let width = 1,
    height = 1;
  // the one eye there is, which goes from the first of these to the second
  const eye: Eye = eyeFor(width, height);
  let eyes: Eyes = eyesFor(width, height, false);
  /** What a slower machine has given up. */
  const ladder = new Ladder();
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, ladder.rung.scale);
    renderer.economy = { ...FULL_ECONOMY, occlusion: ladder.rung.occlusion, particles: ladder.rung.air };
    width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    canvas.width = width;
    canvas.height = height;
    renderer.resize(width, height);
    look();
  };
  /** Where the eye may be, for this level and this screen, and the page laid out by it. */
  const look = () => {
    const [top, bottom, side] = page.keepClear(),
      tall = canvas.clientHeight;
    eyes = eyesFor(width, height, onEasel(game.level), top / tall, bottom / tall, side / canvas.clientWidth);
    gaze.together(eyes.both);
    page.spread(eyes.both);
    const gap = between(eyes.plate);
    page.placeLine(gap, tall, canvas.clientWidth, across(eyes.easel, EASEL).bottom);
    aim();
  };
  /** The eye where it is now, on its way from the plate to the easel, and as far round as a finger has turned it. */
  const aim = () => {
    slid(eye, eyes.plate, eyes.easel, gaze.over);
    if (!orbit.still) leaned(eye, orbit.side, orbit.up);
    Object.assign(renderer.camera, {
      position: eye.position,
      target: eye.target,
      fov: eye.fov,
      aspect: eye.aspect,
      roll: eye.roll,
      near: 40,
      far: 1500,
    });
    renderer.camera.update();
    // the pointers are read in the screen's own points, which a rung given up does not move
    hands.look(eye, canvas.clientWidth, canvas.clientHeight);
  };
  addEventListener('resize', resize);
  resize();

  // ---- the pointers, read ----

  /**
   * The button is up, and no up has said so: it came up where the page could not hear of it, or behind a move, as some
   * mice send it. To a player it is a letting go like any other.
   */
  const gone = (e: PointerEvent) => {
    if (down.delete(e.pointerId)) hands.gone(e.pointerId);
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // what is not on the screen is not taken hold of; and one who cannot wait to does not have to
    if (!gaze.there && !gaze.away) {
      gaze.back();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    down.add(e.pointerId);
    hands.down(e.pointerId, ...at(e), e.pointerType !== 'mouse');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!down.has(e.pointerId)) return;
    if (e.pointerType === 'mouse' && !e.buttons) gone(e);
    else hands.move(e.pointerId, ...at(e));
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (down.delete(e.pointerId)) hands.up(e.pointerId, ...at(e));
  });
  canvas.addEventListener('pointercancel', cancel);
  // The capture goes after every up too, and by then the pointer is no longer down. Where it goes first, the button is
  // up all the same, and the up is only late; with the button still down, something else has taken the pointer.
  canvas.addEventListener('lostpointercapture', (e) => {
    if (!down.has(e.pointerId)) return;
    if (e.buttons) cancel();
    else gone(e);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // the focus going is no reason to end one: the pointer is still the canvas's, and its up still comes here
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancel();
      return;
    }
    // seen again on another day, and a list that was left open is made again
    const was = today;
    turnOver();
    if (today !== was && page.listing) openList();
  });

  // ---- the picture of the game ----

  // one picture, written into each frame: nothing in it is made again while a level is open
  const wheels = Array.from(
    { length: 18 },
    (): { hole: number; tier: Tier; size: Size; ticks?: true; angle: number; up: number; rusted: boolean } => ({
      hole: 0,
      tier: 0,
      size: 1,
      ticks: undefined,
      angle: 0,
      up: 0,
      rusted: false,
    }),
  );
  /** The plate the light through a solved train was last worked out for. */
  let lit: readonly Piece[] | null = null;
  const drawn: typeof wheels = [];
  const drawWheel = ({ hole, tier, size, ticks }: Part, rusted = false) => {
    const wheel = wheels[drawn.length];
    wheel.hole = hole;
    wheel.tier = tier;
    wheel.size = size;
    wheel.ticks = ticks;
    wheel.angle = game.motion.angle(hole, tier);
    wheel.up = 0;
    if (ticks) {
      wheel.angle = facing.angle(hole, wheel.angle);
      wheel.up = facing.up(hole);
    }
    wheel.rusted = rusted;
    drawn.push(wheel);
  };
  const left = [0, 0, 0, 0];
  // and one chain to each place there can be one: on the plate, in the hand and in a hint
  type Writable<T> = { -readonly [K in keyof T]: T[K] };
  const loop = (): Writable<DrawnChain> => ({ tier: 0, from: 0, to: 0, sizeFrom: 1, sizeTo: 1, angle: 0 });
  const onPlate = loop(),
    inHand = loop(),
    hinted = loop(),
    slack: { x: number; y: number; on: DrawnChain | null } = { x: 0, y: 0, on: null };
  const measure = (into: Writable<DrawnChain>, { hole, tier, size }: Part) => {
    if (tier !== into.tier) return;
    if (hole === into.from) into.sizeFrom = size;
    if (hole === into.to) into.sizeTo = size;
  };
  /** A chain as it is drawn: with the sizes of its wheels as they are on the plate, and how far round the first is. */
  const drawChain = (into: Writable<DrawnChain>, { tier, from, to }: Chain): DrawnChain => {
    into.tier = tier;
    into.from = from;
    into.to = to;
    // the spring's is a 1
    into.sizeFrom = into.sizeTo = 1;
    for (const w of game.level.dials) measure(into, w);
    for (const w of game.level.rusted) measure(into, w);
    for (const p of game.placed) if (!isChain(p)) measure(into, p);
    into.angle = from === 0 ? game.motion.spring : game.motion.angle(from, tier);
    return into;
  };
  const picture: { -readonly [K in keyof Picture]: Picture[K] } = {
    level: game.level,
    wheels: drawn,
    chain: null,
    spring: 0,
    lift: 0,
    dials: game.motion.dials,
    held: null,
    links: [],
    heldChain: null,
    gold: game.gold,
    gilding,
    rings: [],
    hint: null,
    hintAngle: 0,
    hintChain: null,
    armed: null,
    peek: null,
    left,
    chainLeft: false,
    stepLeft: 0,
    solvedFor: -1,
    arrivals: [],
    used: 0,
    shake: 0,
    clues,
    works,
    toy,
    rig,
  };
  /** How long the plate has stood solved: with less motion asked for the light does not run, and is only there. */
  const solvedFor = () => (game.solved && game.calm ? Infinity : game.solvedFor);

  function upload() {
    const { motion, placed } = game;
    drawn.length = 0;
    picture.chain = null;
    for (const w of game.level.dials) drawWheel(w);
    for (const w of game.level.rusted) drawWheel(w, true);
    for (const p of placed)
      if (isChain(p)) picture.chain = drawChain(onPlate, p);
      else drawWheel(p);
    for (let size = 1; size <= 4; size++) left[size - 1] = game.left(size as Size);
    picture.level = game.level;
    picture.spring = motion.spring;
    picture.lift = motion.lift;
    picture.dials = motion.dials;
    const hint = game.shown?.part ?? null;
    picture.hint = hint && !isChain(hint) ? hint : null;
    // one that is to be turned is shown a quarter round from where it is, and goes on as it does
    picture.hintAngle =
      game.shown?.do === 'turn' && picture.hint ? motion.angle(picture.hint.hole, 1) + Math.PI / 2 : 0;
    picture.hintChain = hint && isChain(hint) ? drawChain(hinted, hint) : null;
    picture.held = hands.held;
    picture.links = hands.links;
    picture.gold = game.gold;
    const held = hands.heldChain;
    picture.heldChain = held && slack;
    if (held) {
      slack.x = held.x;
      slack.y = held.y;
      slack.on = held.on && drawChain(inHand, held.on);
    }
    picture.chainLeft = game.left('chain') > 0;
    picture.stepLeft = game.left('step');
    picture.solvedFor = solvedFor();
    if (game.solved && lit !== game.placed) {
      lit = game.placed;
      picture.arrivals = arrivals(game.level, lit);
    }
    picture.rings = hands.rings;
    picture.armed = hands.armed;
    picture.peek = hands.peek;
    // the wheel in the hand is out of the tray
    picture.used = game.spent + (hands.held ? 1 : 0);
    picture.shake = motion.shake;
    scene.write(picture, eye);
    lightWell(scene.well, Math.max(rig.lamps, toy.lamps), eyes.both ? null : gaze.over, orbit.side, orbit.up);
    renderer.setSprites(inAir, air(inAir, works));
    for (let i = 0; i < scene.pools.length; i++) {
      const pool = scene.pools[i];
      renderer.move(i, pool.matrices, pool.count);
      if (pool.tints) renderer.tint(i, pool.tints);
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
    hands.step(dt);
    works.step(dt, game, game.motion.spring);
    for (let i = 0; i < right.length; i++) right[i] = game.reading(i) === 'right';
    clues.step(dt, right, game.wants);
    gilding.step(dt, game.gold, game.calm);
    facing.step(dt, game.calm);
    toy.step(game.motion.dials, solvedFor());
    const from = gaze.over;
    // it does not go off by itself with something in the hand, and waits for that to be let go
    gaze.step(dt, game.solved && (hands.held || hands.heldChain) ? 0 : solvedFor());
    hands.blind = !gaze.there;
    const round = !orbit.still || !!hands.turn;
    orbit.step(dt, hands.turn);
    if (gaze.over !== from || round) aim();
    rig.watch(dt, game.motion, solvedFor(), whereDog(game, dog));
    sound.frame();
    for (let i = 0; i < toy.rang.length; i++)
      if (toy.rang[i] && toy.kind) {
        sound.toy(toy.kind, toy.note(i));
        log(`sound toy ${i}`);
      }
    if (rig.rang && game.level.rig) {
      sound.rig(heardOf(game.level.rig));
      log('sound rig');
    }
  }
  const little = new Little(page.little);
  const draw = (dt: number) => {
    present();
    // a frame of no time is one that a test asked for, and is all drawn
    if (gaze.apart && !gaze.away) little.draw(rig, dt || 1);
    render(ctx.context.getCurrentTexture().createView(), dt);
  };

  // a frame is drawn, what it asked to be compiled is waited for, and another drawn: the surfaces are never seen
  // half made
  await renderer.ready;
  draw(0);
  await renderer.prepare();
  draw(0);
  boot.classList.add('gone');
  page.appear();

  // ---- the test API, and the frame loop ----

  // ?paused=1 starts the game stopped where it was built, so a test sees the same plate every run: no frame of its
  // own has run, and every one after is the test's, of a length it chose
  /** Where on the screen a place on the plate is seen, in CSS pixels. */
  const onScreen = (x: number, y: number, z = 0) => {
    const [u, v] = seenAt(eye, x, y, z);
    const box = canvas.getBoundingClientRect();
    return { x: box.left + u * box.width, y: box.top + v * box.height };
  };
  let paused = new URLSearchParams(location.search).has('paused');
  let ready = false;
  let bootMs = 0;
  let worker: WorkerState = 'none';
  window.game = createApi({
    game,
    day(n) {
      if (n !== undefined) {
        shift = n - dayOf(new Date());
        turnOver();
      }
      return today;
    },
    ready: () => ready,
    bootMs: () => bootMs,
    paused: () => paused,
    setPaused: (p) => {
      paused = p;
    },
    simulate,
    draw,
    frame: () => frames,
    where(target) {
      const holes = typeof target === 'number' ? [target, target] : [target.from, target.to];
      if (holes.some((hole) => !game.level.holes[hole])) return null;
      const [[ax, ay], [bx, by]] = holes.map((hole) => holeAt(game.level, hole));
      return onScreen((ax + bx) / 2, (ay + by) / 2, typeof target === 'number' ? 0 : TIER_Z[target.tier]);
    },
    onChain() {
      const [chain] = chainsOf(game.placed) as [Chain?];
      if (!chain) return null;
      const { sizeFrom, sizeTo } = drawChain(loop(), chain);
      const [[ax, ay, bx, by]] = runs(game.level, chain, sizeFrom, sizeTo);
      const { middle } = game.level;
      const at = (a: number, b: number, k: 0 | 1) => ((a + b) / 2 - middle[k]) * UNIT;
      return onScreen(PLATE.x + at(ax, bx, 0), PLATE.y + at(ay, by, 1), TIER_Z[chain.tier]);
    },
    hand: () => hands,
    inTray(kind) {
      const { cells, step, chain, lost } = planTray(game.level);
      const cell =
        kind === 'chain' ? chain : kind === 'step' ? step : kind === 'lost' ? lost : cells.find((c) => c.size === kind);
      return cell ? onScreen(cell.x, TRAY.y) : null;
    },
    extent() {
      const box = canvas.getBoundingClientRect();
      const piece = (of: typeof PLATE | typeof TRAY | typeof EASEL) => {
        const { left, top, right, bottom } = across(eye, of);
        return {
          left: box.left + left * box.width,
          top: box.top + top * box.height,
          right: box.left + right * box.width,
          bottom: box.top + bottom * box.height,
        };
      };
      return { plate: piece(PLATE), tray: piece(TRAY), easel: onEasel(game.level) ? piece(EASEL) : null };
    },
    measureFrame,
    wake,
    sound: () => ({
      awake: sound.awake,
      voices: sound.voices,
      muted: sound.muted,
      volume: sound.volume,
    }),
    mute: setMuted,
    app: () => ({ worker, offered: offer.offered }),
    machine: () => works,
    // as the next frame has it: a wheel may have been lifted since the last
    toy() {
      toy.light(solvedFor());
      return toy;
    },
    rig() {
      rig.light(solvedFor());
      return rig;
    },
    toyBox() {
      const toyAt = stand(game.level),
        rigAt = seat(game.level);
      const at = toyAt ? { ...toyAt, w: 2 * toyAt.r, h: 2 * toyAt.r } : rigAt && reach(rigAt);
      if (!at) return null;
      const from = onScreen(at.x - at.w / 2, at.y + at.h / 2),
        to = onScreen(at.x + at.w / 2, at.y - at.h / 2);
      return { left: from.x, top: from.y, right: to.x, bottom: to.y };
    },
    clues: () => clues,
    gilding: () => gilding,
    turned: () => ({ side: orbit.side, up: orbit.up }),
    turnTo: (side, up) => {
      orbit.put(side, up);
      aim();
      draw(0);
    },
    gaze: () => ({ over: gaze.over, away: gaze.away, both: eyes.both, there: gaze.there }),
    rung: () => ladder.rung,
    slow(ms) {
      ladder.took(ms);
      if (ladder.shown(ms)) resize();
    },
    events: eventLog,
  });

  /** How long the GPU says it takes over the frame just drawn, now and then, for the ladder to go by. */
  let asking = false,
    sinceAsked = 0;
  const askGpu = () => {
    if (asking || ++sinceAsked < ASK_EVERY) return;
    asking = true;
    sinceAsked = 0;
    const from = performance.now();
    void ctx.device.queue.onSubmittedWorkDone().then(() => {
      asking = false;
      ladder.took(performance.now() - from);
    });
  };

  let last = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // a frame's own timestamp can come before the moment the loop was set up, and the music refuses time that runs back
    const since = Math.max(now - last, 0),
      dt = Math.min(since / 1000, LONGEST_FRAME);
    last = now;
    if (measuring) return;
    if (paused) {
      draw(0);
      return;
    }
    simulate(dt);
    // before the frame is drawn, since the canvas is emptied as it is made another size
    if (ladder.shown(since)) resize();
    draw(dt);
    askGpu();
  };
  ready = true;
  bootMs = performance.now();
  requestAnimationFrame(frame);

  // the game kept for a day with no network, once it is being played with one; the dev server has nothing to keep
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    registerWorker(navigator.serviceWorker, (state) => {
      worker = state;
    });
}
