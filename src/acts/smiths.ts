/** Two smiths at one anvil, who strike it by turns. */
import { Act, rise, type Cue, type Kind } from './act';

/** How low both hammers may come before the one is on the head of the other. */
export const HEAD = 0.3;

export class Smiths extends Act {
  /** How long ago a hammer struck something. */
  sparks = Infinity;
  /** Which hammer is on top of the other. */
  private top: 0 | 1 = 1;

  step({ red, blue, dt, heard, calm }: Cue) {
    const was = [this.red, this.blue];
    this.sparks += dt;
    if (red < HEAD && blue < HEAD) {
      if (!this.stuck) {
        // the one that comes to it last
        this.top = red > blue ? 0 : 1;
        if (!calm) this.sparks = 0;
      }
      this.knock();
    } else this.stuck = false;
    this.red = this.stuck && !this.top ? HEAD : red;
    this.blue = this.stuck && this.top ? HEAD : blue;
    if (this.stuck) return;
    const down = (now: number, then: number) => now < 0.02 && then >= 0.02;
    if (!down(red, was[0]) && !down(blue, was[1])) return;
    this.rang = heard;
    if (!calm) this.sparks = 0;
  }

  amiss() {
    return this.red < HEAD - 1e-9 && this.blue < HEAD - 1e-9 ? ['one hammer is through the other'] : [];
  }
}

export const SMITHS: Kind = {
  beat: 0.5,
  worst: [0, 0],
  // a hammer is lifted slowly and let drop
  lift: (_, u) => (u < 0.86 ? rise(0.08, 0.78, u) : 1 - ((u - 0.86) / 0.14) ** 2),
  act: () => new Smiths(),
};
