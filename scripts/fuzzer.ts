/**
 * The game played by a monkey: the real game, without the picture, driven at
 * random through everything a player can make happen — opening levels,
 * putting wheels on, much of it where they will not go, lifting, moving,
 * undoing, restarting, asking for a hint and doing what it says, by the call
 * and by hand, saving and
 * loading — and checked after each thing for anything that must always hold
 * and does not (`invariants.ts`), and for anything thrown.
 *
 * Now and then, on a game loaded from the save, so that the one being played
 * is not touched, it follows the hints to the end: from any plate a player
 * can reach, every step must be allowed and the level must be solved.
 *
 * A finger of its own works the hands on the same game, on a phone's screen
 * or a desktop's: pressing, dragging, holding, letting go, coming with a
 * second finger, leaving the screen and being cancelled, mostly on things
 * and sometimes on nothing, with a reload in the middle of a drag now and
 * then.
 *
 * Only what a player could do. A monkey that did what no player can would
 * find bugs no player will. A new thing a player can do gets an action here.
 *
 * From a seed, so a failure can be played again exactly: `npm run fuzz --
 * --seed N` does, and prints what was done before it went wrong.
 */
import { Hands } from '../src/drag';
import { Game, type GameEvents, type Place } from '../src/game';
import type { Step } from '../src/hint';
import type { Size } from '../src/level';
import { checkInvariants } from '../src/invariants';
import { Progress, memoryStore } from '../src/progress';
import { seeded } from '../src/random';
import { fits, speeds, type Part, type Tier } from '../src/train';
import { planTray } from '../src/tray';
import { TRAY, eyeFor, holeAt, seenAt } from '../src/view';

const DT = 1 / 60;
/** How many frames between checks, when nothing has just been done. */
const CHECK_EVERY = 10;
/** How many of the last things done a failure reports. */
const LOG_TAIL = 25;

export interface FuzzFailure {
  seed: number;
  frame: number;
  problems: string[];
  /** The last things done before it, oldest first. */
  log: string[];
}

export interface FuzzResult {
  seed: number;
  frames: number;
  failure: FuzzFailure | null;
  /** How often each thing was done, and each event happened: to see that the monkey got about. */
  done: Record<string, number>;
  happened: Record<string, number>;
}

/** Follows the hints on a copy of the game, and says what went wrong, if anything. */
export function follow(game: Game): string | null {
  const longest = Math.max(0, ...(game.answers[game.level.id] ?? []).map((a) => a.length));
  const most = game.spent + longest;
  for (let n = 0; !game.solved; n++) {
    if (n >= most) return `not solved after ${most} hints' steps on ${game.level.id}`;
    const step = game.hint();
    if (!step) return `no hint on ${game.level.id}, which is not solved`;
    const why = step.do === 'add' ? game.place(step.part) : game.lift(step.part.hole, step.part.tier);
    if (why) return `the hint to ${step.do} ${JSON.stringify(step.part)} on ${game.level.id} was refused: ${why}`;
  }
  return null;
}

