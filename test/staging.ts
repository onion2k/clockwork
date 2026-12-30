/** A stage of the tests' own, and how it is played: what every kind of act on one is tried with. */
import { readLevel, type StageKind, type StagePlan } from '../src/level';
import type { Told } from '../src/rig';
import { Stage } from '../src/stage';

export const TURN = Math.PI * 2,
  /** How fast the spring goes. */
  SPRING = 0.9;

/** A level whose last wheel should go at `n/d`, and has this stage for it. */
export const level = (kind: StageKind, n: number, d: number, more: Partial<StagePlan> = {}) =>
  readLevel({
    id: 'staged',
    name: 'Staged',
    holes: [
      [0, 0],
      [0, 6],
      [0, 3],
    ],
    dials: [{ hole: 1, want: { n, d }, tier: 0, size: 1 }],
    middle: [2, 3],
    tray: { kind: 'parts', sizes: [1] },
    rig: { kind, scale: 1, at: [4, 3], spring: [12, 6], last: [12, 6], beats: [1, 1], ...more },
  });

/** The stage of a level played for so long with its last wheel at this speed; `each` is told of every step of it. */
export function played(
  kind: StageKind,
  speed: number,
  seconds: number,
  each: (s: Stage, t: number) => void = () => undefined,
) {
  const at = level(kind, 1, 1),
    stage = new Stage(at.rig as StagePlan, at);
  const right = speed === 1;
  for (let t = 0; t < seconds; t += 1 / 60) {
    stage.step(told({ gone: SPRING / 60, speed, right, lit: right && t > 3 }));
    each(stage, t);
  }
  return stage;
}
export const told = (more: Partial<Told>): Told => ({
  gone: 0,
  speed: 0,
  dt: 1 / 60,
  right: false,
  well: [false, false],
  lit: false,
  atOnce: false,
  calm: false,
  turned: 0,
  jumps: 0,
  beat: 0,
  ...more,
});

/** What a stage of this kind comes to in each step, with its last wheel at this speed: as much of it as `of` takes. */
export function poses<T>(kind: StageKind, speed: number, of: (stage: Stage) => T, seconds = 60): T[] {
  const out: T[] = [];
  played(kind, speed, seconds, (s) => out.push(of(s)));
  return out;
}
