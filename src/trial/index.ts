/**
 * The trial: levels that a script made and chose, at an address of their own (`?trial`), to see whether hundreds of such
 * would be worth playing (`plans/trial.md`). It is the game with other levels in it, a save of its own, a tally of how each
 * one went and a way to send that. The game fetches it only where it is asked for.
 *
 * `?trial=spring` is the levels whose spring waits (`plans/waits.md`), `?trial=step` those with a wheel that ticks
 * (`plans/stepper.md`), and `?trial=stamp` those where it has a stamp to stop for (`plans/stamp.md`), each with a save and a tally of their own.
 */
import type { Game, GameEvents } from '../game';
import { placing } from '../levels';
import { browserStore } from '../progress';
import { SPRING_TALLY_KEY, STAMP_TALLY_KEY, STEP_TALLY_KEY, Tally, TALLY_KEY, type Pressed } from '../tally';
import { Asking } from './asking';
import { contentOf, type TrialFile } from './content';
import file from './levels.json';
import spring from './spring.json';
import stamp from './stamp.json';
import step from './step.json';

/** What each address opens: its levels, and where its save and its tally are kept. */
const GOLD = { file, key: 'clockwork-trial-v1', tally: TALLY_KEY },
  SETS: Readonly<Partial<Record<string, { file: unknown; key: string; tally: string }>>> = {
    spring: { file: spring, key: 'clockwork-trial-spring-v1', tally: SPRING_TALLY_KEY },
    stamp: { file: stamp, key: 'clockwork-trial-stamp-v1', tally: STAMP_TALLY_KEY },
    step: { file: step, key: 'clockwork-trial-step-v1', tally: STEP_TALLY_KEY },
  };

/** `which` is what the address gives `?trial`: the name of one of those, or anything else for the levels that have always been there. */
export function trial(which: string | null) {
  const set = SETS[which ?? ''] ?? GOLD;
  const { parts, content } = contentOf(set.file as TrialFile),
    tally = new Tally(
      content.levels.map(({ id }) => id),
      browserStore(set.tally),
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
    store: browserStore(set.key),
    lie: (tray: { top: number; bottom: number }) => asking.lie(tray),
    /** What happens told to the tally as well. */
    heard: (events: GameEvents): GameEvents => ({
      ...events,
      ran() {
        tally.ran();
        events.ran?.();
      },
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