/** Play `frames` frames of the game at random from `seed`. */
export function fuzz(seed: number, frames: number): FuzzResult {
  const random = seeded(seed * 7 + 1);
  const happened: Record<string, number> = {};
  const done: Record<string, number> = {};
  const count = (into: Record<string, number>, key: string) => (into[key] = (into[key] ?? 0) + 1);
  const events: GameEvents = new Proxy(
    {},
    {
      get: (_, name: string) => () => count(happened, name),
    },
  );
  const log: string[] = [];
  let frame = 0;
  const fail = (problems: string[]): FuzzResult => ({
    seed,
    frames: frame,
    failure: { seed, frame, problems, log: log.slice(-LOG_TAIL) },
    done,
    happened,
  });

  try {
    let store = memoryStore();
    let game = new Game(new Progress(store), events);
    let busy = 0;
    // the finger: where each of its pointers is, on which screen, and what is at work under it
    const SCREENS = [
      { width: 390, height: 844, touch: true },
      { width: 1280, height: 800, touch: false },
    ];
    let screen = SCREENS[0];
    let hands = new Hands(game);
    const fingers: { id: number; x: number; y: number }[] = [];
    /** The plate as it was when the wheel in the hand was taken, which is what a reload must give. */
    let before = '[]';
    const onScreen = (to: (typeof SCREENS)[number]) => {
      screen = to;
      hands.look(eyeFor(to.width, to.height), to.width, to.height);
    };
    onScreen(screen);
    const int = (n: number) => Math.floor(random() * n);
    const pick = <T>(from: readonly T[]) => from[int(from.length)];
    const did = (what: string, about = '') => {
      count(done, what);
      log.push(`frame ${frame}: ${game.level.id} ${what} ${about}`);
    };
    const anyPlace = (): Place => ({ hole: int(game.level.holes.length + 1), tier: int(2) as Tier });
    // mostly a size the tray holds, so that wheels go on often enough to get in each other's way
    const anySize = (): Size => {
      const { tray } = game.level;
      return tray.kind === 'parts' && random() < 0.8 ? pick(tray.sizes) : ((1 + int(4)) as Size);
    };
    const anyPart = (): Part => ({ ...anyPlace(), size: anySize() });
    const there = (): Place => (game.placed.length && random() < 0.85 ? pick(game.placed) : anyPlace());

    /** A point of the screen: mostly a wheel's place in the tray or a hole, give or take a finger's width. */
    const point = (carried = false): [number, number] => {
      const { width, height, touch } = screen;
      if (random() < 0.15) return [random() * width, random() * height];
      const eye = eyeFor(width, height);
      const cells = planTray(game.level).cells;
      const inTray = random() < (carried ? 0.15 : 0.4);
      const cell = pick(cells);
      const [wx, wy] = inTray ? [cell.x, TRAY.y] : holeAt(game.level, int(game.level.holes.length));
      const [u, v] = seenAt(eye, wx, wy);
      // a carried wheel is drawn above the finger: some put the finger on the hole, some the wheel, and some between
      const below = carried && !inTray && touch ? random() * 36 : 0;
      // and as often as not lets it go as soon as it is seen to go over the hole, which is well short of the middle
      const loose = carried && random() < 0.5 ? 110 : 16;
      return [u * width + (random() - 0.5) * loose, v * height + below + (random() - 0.5) * loose];
    };
    const note = () => {
      if (game.held) count(happened, 'taken');
      if (hands.armed) count(happened, 'armed');
      if (hands.peek) count(happened, 'peeked');
    };
    /** Each thing done with the hands is followed by the rules, and the hands are noted. */
    const finger = (what: string, about: unknown, go: () => void): string | void => {
      const held = game.held;
      if (!held) before = JSON.stringify(game.placed);
      go();
      did(what, JSON.stringify(about));
      note();
      const problems = checkInvariants(game);
      if (problems.length) return problems.join('; ');
    };
    const press = () => {
      const id = 1;
      const [x, y] = point();
      if (!fingers.length && random() < 0.1) onScreen(pick(SCREENS));
      fingers.length = 0;
      fingers.push({ id, x, y });
      return finger('press', [x, y], () => hands.down(id, x, y, screen.touch));
    };
    const letGo = (what: string, off: boolean) => {
      const at = pick(fingers);
      // a hand slips a little as it lets go
      const slip = (z: number, most: number) => Math.min(most, Math.max(0, z + (random() - 0.5) * 2));
      const [x, y] = off
        ? [random() < 0.5 ? -5 : screen.width + 5, at.y]
        : [slip(at.x, screen.width), slip(at.y, screen.height)];
      fingers.splice(fingers.indexOf(at), 1);
      const { over } = hands,
        size = game.held?.size;
      const wrong = finger(what, [at.id, x, y], () => {
        const depth = game.undoDepth;
        hands.up(at.id, x, y);
        if (game.undoDepth > depth) count(happened, 'dropped');
      });
      // what is drawn over a hole goes in it, once the finger that has it is the one that is up
      if (wrong || off || over === null || game.held) return wrong;
      count(happened, 'let go over a hole');
      if (!game.placed.some((p) => p.hole === over && p.size === size))
        return `a ${size} let go where it was drawn over hole ${over} did not go in it: ${JSON.stringify(game.placed)}`;
    };
    const handled: [number, () => string | void][] = [
      [
        8,
        () => {
          const at = pick(fingers);
          [at.x, at.y] = point(true);
          return finger('drag', at, () => hands.move(at.id, at.x, at.y));
        },
      ],
      [
        3,
        () => {
          // still, for long enough to lift a wheel
          return finger('hold', null, () => {
            for (let f = 0; f < 30; f++) {
              game.step(DT);
              hands.step(DT);
            }
          });
        },
      ],
      [4, () => letGo('letgo', false)],
      [
        1,
        () => {
          const [x, y] = point();
          const id = 2;
          if (!fingers.some((f) => f.id === id)) fingers.push({ id, x, y });
          return finger('second', [x, y], () => {
            hands.down(id, x, y, screen.touch);
            if (game.held) throw new Error('a second finger left a wheel in the hand');
          });
        },
      ],
      [1, () => letGo('offscreen', true)],
      [
        1,
        () => {
          fingers.length = 0;
          return finger('cancel', null, () => {
            const held = game.held;
            hands.cancel();
            if (held) count(happened, 'put back');
          });
        },
      ],
      [
        1,
        () => {
          if (!game.held) return;
          // the page closed in the middle of a drag: what comes back is the plate from before it
          game.persist();
          store = memoryStore(store.json);
          game = new Game(new Progress(store), events);
          hands = new Hands(game);
          onScreen(screen);
          fingers.length = 0;
          const now = JSON.stringify(game.placed);
          if (now !== before) return `loaded mid-drag as ${now}, and before it was ${before}`;
          did('reload mid-drag');
        },
      ],
    ];

    /**
     * A step a hint shows, done: a wheel to lift is lifted, and a wheel to add is let go over its hole by hand, where
     * it must land on the tier the hint showed.
     */
    const followStep = ({ do: what, part }: Step): string | void => {
      const { hole, tier, size } = part;
      const why = what === 'lift' ? game.lift(hole, tier) : (game.take(size) ?? game.drop(hole));
      if (why) return `the hint to ${what} ${JSON.stringify(part)} was refused: ${why}`;
      if (what === 'lift') return;
      count(done, 'hint by hand');
      if (!game.placed.some((p) => p.hole === hole && p.tier === tier && p.size === size))
        return `the hint to add ${JSON.stringify(part)} landed elsewhere: ${JSON.stringify(game.placed)}`;
    };

    /** Everything a player can make happen, each as often as it is weighted. */
    const actions: [number, () => string | void][] = [
      [
        2,
        () => {
          const id = random() < 0.1 ? 'no-such-level' : pick(game.levels).id;
          const was = game.level.id;
          const ok = game.open(id);
          if (ok !== (id !== 'no-such-level') || (!ok && game.level.id !== was)) return `opening ${id} gave ${ok}`;
          did('open', id);
        },
      ],
      [
        10,
        () => {
          const part = anyPart();
          game.place(part);
          did('place', JSON.stringify(part));
        },
      ],
      [
        8,
        () => {
          const answer = pick(game.answers[game.level.id] ?? []);
          const part = pick(answer);
          game.place(part);
          did('answer', JSON.stringify(part));
        },
      ],
      [
        2,
        () => {
          // the wheel that locks the train, where there is one: chance alone hardly ever finds it
          const jams = game.level.holes
            .flatMap((_, hole) =>
              ([0, 1] as const).flatMap((tier) => ([1, 2, 3, 4] as const).map((size) => ({ hole, tier, size }))),
            )
            .filter((p) => !fits(game.level, game.placed, p) && speeds(game.level, [...game.placed, p]) === 'locked');
          if (!jams.length) return;
          const part = pick(jams);
          game.place(part);
          did('jam', JSON.stringify(part));
        },
      ],
      [
        3,
        () => {
          const from = there();
          game.lift(from.hole, from.tier);
          did('lift', JSON.stringify(from));
        },
      ],
      [
        3,
        () => {
          const from = there(),
            to = anyPlace();
          game.move(from, to);
          did('move', JSON.stringify([from, to]));
        },
      ],
      [
        3,
        () => {
          game.undo();
          did('undo');
        },
      ],
      [
        1,
        () => {
          game.restart();
          did('restart');
        },
      ],
      [
        3,
        () => {
          // asked after a change, the hint is the next step and can be done; asked again, it is one further on
          const first = game.shown === null;
          const step = game.hint();
          did('hint', JSON.stringify(step));
          if (!step) return game.solved ? undefined : 'no hint, and not solved';
          if (!first || random() < 0.3) return;
          return followStep(step);
        },
      ],
      [
        1,
        () => {
          // saved, and loaded again into a new game as a reload would: the plate, the level and what is solved.
          // With a wheel in the hand the save has it still and the plate has not: that reload is the finger's own.
          if (game.held) return;
          game.persist();
          const was = JSON.stringify([game.level.id, game.placed, game.progress.save.solved]);
          store = memoryStore(store.json);
          game = new Game(new Progress(store), events);
          hands = new Hands(game);
          onScreen(screen);
          fingers.length = 0;
          const now = JSON.stringify([game.level.id, game.placed, game.progress.save.solved]);
          if (now !== was) return `loaded as ${now}, and saved as ${was}`;
          did('reload');
        },
      ],
      [
        1,
        () => {
          game.persist();
          did('follow');
          return follow(new Game(new Progress(memoryStore(store.json)))) ?? undefined;
        },
      ],
    ];
    const oneOf = (from: [number, () => string | void][]) => {
      let at = random() * from.reduce((n, [w]) => n + w, 0);
      for (const [w, go] of from) if ((at -= w) < 0) return go();
    };
    // while a finger is down it is mostly the finger that moves: a button pressed with another is the rarer thing
    const act = () => {
      if (fingers.length) return oneOf(random() < 0.93 ? handled : actions);
      return random() < 0.35 ? press() : oneOf(actions);
    };

    for (frame = 1; frame <= frames; frame++) {
      let acted = false;
      if (busy > 0) busy--;
      else {
        const wrong = act();
        if (wrong) return fail([wrong]);
        acted = true;
        busy = int(20);
      }
      game.step(DT);
      hands.step(DT);
      if (acted || frame % CHECK_EVERY === 0) {
        const problems = checkInvariants(game);
        if (problems.length) return fail(problems);
      }
    }
    return { seed, frames, failure: null, done, happened };
  } catch (err) {
    return fail([`threw: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`]);
  }
}
