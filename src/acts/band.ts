/**
 * A band of two and the one who conducts it. The spring's beats time with a
 * stick, and the others play, each a note to a beat of its own. A note that is
 * in time goes up; one that is not falls down and breaks, and the one with the
 * stick looks round at whoever it was. What they play, and on what, is the
 * picture's business.
 */
import type { TrioAct, TrioCue } from '../trio';
import { Attending, spare } from './attending';

/** A note that has been played: by whom, how long ago, and whether it was in time. */
export interface Note {
  /** Which of the two, or -1 where there is no note. */
  of: number;
  age: number;
  fine: boolean;
  /** Which it is of all there have been, so that no two go the same way. */
  which: number;
}

/** How long a note is there for, in seconds. */
export const LASTS = 1.7;
/** The most there are at once: a wrong wheel can be twice as fast as it should and more, and each note is as long as any. */
const MOST = 14;

export class Band extends Attending implements TrioAct {
  readonly notes: readonly Note[] = Array.from({ length: MOST }, () => ({
    of: -1,
    age: 0,
    fine: false,
    which: 0,
  }));
  private played = 0;

  step(cue: TrioCue) {
    this.attend(cue);
    for (const note of this.notes) if (note.of >= 0 && (note.age += cue.dt) >= LASTS) note.of = -1;
    for (let i = 0; i < 2; i++) if (cue.struck[i]) this.play(i, cue.struck[i] > 0);
  }

  private play(of: number, fine: boolean) {
    const note = spare(this.notes, (n) => n.of < 0);
    note.of = of;
    note.age = 0;
    note.fine = fine;
    note.which = this.played++;
  }

  amiss(): string[] {
    const out = this.astray();
    for (const { of, age } of this.notes)
      if (of >= 0 && !(age >= 0 && age <= LASTS)) out.push(`a note is ${age} seconds old`);
    return out;
  }
}
