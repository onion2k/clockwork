/**
 * The game played by itself, for measuring it without a person at it: it
 * opens a level, puts a wrong wheel or two on where one fits, takes them off,
 * plays an answer a part each half second, lets the spring go where it waits,
 * watches it run for two seconds, clears the plate and goes to another.
 *
 * Everything that holds the game to a figure — the determinism check and the
 * leak watch — plays through this, so it is a measuring instrument first: it
 * must get about, and ask nothing the game will refuse.
 *
 * It is handed the game and its own source of chance, and knows nothing of
 * the page.
 */
import type { Game } from './game';
import type { Size } from './level';
import type { Random } from './random';
import { fits, isChain, same, type Part, type Piece, type Tier } from './train';

/** Between one thing done and the next, in seconds; and how long a solved train is watched. */
const EACH = 0.5,
  WATCH = 2;

export class Autopilot {
  /** What is left to do to the level that is open. */
  private plan: (() => void)[] = [];
  private wait = EACH;

  constructor(
    readonly game: Game,
    private readonly random: Random,
  ) {}

  /** One frame: the next thing done where it is time, then the game on. */
  step(dt: number) {
    this.wait -= dt;
    // a hair of slack, so that half a second of sixtieths is half a second
    if (this.wait <= 1e-9) {
      this.wait = EACH;
      if (!this.plan.length) this.begin();
      else this.plan.shift()!();
    }
    this.game.step(dt);
  }

  private pick<T>(from: readonly T[]): T {
    return from[Math.floor(this.random() * from.length)];
  }

  /** Another level, and what will be done to it. */
  private begin() {
    const { game } = this;
    // the days as often as the levels, where there are any
    const from = game.days.length && this.random() < 0.5 ? game.days : game.levels;
    game.open(this.pick(from).id);
    game.restart();
    const answer = this.pick(game.answers[game.level.id] ?? [[]]);
    const wrong: Part[] = [];
    const tries = 1 + Math.floor(this.random() * 2);
    for (let i = 0; i < tries; i++)
      this.plan.push(() => {
        const can = this.wrongParts(answer);
        if (!can.length) return;
        const part = this.pick(can);
        if (game.place(part) === null) wrong.push(part);
      });
    this.plan.push(() => {
      // a stepper first, since one goes with the wheel under it and would then not be there to lift
      for (const { hole, tier } of [...wrong.filter((p) => p.ticks), ...wrong.filter((p) => !p.ticks)])
        game.lift(hole, tier);
    });
    for (const part of answer)
      this.plan.push(() => {
        game.place(part);
        if (game.solved) this.wait = WATCH;
      });
    // two that tick may go at once as the answer leaves them, and a hint says which to turn
    if (game.level.steps === 2)
      this.plan.push(() => {
        const step = game.hint();
        if (step?.do === 'turn' && !isChain(step.part) && game.face(step.part.hole)) this.wait = WATCH;
      });
    if (game.level.waits)
      this.plan.push(() => {
        if (game.run()) this.wait = WATCH;
      });
    this.plan.push(() => {
      game.restart();
    });
  }

  /** Every wheel that could go on now and is not in the answer. */
  private wrongParts(answer: readonly Piece[]): Part[] {
    const { game } = this;
    const out: Part[] = [];
    for (let hole = 1; hole < game.level.holes.length; hole++)
      for (const tier of [0, 1] as Tier[])
        for (const size of [1, 2, 3, 4] as Size[]) {
          const part = { hole, tier, size };
          if (game.left(size) <= 0 || fits(game.level, game.placed, part)) continue;
          if (!answer.some((a) => same(a, part))) out.push(part);
        }
    for (let hole = 1; hole < game.level.holes.length && game.left('step') > 0; hole++) {
      const part: Part = { hole, tier: 1, size: 2, ticks: true };
      if (!fits(game.level, game.placed, part) && !answer.some((a) => same(a, part))) out.push(part);
    }
    return out;
  }
}
