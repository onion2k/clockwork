/**
 * A stage: a box let into the plate with a raked floor, a row of footlights,
 * and two rods that come up through the boards, the spring's red and the last
 * wheel's blue, each with a player to work: lifted, or turned as a shaft is. What the players are doing is
 * `stage.ts`, and each kind of them is drawn by a file of its own in
 * `machines`. What lifts the rods is under the floor, and is not seen.
 */
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { blocked, dyed, DYE, GRAIN, lathed, metalled, shaded, shifted, tipped, VARNISH } from './carve';
import { each, lamp, mirrored, PAINT, WARM } from './craft';
import { AXLES, type Level, type StagePlan } from './level';
import {
  BEFORE,
  floorAt,
  RAKE,
  ROD,
  THROW,
  type Boards,
  type Make,
  type Play,
  type Put,
  type Write,
} from './machines/boards';
import * as bears from './machines/bears';
import * as boat from './machines/boat';
import * as cuckoo from './machines/cuckoo';
import * as frog from './machines/frog';
import * as horse from './machines/horse';
import * as mouse from './machines/mouse';
import * as seals from './machines/seals';
import * as serpent from './machines/serpent';
import * as smiths from './machines/smiths';
import * as sweets from './machines/sweets';
import { lift, STAGE, type Stage } from './stage';
import { inWell } from './well';

/** What a kind of stage has: who is on it, and how far up each rod comes and to which side of where it began. */
interface Show {
  readonly play: (boards: Boards) => Play;
  readonly rods: () => readonly [Mesh, Mesh];
  /** Where its rods are shafts that are turned and not lifted, how far off the back of the well each of them stands. */
  readonly stands?: readonly [number, number];
}
const SHOWS: Readonly<Record<Stage['kind'], Show>> = {
  smiths,
  cuckoo,
  frog,
  seals,
  bears,
  serpent,
  boat,
  mouse,
  sweets,
  horse,
};

/** Where the boards end and the edge of the stage begins, and how thick that is. */
const EDGE = BEFORE + 0.2,
  THICK = 0.8;
const PLANKS = 7;
const TURN = Math.PI * 2;

/** The boards, laid across and going up to the back; the dirt gathers where the paint behind meets them. */
function floor(w: number): Mesh {
  const run = EDGE / PLANKS,
    long = run * Math.hypot(1, RAKE),
    // a board is made facing off the plate, and laid back from there
    back = -Math.atan2(1, RAKE);
  return shaded(
    each(PLANKS, (i) => {
      const z = run * (i + 0.5),
        stain = 0.8 + 0.35 * ((i * 5) % 3) * 0.5;
      const board = dyed(blocked(w, long - 0.1, -0.5, 0.5, 0.12, 0.05), [
        DYE.oak[0] * stain,
        DYE.oak[1] * stain,
        DYE.oak[2] * stain,
      ]);
      return shifted(tipped(board, 0, back), 0, floorAt(z), z);
    }),
    2,
    0,
    4,
    0.4,
  );
}

/** A shell behind a footlight, for the light to go up on to the players and not into the eyes. */
const shell = (): Mesh =>
  metalled(
    lathed(
      [
        [0.5, 0],
        [0.95, 0.28],
        [1.12, 0.75],
        [1, 0.8],
        [0.8, 0.36],
        [0.4, 0.14],
      ],
      2,
      14,
    ),
    DYE.brass,
    0.8,
  );
/** Where the footlights are. */
const LIGHTS = 9,
  lightAt = (i: number) => (i - (LIGHTS - 1) / 2) * 4.6,
  LOW = floorAt(EDGE) - 0.35;

export function drawStage(level: Level, plan: StagePlan, put: Put, pool: Make): Write {
  const { kind, flip, scale: k } = plan,
    [X, Y] = inWell(level, plan.at),
    s = flip ? -1 : 1;
  const about = (mesh: Mesh) => (flip ? mirrored(mesh) : mesh);
  const boards: Boards = {
    set: (finish, ...meshes) => {
      put(about(mergeMeshes(meshes)), finish, [[X, Y]]);
    },
    actor: (mesh, finish, most = 1, tinted = false) => pool(about(mesh), finish, most, tinted),
    show: (to, x, y, z = 0, angle = 0, scale = 1) => {
      to.add(X + s * x * k, Y + y * k, z * k, s * angle, k * scale);
    },
    pose: (to, x, y, z, ax, ay, az = 0, scale = 1) => {
      to.pose(X + s * x * k, Y + y * k, z * k, ax, s * ay, s * az, k * scale);
    },
    shine: (to, x, y, z, scale, colour, bright) => {
      to.tint(X + s * x * k, Y + y * k, z * k, 0, k * scale, colour, bright);
    },
  };
  const { set, actor, show, pose, shine } = boards,
    w = STAGE.w - 0.6,
    lip = floorAt(EDGE),
    axles = AXLES[kind],
    { play, rods: made, stands } = SHOWS[kind];
  set(GRAIN, floor(w), shifted(dyed(blocked(w, 5, 0, THICK, 0.25), DYE.walnut), 0, lip - 2.5, EDGE - 0.1));
  set(
    VARNISH,
    each(LIGHTS, (i) => shifted(shell(), lightAt(i), LOW, EDGE + THICK - 0.5)),
    // a brass plate where each rod comes through
    ...axles.map(([x], i) => {
      const z = stands?.[i] ?? ROD;
      return shifted(
        metalled(blocked(2.6, stands ? 2.6 : 1.1, 0, 0.35, 0.16, stands ? 1.25 : 0.5), DYE.brass, 0.9),
        x * 10,
        floorAt(z) + 0.1,
        z,
      );
    }),
  );

  const rods = made().map((mesh, i) => actor(stands ? mesh : dyed(mesh, i ? DYE.blue : DYE.red), VARNISH)),
    lamps = actor(lamp(), PAINT.lamp, LIGHTS, true),
    act = play(boards);
  return ({ stage, lamps: light }) => {
    const now = stage!,
      // how far each is lifted, or in turns how far round it is
      red = stands ? now.a / plan.beats[0] : lift(kind, 0, now.a),
      blue = stands ? now.b / plan.beats[1] : lift(kind, 1, now.b);
    for (let i = 0; i < 2; i++) {
      const x = axles[i][0] * 10,
        by = i ? blue : red;
      if (stands) pose(rods[i], x, 0, stands[i], 0, TURN * by);
      else show(rods[i], x, THROW * by);
    }
    for (let i = 0; i < LIGHTS; i++) shine(lamps, lightAt(i), LOW, EDGE + THICK - 0.25, 0.6, WARM, 0.14 + 2 * light);
    act(now, light, red, blue);
  };
}
