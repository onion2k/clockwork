/**
 * Where the dog is, on a level whose spring's wheel changes over (`plans/shifting.md`). The blue wheel runs him out from
 * home and back, and at each end there is a bar: the far one puts the red wheel up, and the one at home brings it down. It
 * is the game's and not the picture's, since it moves that wheel. It keeps no time: it is told how far the blue wheel has
 * gone round, so that a dog is where the wheels have put him and nowhere else.
 */
import { fetchTurns, type Level } from './level';

/** How many turns of the blue wheel take him from one end to the other, on this level: as many as his band takes, or one where he has none. */
export const runOf = ({ over, rig }: Level): number => (rig?.kind === 'fetch' ? fetchTurns(rig) : over ? 1 : 0);

export class Shuttle {
  /** How far out he is: 0 at home and 1 at the far end. */
  at = 0;
  /** Which way round takes him out, as the sign of a turn: that of the blue wheel with the red one down. */
  private readonly outward: number;

  constructor(
    level: Level,
    private readonly run: number,
  ) {
    this.outward = Math.sign(level.dials[0].want.n);
  }

  /**
   * The blue wheel has gone round by `turned` of a turn since the last, more than none where it goes as the spring does;
   * the red one is `up` or down; and the plate is `solved` or not. True where the red one is to change over.
   *
   * He pushes the bar at an end as he comes to it. One who was there already is only pressed against it, and runs on the
   * spot, or a player who had tapped the red wheel up to try the way home, with the dog at home, would have it dropped
   * again at once. On a solved plate it cannot be tapped, so whenever he presses there he pushes it, and goes on.
   */
  step(turned: number, up: boolean, solved: boolean): boolean {
    const out = turned * this.outward,
      was = this.at;
    this.at = Math.min(1, Math.max(0, was + out / this.run));
    // with the red wheel down it is the far bar that does anything, and with it up the one at home
    const end = up ? 0 : 1,
      taken = up ? out < 0 : out > 0;
    return taken && this.at === end && (was !== end || solved);
  }
}
