/**
 * The game played by a monkey: the real game, without the picture, driven at
 * random through everything a player can make happen — opening levels,
 * putting wheels on, and a chain round two of them, much of it where they
 * will not go, lifting, moving, undoing, restarting, asking for a hint and
 * doing what it says, by the call and by hand, letting the spring go on a
 * level that waits, changing the spring's wheel over where it does, saving and loading — and
 * checked after each thing for anything that must always hold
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
import { Clues } from '../src/clue';
import { Hands } from '../src/drag';
import { Orbit } from '../src/orbit';

import { CONTENT, Game, type Content, type Days, type GameEvents, type Place } from '../src/game';
import type { Step } from '../src/hint';
import { guideOf, type Level, type Size } from '../src/level';
import { checkClues, checkInvariants, checkMachine, checkRig, checkToy, turns } from '../src/invariants';
import { Progress, memoryStore } from '../src/progress';
import { seeded } from '../src/random';
import {
  allWheels,
  chainsOf,
  fits,
  isChain,
  runs,
  same,
  solved,
  speeds,
  wheelsOf,
  type Chain,
  type Part,
  type Tier,
} from '../src/train';
import { Rig } from '../src/rig';
import { whereDog } from '../src/fetch';
import { Toy } from '../src/toy';
import { planTray } from '../src/tray';
import { PLATE, TIER_Z, TRAY, UNIT, eyeFor, holeAt, leaned, seenAt } from '../src/view';
import { Works } from '../src/works';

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
  /** The levels it got to, by their ids. */
  levels: string[];
}

/** Follows the hints on a copy of the game, and says what went wrong, if anything. */
export function follow(game: Game): string | null {
  const longest = Math.max(0, ...(game.answers[game.level.id] ?? []).map((a) => a.length));
  // and on a level with two that tick, one more to turn one
  const most = game.placed.length + longest + (game.level.steps === 2 ? 1 : 0);
  for (let n = 0; !game.solved; n++) {
    // a plate that is right is solved on a level that waits only once the spring is let go
    if (game.waiting && solved(game.level, game.placed)) {
      if (!game.run()) return `the spring would not be let go on ${game.level.id}, which is right`;
      continue;
    }
    if (n >= most) return `not solved after ${most} hints' steps on ${game.level.id}`;
    const step = game.hint();
    if (!step) return `no hint on ${game.level.id}, which is not solved`;
    const { part } = step;
    const why =
      step.do === 'turn'
        ? !isChain(part) && game.face(part.hole)
          ? null
          : 'nothing turned'
        : step.do === 'add'
          ? game.place(part)
          : isChain(part)
            ? game.unchain()
            : game.lift(part.hole, part.tier);
    if (why) return `the hint to ${step.do} ${JSON.stringify(step.part)} on ${game.level.id} was refused: ${why}`;
  }
  return null;
}

/**
 * Play `frames` frames of the game at random from `seed`, with other levels than its own where it is given some; and, where
 * it is given what days there are on each day's number, with the days, and midnight coming now and then.
 */
