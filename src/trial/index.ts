/**
 * The trial: levels that a script made and chose, at an address of their own (`?trial`), to see whether hundreds of such
 * would be worth playing (`plans/trial.md`). It is the game with other levels in it, a save of its own, a tally of how each
 * one went and a way to send that. The game fetches it only where it is asked for.
 */
import type { Game, GameEvents } from '../game';
import { placing } from '../levels';
import { browserStore } from '../progress';
import { Tally, TALLY_KEY, type Pressed } from '../tally';
import { Asking } from './asking';
import { contentOf, type TrialFile } from './content';
import file from './levels.json';

const KEY = 'clockwork-trial-v1';

export function trial() {
  const { parts, content } = contentOf(file as unknown as TrialFile),
    tally = new Tally(
      content.levels.map(({ id }) => id),
      browserStore(TALLY_KEY),
    ),
    asking = new Asking({
      feel: (felt) => tally.feel(felt),
      seenBefore: () => tally.seenBefore(),
      text: () => tally.text(),
    });
  // the time is not written down as it goes, and a page that is put away may not come back
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) tally.keep();
  });
  return {
    parts,
    content,
    placeOf: placing(parts),
    store: browserStore(KEY),
    lie: (tray: { top: number; bottom: number }) => asking.lie(tray),
    /** What happens told to the tally as well. */
    heard: (events: GameEvents): GameEvents => ({
      ...events,
      opened(id) {
        tally.opened(id);
        events.opened?.(id);
      },
      placed(piece) {
        tally.placed(piece);
        events.placed?.(piece);
      },
      lifted(piece, gold) {
        tally.lifted(piece, gold);
        events.lifted?.(piece, gold);
      },
      ended(right) {
        tally.ended();
        events.ended?.(right);
      },
      solved(id, spent, best) {
        tally.solved();
        events.solved?.(id, spent, best);
      },
    }),
    /** The level the game begins at, which it does not tell of. */
    begin: (game: Game) => tally.opened(game.level.id),
    during: (what: Pressed, does: () => boolean) => tally.during(what, does),
    step: (dt: number) => tally.step(dt),
    show: (game: Game) => asking.show(game.solved, tally.now),
    text: () => tally.text(),
  };
}
