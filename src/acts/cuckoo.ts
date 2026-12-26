/** A cuckoo that comes out of its clock while the doors are open. */
import { Act, rise, type Cue, type Kind } from './act';

/** How far out the door is, and where one that is half open lets a bird by; how near it a bird can come; and how fast one goes. */
export const SILL = 0.38,
  AJAR = 0.5;
const BEAK = 0.33,
  FLIES = 9;

export class Cuckoo extends Act {
  step({ red: open, blue: out, dt, heard }: Cue) {
    const was = this.blue,
      outside = was > SILL;
    // it goes after where its rod has it, since a door that is opened to it lets it out from where it was stopped
    let to = was + Math.max(-FLIES * dt, Math.min(FLIES * dt, out - was));
    const shut = !outside && open < AJAR && to > BEAK,
      on = outside && open < AJAR && to > SILL;
    if (shut) to = BEAK;
    this.blue = to;
    this.red = on ? AJAR : open;
    if (shut || on) this.knock();
    else this.stuck = false;
    this.rang = heard && was < 0.9 && to >= 0.9;
  }

  amiss() {
    return this.blue > SILL + 0.02 && this.red < AJAR - 1e-9 ? ['the cuckoo is through its door'] : [];
  }
}

export const CUCKOO: Kind = {
  beat: 0,
  worst: [0, 0.5],
  lift: (half, u) => (half ? rise(0.25, 0.38, u) - rise(0.58, 0.71, u) : rise(0.08, 0.2, u) - rise(0.74, 0.86, u)),
  act: () => new Cuckoo(),
};
