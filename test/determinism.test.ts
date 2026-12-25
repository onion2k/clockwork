/**
 * The same seed gives the same game, twice over. Everything that holds the
 * game to a figure rests on that; where it fails, those figures wander for
 * reasons nobody can see.
 */
import { describe, expect, it } from 'vitest';
import { hashGame, playTwice } from '../scripts/determinism';
import { newGame, on, play } from './helpers';

describe('the same seed gives the same game', () => {
  it('plays out the same, twice from a seed', () => {
    const run = playTwice({ seed: 3, frames: 1200, every: 100 });
    expect(run.diverged, run.note).toBe(null);
    expect(run.checkpoints.length).toBe(12);
    expect(new Set(run.checkpoints).size).toBe(12);
    expect(playTwice({ seed: 4, frames: 1200, every: 100 }).checkpoints).not.toEqual(run.checkpoints);
  });

  it('hashes what a game is, so anything changed shows', () => {
    const make = () => {
      const { game } = newGame();
      game.open('two-on-one');
      game.place(on(2, 0, 2));
      play(game, 60);
      return game;
    };
    const one = make();
    const hash = hashGame(one);
    expect(hashGame(make())).toBe(hash);
    const changed = (change: (g: typeof one) => void) => {
      const g = make();
      change(g);
      expect(hashGame(g), change.toString()).not.toBe(hash);
    };
    changed((g) => (g.t += 1e-9));
    changed((g) => (g.motion.spring += 1e-9));
    changed((g) => (g.motion.dials[0].hand += 1e-9));
    changed((g) => (g.motion.dials[0].frame += 1e-9));
    changed((g) => {
      const was = g.motion.angle.bind(g.motion);
      // a dial's own wheel, which is not among those placed
      g.motion.angle = (h, t) => was(h, t) + (h === g.level.dials[0].hole ? 1e-9 : 0);
    });
    changed((g) => (g.progress.save.volume = 0.5));
    changed((g) => g.place(on(2, 1, 1)));
    changed((g) => g.hint());
    changed((g) => g.lift(2, 0));
    changed((g) => {
      const was = g.motion.angle.bind(g.motion);
      g.motion.angle = (h, t) => was(h, t) + 1e-9;
    });
  });

  it('says where two runs first parted, when they do', () => {
    let frame = 0;
    const run = playTwice({
      seed: 4,
      frames: 400,
      every: 100,
      // a second run that nudges the spring part way through: the check must catch it, and say when
      meddle: (game, pass) => {
        if (pass === 1 && ++frame === 250) game.motion.spring += 0.01;
      },
    });
    expect(run.diverged).toBe(300);
    expect(run.note).toMatch(/parted by frame 300/);
  });
});