export function fuzz(seed: number, frames: number, content?: Content, calendar?: (n: number) => Days): FuzzResult {
  let today = 0;
  /** What a game made now is handed: the levels, and the days of the day it is. */
  const made = () => (calendar ? { ...(content ?? CONTENT), days: calendar(today) } : content);
  const random = seeded(seed * 7 + 1);
  const happened: Record<string, number> = {};
  const done: Record<string, number> = {};
  const been = new Set<string>();
  const count = (into: Record<string, number>, key: string) => (into[key] = (into[key] ?? 0) + 1);
  const events: GameEvents = new Proxy(
    {},
    {
      get: (_, name: string) => () => {
        // a finger that turns the scene is counted as `turned`, so the wheel's turning over is told apart
        count(happened, name === 'turned' ? 'changed over' : name);
      },
    },
  );
  /** The level that Hint has been pressed on since it was opened, without which nothing on it may be gold. */
  let asked = null as Level | null;
  const log: string[] = [];
  let frame = 0;
  const fail = (problems: string[]): FuzzResult => ({
    seed,
    frames: frame,
    failure: { seed, frame, problems, log: log.slice(-LOG_TAIL) },
    done,
    happened,
    levels: [...been].sort(),
  });

  try {
    let store = memoryStore();
    let game = new Game(new Progress(store), events, made());
    let busy = 0;
    // the finger: where each of its pointers is, on which screen, and what is at work under it
    const SCREENS = [
      { width: 390, height: 844, touch: true },
      { width: 1280, height: 800, touch: false },
    ];
    let screen = SCREENS[0];
    let hands = new Hands(game);
    // the machine round the puzzle, which is told how the plate stands and is never opened anew but by the game's word
    const works = new Works();
    // and the level's toy or rig, which is another's as soon as another is open
    const toy = new Toy(),
      rig = new Rig(),
      dog = { at: 0, up: false, lift: 0, changing: false },
      clues = new Clues(),
      right: boolean[] = [];
    let toyOf: Level | null = null;
    const fingers: { id: number; x: number; y: number }[] = [];
    /** The plate as it was when the wheel in the hand was taken, which is what a reload must give. */
    let before = '[]';
    // the scene as the hands have turned it, which they and what is aimed at are both read by
    const orbit = new Orbit();
    let eye = eyeFor(screen.width, screen.height);
    const look = () => {
      eye = leaned(eyeFor(screen.width, screen.height), orbit.side, orbit.up);
      hands.look(eye, screen.width, screen.height);
    };
    const onScreen = (to: (typeof SCREENS)[number]) => {
      screen = to;
      look();
    };
    onScreen(screen);
    const int = (n: number) => Math.floor(random() * n);
    const pick = <T>(from: readonly T[]) => from[int(from.length)];
    const did = (what: string, about = '') => {
      count(done, what);
      log.push(`frame ${frame}: ${game.level.id} ${what} ${about}`);
    };
    /** Whether the level that is open is a day that is shown no longer. */
    const gone = () => !game.levels.includes(game.level) && !game.days.includes(game.level);
    const anyPlace = (): Place => ({ hole: int(game.level.holes.length + 1), tier: int(2) as Tier });
    // mostly a size the tray holds, so that wheels go on often enough to get in each other's way
    const anySize = (): Size => {
      const { tray } = game.level;
      return tray.kind === 'parts' && tray.sizes.length && random() < 0.8 ? pick(tray.sizes) : ((1 + int(4)) as Size);
    };
    const anyPart = (): Part => ({ ...anyPlace(), size: anySize() });
    const there = (): Place => (game.spent && random() < 0.85 ? pick(wheelsOf(game.placed)) : anyPlace());
    // mostly round two wheels there are, and mostly two that would have it, since it seldom goes round two others
    const anyChain = (): Chain => {
      const holes = game.level.holes.length + 1;
      const some = random() < 0.6 ? game.lanes() : game.pairs();
      return some.length && random() < 0.9 ? pick(some) : { tier: int(2) as Tier, from: int(holes), to: int(holes) };
    };
    /** The middle of a run of the chain on the plate, or of the line between two wheels it could go round. */
    const byChain = (carried: boolean): [number, number, number] | null => {
      const [on] = chainsOf(game.placed) as [Chain?];
      const size = (hole: number, tier: Tier) =>
        allWheels(game.level, game.placed).find((p) => p.hole === hole && p.tier === tier)?.size ?? 1;
      if (on && !carried) {
        const [ax, ay, bx, by] = pick(runs(game.level, on, size(on.from, on.tier), size(on.to, on.tier)));
        const { middle } = game.level;
        return [
          PLATE.x + ((ax + bx) / 2 - middle[0]) * UNIT,
          PLATE.y + ((ay + by) / 2 - middle[1]) * UNIT,
          TIER_Z[on.tier],
        ];
      }
      // as a chain put on without a finger is: mostly round two that would have it
      const lanes = game.lanes();
      const pairs = lanes.length && random() < 0.6 ? lanes : game.pairs();
      if (!pairs.length) return null;
      const { tier, from, to } = pick(pairs);
      const [[ax, ay], [bx, by]] = [holeAt(game.level, from), holeAt(game.level, to)];
      return [(ax + bx) / 2, (ay + by) / 2, TIER_Z[tier]];
    };

    /** A point of the screen: mostly a wheel's place in the tray or a hole, give or take a finger's width. */
    const point = (carried = false): [number, number] => {
      const { width, height, touch } = screen;
      if (random() < 0.15) return [random() * width, random() * height];
      const { cells, step, chain, lost } = planTray(game.level);
      // asked only where there is one, so that a seed plays as it did on a level that has lost nothing
      if (lost && random() < 0.08) {
        did('press the empty place');
        const [u, v] = seenAt(eye, lost.x, TRAY.y);
        return [u * width + (random() - 0.5) * 16, v * height + (random() - 0.5) * 16];
      }
      const inTray = random() < (carried ? 0.15 : 0.4);
      const lying = step ? [...cells, step] : cells;
      const cell = pick(chain ? [...lying, chain] : lying);
      // a chain is taken by a run of it, and carried to between two wheels
      const chained = chain && !inTray && (hands.heldChain || random() < 0.4) ? byChain(carried) : null;
      const [x, y] = inTray ? [cell.x, TRAY.y] : holeAt(game.level, int(game.level.holes.length));
      const [u, v] = chained ? seenAt(eye, ...chained) : seenAt(eye, x, y);
      // a carried wheel is drawn above the finger: some put the finger on the hole, some the wheel, and some between
      const below = carried && !inTray && touch ? random() * 36 : 0;
      // and as often as not lets it go as soon as it is seen to go over the hole, which is well short of the middle
      const loose = carried && random() < 0.5 ? 110 : 16;
      return [u * width + (random() - 0.5) * loose, v * height + below + (random() - 0.5) * loose];
    };
    const note = () => {
      if (game.held) count(happened, named(game.held.size, 'taken'));
      if (hands.said === 'missing') count(happened, 'said missing');
      if (hands.armed) count(happened, named(hands.armed, 'armed'));
      if (hands.peek) count(happened, 'peeked');
    };
    /** A thing done, as it is counted: the chain's and the stepper's by themselves, so that each is seen to be had. */
    const named = (kind: unknown, what: string) =>
      kind === 'chain' ? `chain ${what}` : kind === 'step' ? `stepper ${what}` : what;
    /** Each thing done with the hands is followed by the rules, and the hands are noted. */
    const finger = (what: string, about: unknown, go: () => void): string | void => {
      const held = game.held;
      if (!held) before = JSON.stringify(game.placed);
      go();
      did(what, JSON.stringify(about));
      note();
      // turned by a finger that has hold of nothing, and on its way back a while after
      if (hands.turn) {
        count(happened, 'turned');
        if (game.held) return 'the scene is turned with a wheel in the hand';
        if (what === 'drag' && !held && JSON.stringify(game.placed) !== before)
          return 'the plate was changed by turning the scene';
      }
      orbit.step(random() * 0.3, hands.turn);
      look();
      const problems = checkInvariants(game);
      if (problems.length) return problems.join('; ');
    };
    const press = () => {
      const id = 1;
      const [x, y] = point();
      if (!fingers.length && random() < 0.1) onScreen(pick(SCREENS));
      fingers.length = 0;
      fingers.push({ id, x, y });
      return finger('press', [x, y], () => {
        hands.down(id, x, y, screen.touch);
      });
    };
    const letGo = (what: 'letgo' | 'unheard' | 'offscreen') => {
      const off = what === 'offscreen';
      const at = pick(fingers);
      // a hand slips a little as it lets go
      const slip = (z: number, most: number) => Math.min(most, Math.max(0, z + (random() - 0.5) * 2));
      const [x, y] = off
        ? [random() < 0.5 ? -5 : screen.width + 5, at.y]
        : [slip(at.x, screen.width), slip(at.y, screen.height)];
      fingers.splice(fingers.indexOf(at), 1);
      const { over, going } = hands,
        links = [...hands.links],
        size = game.held?.size,
        round = hands.heldChain?.on;
      const wrong = finger(what, [at.id, x, y], () => {
        const depth = game.undoDepth;
        // now and then the up is late, or never heard
        if (what === 'unheard') hands.gone(at.id);
        else hands.up(at.id, x, y);
        if (game.undoDepth > depth) count(happened, named(size, 'dropped'));
      });
      // what is drawn over a hole goes in it, and a chain round the wheels it is drawn round, once the finger that has
      // it is the one that is up
      if (wrong || off || game.held) return wrong;
      if (round) {
        count(happened, 'let go round two wheels');
        if (!game.placed.some((p) => same(p, round)))
          return `a chain let go where it was drawn round ${JSON.stringify(round)} is not there: ${JSON.stringify(game.placed)}`;
      }
      if (over === null) return;
      count(happened, 'let go over a hole');
      // and on the tier it was shown to go to, with the wheels lit that it now meets
      const there = wheelsOf(game.placed).find(
        (p) => p.hole === over && p.tier === going && (size === 'step' ? p.ticks : !p.ticks && p.size === size),
      );
      if (!there)
        return `a ${size} let go where it was drawn over hole ${over}, tier ${going}, did not go in it: ${JSON.stringify(game.placed)}`;
      const met = game.links(there);
      if (met.length !== links.length || !met.every((p) => links.some((q) => same(p, q))))
        return `a ${size} let go over hole ${over} meets ${JSON.stringify(met)}, and was shown to meet ${JSON.stringify(links)}`;
      if (game.offered) count(happened, 'offered the other tier');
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
      [3, () => letGo('letgo')],
      [1, () => letGo('unheard')],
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
      [1, () => letGo('offscreen')],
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
          const lost = gone();
          game.persist();
          store = memoryStore(store.json);
          game = new Game(new Progress(store), events, made());
          hands = new Hands(game);
          onScreen(screen);
          fingers.length = 0;
          asked = null;

          const now = JSON.stringify(game.placed);
          if (!lost && now !== before) return `loaded mid-drag as ${now}, and before it was ${before}`;
          did('reload mid-drag');
        },
      ],
    ];

    /**
     * A step a hint shows, done: a piece to lift is lifted, and one to add is let go by hand, a wheel over its hole,
     * where it must land on the tier the hint showed, and a chain round its wheels.
     */
    const followStep = ({ do: what, part }: Step): string | void => {
      if (what === 'turn') {
        if (isChain(part) || !game.face(part.hole)) return `the hint to turn ${JSON.stringify(part)} was refused`;
        count(done, 'stepper hint turned');
        return;
      }
      const why = isChain(part)
        ? what === 'lift'
          ? game.unchain()
          : (game.take('chain') ?? game.drop(part))
        : what === 'lift'
          ? game.lift(part.hole, part.tier)
          : (game.take(part.ticks ? 'step' : part.size) ?? game.drop(part.hole));
      if (why) return `the hint to ${what} ${JSON.stringify(part)} was refused: ${why}`;
      if (what === 'lift') return;
      count(done, named(isChain(part) ? 'chain' : part.ticks ? 'step' : null, 'hint by hand'));
      if (!game.placed.some((p) => same(p, part)))
        return `the hint to add ${JSON.stringify(part)} landed elsewhere: ${JSON.stringify(game.placed)}`;
      if (!game.level.waits && !game.solved && !game.gold.some((p) => same(p, part)))
        return `the hint to add ${JSON.stringify(part)} was followed, and that is not gold`;
    };

    /** Everything a player can make happen, each as often as it is weighted. */
    const actions: [number, () => string | void][] = [
      [
        2,
        () => {
          // mostly a day, where there are any
          const id = random() < 0.1 ? 'no-such-level' : pick(calendar && random() < 0.85 ? game.days : game.levels).id;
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
            .filter((p) => !fits(game.level, game.placed, p) && speeds(game.half, [...game.placed, p]) === 'locked');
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
        // on a level that has one, as often as a wheel; on another, now and then, where it must be refused
        8,
        () => {
          if (!game.level.chains && random() < 0.9) return;
          const chain = anyChain();
          game.place(chain);
          did('chain', JSON.stringify(chain));
        },
      ],
      [
        3,
        () => {
          if (!game.level.chains) return;
          const to = anyChain();
          game.moveChain(to);
          did('move chain', JSON.stringify(to));
        },
      ],
      [
        1,
        () => {
          if (!game.level.chains) return;
          game.unchain();
          did('unchain');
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
        // now and then, as a player does once something is on
        4,
        () => {
          if (!game.level.waits) return;
          const was = game.waiting;
          const went = game.run();
          did('let go');
          if (went && !was) return 'the spring was let go while it was running';
        },
      ],
      [
        3,
        () => {
          // asked after a change, the hint is the next step and can be done; asked again, it is one further on
          const first = game.shown === null;
          asked = game.level;
          // the button tells what is right before it shows a step, and the step can be had without it
          if (random() < 0.3) game.hint();
          else if (game.ask()) {
            did('ask', String(game.gold.length));
            if (random() < 0.4) return;
            if (game.ask()) return 'told what is right twice, with nothing put on between';
          }

          const step = game.shown;

          did('hint', JSON.stringify(step));
          // there is nothing to show of a plate that is right, whether or not its spring has been let go
          if (!step) return game.solved || solved(game.level, game.placed) ? undefined : 'no hint, and not solved';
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
          const lost = gone();
          game.persist();
          const was = JSON.stringify([game.level.id, game.placed, game.progress.save.solved]);
          store = memoryStore(store.json);
          game = new Game(new Progress(store), events, made());
          hands = new Hands(game);
          onScreen(screen);
          fingers.length = 0;
          asked = null;

          const now = JSON.stringify([game.level.id, game.placed, game.progress.save.solved]);
          // a day that has gone is not opened again, and nothing of it is kept
          if (!lost && now !== was) return `loaded as ${now}, and saved as ${was}`;
          did('reload');
        },
      ],
      [
        1,
        () => {
          game.persist();
          did('follow');
          return follow(new Game(new Progress(memoryStore(store.json)), {}, made())) ?? undefined;
        },
      ],
    ];
    // Added only where some level has a stepper, so that the levels with none are played from a seed just as they were.
    if (game.levels.some((l) => l.steps)) {
      /** A stepper, mostly over a wheel there is and mostly on top, which is where one may go. */
      const anyStepper = (): Part => {
        const under = wheelsOf(game.placed).filter((p) => p.tier === 0);
        const hole = under.length && random() < 0.8 ? pick(under).hole : int(game.level.holes.length + 1);
        return { hole, tier: random() < 0.9 ? 1 : 0, size: 2, ticks: true };
      };
      const on = () => wheelsOf(game.placed).find((p) => p.ticks);
      actions.push(
        [
          8,
          () => {
            if (!game.level.steps && random() < 0.9) return;
            const part = anyStepper();
            game.place(part);
            did('stepper', JSON.stringify(part));
          },
        ],
        [
          2,
          () => {
            const part = on();
            if (!part) return;
            game.lift(part.hole, part.tier);
            did('lift stepper');
          },
        ],
        [
          3,
          () => {
            const part = on();
            if (!part) return;
            const to = anyStepper();
            game.move(part, to);
            did('move stepper', JSON.stringify(to));
          },
        ],
        [
          2,
          () => {
            const part = on();
            if (!part) return;
            const why = game.lift(part.hole, 0);
            did('lift from under');
            if (!why && wheelsOf(game.placed).some((p) => p.ticks && p.hole === part.hole))
              return 'a stepper stayed with nothing under it';
          },
        ],
      );
      // and what a finger does with one, told from what it does with a wheel
      handled.push(
        [
          2,
          () => {
            const part = on();
            if (!part) return;
            fingers.length = 0;
            const [u, v] = seenAt(eye, ...holeAt(game.level, part.hole), TIER_Z[1]);
            const at = { id: 1, x: u * screen.width, y: v * screen.height };
            // what was in the hand goes back first, and is no doing of the tap's
            hands.cancel();
            const before = JSON.stringify(game.placed);
            return finger('tap stepper', null, () => {
              hands.down(at.id, at.x, at.y, screen.touch);
              hands.up(at.id, at.x, at.y);
              if (hands.said === 'stepper low') {
                count(happened, 'stepper tapped on');
                if (JSON.stringify(game.placed) !== before) throw new Error('a tap moved a stepper');
              }
            });
          },
        ],
        [
          2,
          () => {
            const part = on();
            if (!part) return;
            fingers.length = 0;
            const [u, v] = seenAt(eye, ...holeAt(game.level, part.hole), TIER_Z[1]);
            const at = { id: 1, x: u * screen.width, y: v * screen.height };
            fingers.push(at);
            hands.cancel();
            return finger('hold stepper', null, () => {
              hands.down(at.id, at.x, at.y, screen.touch);
              for (let f = 0; f < 30; f++) {
                game.step(DT);
                hands.step(DT);
              }
              if (hands.peek?.hole === part.hole) count(happened, 'stepper peeked');
            });
          },
        ],
      );
    }
    // added only where some level has two steppers, to take turns
    if (game.levels.some((l) => l.steps === 2)) {
      const ticking = () => wheelsOf(game.placed).filter((p) => p.ticks);
      actions.push([
        4,
        () => {
          if (game.level.steps !== 2 && random() < 0.9) return;
          const hole = ticking().length && random() < 0.85 ? pick(ticking()).hole : int(game.level.holes.length + 1);
          if (game.face(hole)) count(happened, 'stepper faced');
          did('face', String(hole));
        },
      ]);
      handled.push([
        3,
        () => {
          if (game.level.steps !== 2 || !ticking().length) return;
          // what was in the hand goes back first, and is no doing of the tap's
          hands.cancel();
          const part = pick(ticking()),
            [u, v] = seenAt(eye, ...holeAt(game.level, part.hole), TIER_Z[1]),
            at = { id: 1, x: u * screen.width, y: v * screen.height },
            turns = !hands.armed && !orbit.side && !orbit.up,
            was = JSON.stringify(game.placed);
          fingers.length = 0;
          return (
            finger('tap to turn', part.hole, () => {
              hands.down(at.id, at.x, at.y, screen.touch);
              hands.up(at.id, at.x, at.y);
            }) || (turns && JSON.stringify(game.placed) === was ? 'a tap on a stepper did not turn it' : undefined)
          );
        },
      ]);
    }
    // added only where some level's spring wheel changes over, as with the stepper
    if (game.levels.some((l) => l.over)) {
      actions.push([
        3,
        () => {
          if (!game.level.over && random() < 0.9) return;
          game.swap();
          did('swap');
        },
      ]);
      handled.push([
        2,
        () => {
          if (!game.level.over) return;
          const [u, v] = seenAt(eye, ...holeAt(game.level, 0), TIER_Z[game.up ? 1 : 0]);
          const at = { id: 1, x: u * screen.width, y: v * screen.height };
          fingers.length = 0;
          // what was in the hand goes back first, and is no doing of the tap's
          hands.cancel();
          const goes = !hands.armed && !game.motion.changing && !game.solved && !orbit.side && !orbit.up,
            was = game.up;
          return (
            finger('tap red', null, () => {
              hands.down(at.id, at.x, at.y, screen.touch);
              hands.up(at.id, at.x, at.y);
            }) || (goes && game.up === was ? 'a tap on the red wheel did not change it over' : undefined)
          );
        },
      ]);
    }
    if (calendar) {
      /** Midnight, with whatever is going on: mostly one day on, and now and then as many as a page is left hidden for. */
      const midnight = () => {
        today += random() < 0.8 ? 1 : 1 + int(40);
        game.setDays(calendar(today));
        did('midnight');
        if (game.held) count(happened, 'midnight with a wheel in the hand');
        if (gone()) count(happened, 'open day gone');
      };
      actions.push([1, midnight]);
      handled.push([0.3, midnight]);
    }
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
      // a spring that is held turns nothing from one frame to the next
      const stood = game.waiting ? turns(game) : null;
      const changes = happened['changed over'] ?? 0;
      game.step(DT);
      // one that begins as time goes on is the dog's own doing
      if ((happened['changed over'] ?? 0) > changes) count(happened, 'dog');
      if (stood && turns(game).join() !== stood.join()) return fail(['something turned while the spring waited']);
      hands.step(DT);
      works.step(DT, game, game.motion.spring);
      if (toyOf !== game.level) {
        toy.opened((toyOf = game.level));
        been.add(toyOf.id);
        rig.opened(game.level);
        clues.opened(
          game.level.dials.map((d) => d.hole),
          guideOf(game.level),
          game.level.waits,
        );
        right.length = game.level.dials.length;
        if (asked !== game.level) asked = null;
      }
      if (game.gold.length) {
        count(happened, 'gold');
        if (asked !== game.level) return fail(['something is gold, and nobody has asked for a hint']);
      }
      for (let i = 0; i < right.length; i++) right[i] = game.reading(i) === 'right';
      clues.step(DT, right, game.wants);
      toy.step(game.motion.dials, game.solvedFor);
      rig.watch(DT, game.motion, game.solvedFor, whereDog(game, dog));
      if (rig.rang) count(happened, 'rig');
      if ((rig.trains?.stopped ?? -1) >= 0) count(happened, 'stopped');
      if (rig.stage?.jolted) count(happened, 'knocked');
      if (rig.halt?.inStep) count(happened, 'halted');
      if (rig.trio?.inStep[0] && rig.trio.inStep[1]) count(happened, 'kept time');
      for (const rang of toy.rang) if (rang) count(happened, 'toy');
      if (acted || frame % CHECK_EVERY === 0) {
        const problems = [
          ...checkInvariants(game),
          ...checkMachine(works, game),
          ...checkToy(toy, game),
          ...checkRig(rig, game),
          ...checkClues(clues, game.level),
        ];
        if (problems.length) return fail(problems);
      }
    }
    return { seed, frames, failure: null, done, happened, levels: [...been].sort() };
  } catch (err) {
    return fail([`threw: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`]);
  }
}
