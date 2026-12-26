/**
 * How a stage is drawn: a painted box with a row of lamps, and under its floor
 * the two cams, the spring's red and the last wheel's blue, each with a rod
 * standing on it that works a player over it. What the players are doing is
 * `stage.ts`, and each cam is cut to what that says its rod is lifted by, so
 * that what is seen to push is what moves.
 *
 * It is made with the level, by `rigs.ts`, which draws the chains that come to
 * it from under the plate.
 */
import type { Vec2 } from 'artshape-render/geom/types';
import { mergeMeshes, type Mesh } from 'artshape-render/mesh/types';
import { moved, roundRect, wire } from './cogs';
import { dome, each, lamp, mirrored, PAINT, through, tin, up, WARM } from './craft';
import { FINISH, finished, type Finish } from './finishes';
import { AXLES, type Level, type StagePlan } from './level';
import type { Pool, Colour } from './pool';
import type { Make, Put, Write } from './rigs';
import { block, cut, disc } from './sheet';
import { lift, STAGE, type Stage } from './stage';
import { onPlate } from './view';

const TAU = Math.PI * 2;

/** The floor of the stage, and what is under it: where the cams are, how small each is, and how far it lifts its rod. */
const FLOOR = -4.3,
  FOOT = -11 + 2.4,
  LEAST = 2.4,
  THROW = 3.4;
/** How far off the plate things are: the paint behind, the cams, the players, the rods, and what is before them all. */
const BEHIND = 0.4,
  CAM = 0.8,
  PLAYER = 1.6,
  ROD = 3,
  BEFORE = 4.4;

const FIRE: Colour = [1, 0.32, 0.05],
  SPARK: Colour = [1, 0.75, 0.3],
  STAR: Colour = [1, 0.85, 0.35];
const SKIN = tin(0.62, 0.34, 0.2),
  HAIR = tin(0.2, 0.07, 0.02),
  WHITE = tin(0.85, 0.82, 0.74),
  FROG = tin(0.1, 0.36, 0.05),
  BELLY = tin(0.55, 0.6, 0.22),
  SEAL = tin(0.1, 0.12, 0.16),
  STRAW = tin(0.7, 0.42, 0.1),
  /** The players' own red and blue, as their halves are. */
  RED = tin(0.62, 0.05, 0.03),
  BLUE = tin(0.04, 0.17, 0.62);
const SCENE: Readonly<Record<Stage['kind'], Finish>> = {
  smiths: { albedo: [0.07, 0.022, 0.012], roughness: 0.8 },
  cuckoo: { albedo: [0.03, 0.09, 0.17], roughness: 0.7 },
  frog: { albedo: [0.02, 0.1, 0.09], roughness: 0.7 },
  seals: { albedo: [0.1, 0.02, 0.1], roughness: 0.7 },
};

const at = (mesh: Mesh, x: number, y: number, angle = 0): Mesh => moved(mesh, x, y, angle);
/** A thing with a round to it, drawn through a few points of its edge. */
const shape = (points: readonly Vec2[], z: number, tall: number): Mesh => cut(through(points, 3), z, tall);
/** An egg on its side. */
const egg = (w: number, h: number, z: number, tall: number): Mesh =>
  cut(
    Array.from({ length: 20 }, (_, i): Vec2 => [
      (w / 2) * Math.cos((i / 20) * TAU),
      (h / 2) * Math.sin((i / 20) * TAU),
    ]),
    z,
    tall,
  );

/** The rim of a cam: as far out at each place as its rod is to be lifted when that comes round to the top. */
function cam(kind: Stage['kind'], half: 0 | 1, beats: number, way: number): Mesh {
  const n = 72;
  const rim = Array.from({ length: n }, (_, i): Vec2 => {
    const a = (i / n) * TAU,
      r = LEAST + THROW * lift(kind, half, (way * (Math.PI / 2 - a) * beats) / TAU);
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  return mergeMeshes([cut(rim, CAM, 1.3), disc(1.5, CAM + 1.3, 0.5, 18), at(disc(0.4, CAM + 1.3, 0.3, 10), 1.9, 0)]);
}

/** A rod from the rim of a cam up to `top` at its lowest, there `aside` from where it began. */
function rod(top: number, aside = 0, jog = top - 1): Mesh {
  const parts = [at(disc(0.75, ROD - 0.5, 1.2, 14), 0, FOOT + 0.2)],
    bar = (x: number, from: number, to: number) => at(block(0.95, to - from, ROD, 0.7, 0.2), x, (from + to) / 2);
  if (!aside) parts.push(bar(0, FOOT, top));
  else
    parts.push(
      bar(0, FOOT, jog),
      at(block(Math.abs(aside) + 0.95, 0.95, ROD, 0.7, 0.2), aside / 2, jog),
      bar(aside, Math.min(jog, top), Math.max(jog, top)),
    );
  return mergeMeshes(parts);
}

/** What one kind of stage has to put its players on with, by the stage's own measure and the right way about. */
interface Boards {
  /** What stands still. */
  readonly set: (finish: Finish, ...meshes: Mesh[]) => void;
  /** What moves. */
  readonly actor: (mesh: Mesh, finish: Finish, most?: number, tinted?: boolean) => Pool;
  readonly show: (pool: Pool, x: number, y: number, z?: number, angle?: number, scale?: number) => void;
  readonly shine: (pool: Pool, x: number, y: number, z: number, scale: number, colour: Colour, bright: number) => void;
}
/** Draws the players: with the light of the stage, and how far each rod is lifted. */
type Play = (stage: Stage, light: number, red: number, blue: number) => void;

// ---- two smiths at one anvil ----

/** Where a smith's arm is from the middle, how long it is to the head of the hammer, and where along it the rod is. */
const SHOULDER = { x: 13, y: 3.4 },
  ARM = 12.2,
  REST = -0.025;

function smiths({ set, actor, show, shine }: Boards): Play {
  // the hearth behind them, and the anvil between
  set(
    PAINT.slate,
    at(block(15, 12, BEHIND, 0.5, 5), 0, 5),
    at(block(5.4, 8, BEHIND, 0.4, 0.4), 0, 12.2),
    at(block(18, 1.4, BEHIND, 0.9, 0.3), 0, -1),
  );
  set(
    FINISH.axle,
    at(block(9.4, 2, PLAYER, 2.4, 0.3), 0, -0.7),
    at(block(3.6, 1.6, PLAYER, 1.8, 0.2), 0, -2.3),
    at(block(6.6, 1.3, PLAYER, 2.4, 0.3), 0, FLOOR + 0.6),
  );
  const smith = (side: 1 | -1) => {
    const from = (mesh: Mesh, x: number, y: number) => at(mesh, side * x, y);
    set(
      PAINT.wood,
      from(block(1.9, 4.4, PLAYER, 0.9, 0.3), 14, -2.2),
      from(block(1.9, 4.4, PLAYER, 0.9, 0.3), 16.6, -2.2),
    );
    set(
      side < 0 ? RED : BLUE,
      cut(
        [
          [side * 12.6, 5],
          [side * 17.6, 5],
          [side * 18.4, -1.4],
          [side * 12.2, -1.4],
        ],
        PLAYER,
        1.3,
      ),
      // his cap
      at(
        cut(
          [
            ...Array.from({ length: 9 }, (_, i): Vec2 => [
              2.3 * Math.cos((i / 8) * Math.PI),
              2 * Math.sin((i / 8) * Math.PI),
            ]),
          ],
          PLAYER,
          1.8,
        ),
        side * 14.8,
        8.4,
      ),
    );
    set(SKIN, from(disc(2.1, PLAYER, 1.4, 20), 14.8, 7.6), from(disc(0.55, PLAYER, 1.9, 10), 12.8, 7.6));
    set(
      HAIR,
      shape(
        [
          [side * 12.7, 6.9],
          [side * 16.8, 7.2],
          [side * 16.4, 4.6],
          [side * 14, 3.3],
          [side * 12.5, 5],
        ],
        PLAYER,
        1.7,
      ),
    );
    const turn = (mesh: Mesh) => (side > 0 ? mirrored(mesh) : mesh);
    return {
      sleeve: actor(
        turn(mergeMeshes([disc(1.1, PLAYER + 1.6, 0.9, 14), at(block(5.4, 1.5, PLAYER + 1.6, 0.9, 0.6), 2.6, 0)])),
        SKIN,
      ),
      handle: actor(turn(at(block(8, 0.8, PLAYER + 1.7, 0.6, 0.2), 8, 0)), PAINT.plank),
      head: actor(turn(at(block(2.8, 3.8, PLAYER + 1.2, 1.7, 0.3), ARM, 0)), FINISH.iron),
      side,
    };
  };
  const both = [smith(-1), smith(1)],
    fire = actor(lamp(), PAINT.lamp, 5, true),
    iron = actor(finished(block(4, 0.9, PLAYER + 0.4, 1.6, 0.3), 1, 1, 1), PAINT.lamp, 1, true),
    sparks = actor(lamp(), PAINT.lamp, 7, true);
  return ({ pose, sparks: since, jolt }, light) => {
    [-3.4, -1.7, 0, 1.7, 3.4].forEach((x, i) => {
      shine(fire, x, 1.6 + (i % 2) * 1.3, 0.9, 1.6 - Math.abs(x) * 0.2, FIRE, 0.35 + 0.9 * light);
    });
    shine(iron, 0, 0.75, 0, 1, FIRE, 1.1 + 1.6 * Math.exp(-4 * since) + 0.5 * light);
    both.forEach(({ sleeve, handle, head, side }, i) => {
      const up = i ? pose.blue : pose.red,
        angle = Math.asin(REST + (THROW * up) / (SHOULDER.x - 8.5)) + 0.07 * jolt * Math.sin(jolt * 22 + i),
        x = side * SHOULDER.x;
      for (const part of [sleeve, handle, head]) show(part, x, SHOULDER.y, 0, -side * angle);
    });
    if (since < 0.5)
      for (let i = 0; i < 7; i++) {
        const way = (i - 3) * 4.6,
          high = jolt > 0.05 ? 4.6 : 1.6;
        shine(
          sparks,
          way * since,
          high + (15 + ((i * 5) % 7)) * since - 42 * since * since,
          BEFORE + 1,
          0.42 * (1 - 1.6 * since),
          SPARK,
          2.4,
        );
      }
  };
}

// ---- a cuckoo and its door ----

/** The door's hinge, and the foot of the arm that the bird is on the end of; and how far from either its rod takes hold of it. */
const HINGE = { x: 5.4, y: 8.4 },
  PIVOT = { x: 3.9, y: FLOOR },
  REACH = 10,
  HORN = 2.6;
/** How far round, from half way, what a rod is lifted by turns either of them. */
const swung = (lifted: number) => Math.asin((THROW * (lifted - 0.5)) / HORN);

function cuckoo({ set, actor, show, shine }: Boards): Play {
  // a moon and a tree, and the house, which is seen into
  set(PAINT.cream, at(disc(2.1, BEHIND, 0.3, 24), 15.5, 12.4));
  set(
    PAINT.tree,
    ...[0, 1, 2].map((i) =>
      cut(
        [
          [14 + i, 1 + i * 3.4],
          [21 - i, 1 + i * 3.4],
          [17.5, 7.5 + i * 3],
        ],
        BEHIND,
        0.4 + i * 0.2,
      ),
    ),
  );
  set(PAINT.wood, at(block(1.2, 6, BEHIND, 0.3, 0.2), 17.5, -1.5), at(block(21, 14, BEHIND, 0.5, 0.3), -5.2, 2.6));
  set(PAINT.night, at(block(17.6, 11.4, BEHIND, 0.7, 0.3), -5.2, 2.3));
  set(
    PAINT.plank,
    at(block(1.6, 13.4, PLAYER, 1.8, 0.2), -15.4, 2.4),
    // over the door, and the sill under it
    at(block(1.4, 1.2, PLAYER, 1.8, 0.2), 5.2, 9),
    at(block(1.4, 4.6, PLAYER - 0.6, 0.8, 0.2), 5.2, FLOOR + 2.3),
  );
  const slope = Math.atan2(6, 12.6);
  set(
    RED,
    at(block(17, 1.8, PLAYER, 2.6, 0.3), -11.4, 11.4, slope),
    at(block(17, 1.8, PLAYER, 2.6, 0.3), 1.2, 11.4, -slope),
  );
  set(STRAW, at(disc(1.4, BEHIND + 0.4, 0.5, 20), -5.1, 11));

  const flap = actor(
      mergeMeshes([
        at(block(0.9, 7.6, PLAYER, 2.4, 0.3), 0, -3.9),
        at(block(1.5, 1.3, PLAYER + 2.4, 0.4, 0.2), 0, -5),
        disc(0.8, PLAYER, 3, 14),
      ]),
      PAINT.red,
    ),
    horn = actor(mergeMeshes([at(block(HORN + 0.6, 0.8, ROD - 0.6, 0.6, 0.2), HORN / 2, 0)]), FINISH.axle, 2),
    arm = actor(
      mergeMeshes([at(block(1, REACH, PLAYER, 0.7, 0.3), 0, REACH / 2), disc(1.1, PLAYER, 1, 16)]),
      FINISH.brass,
    );
  const Z = PLAYER + 1;
  const body = actor(
      shape(
        [
          [-2.9, -0.3],
          [-0.9, -2],
          [1.4, -1.6],
          [2.3, 0.4],
          [2.6, 1.9],
          [1.7, 3.2],
          [0.2, 2.7],
          [-0.7, 1.1],
        ],
        Z,
        1.6,
      ),
      BLUE,
    ),
    wing = actor(
      shape(
        [
          [-5, 0.1],
          [-2.4, 1.3],
          [0.5, 0.9],
          [0.9, -0.5],
          [-1, -1.1],
        ],
        Z + 1.6,
        0.6,
      ),
      PAINT.wing,
    ),
    beak = actor(
      cut(
        [
          [2.3, 1.2],
          [3.9, 1.7],
          [2.3, 2.4],
        ],
        Z,
        1.2,
      ),
      PAINT.orange,
    ),
    eye = actor(at(dome(0.5, 0.4, Z + 1.6, 12), 1.5, 2.1), WHITE),
    stars = actor(lamp(), PAINT.lamp, 3, true);
  return ({ pose, jolt }, light, red, blue) => {
    const open = swung(pose.red),
      s = swung(pose.blue),
      x = PIVOT.x + REACH * Math.sin(s),
      y = PIVOT.y + REACH * Math.cos(s),
      shake = 0.12 * jolt * Math.sin(jolt * 22);
    show(flap, HINGE.x, HINGE.y, 0, open - swung(0) + shake);
    show(horn, HINGE.x, HINGE.y, 0, swung(red));
    show(horn, PIVOT.x, PIVOT.y, 0, Math.PI - swung(blue));
    show(arm, PIVOT.x, PIVOT.y, 0, -s);
    // it bobs as it calls, and always sits the right way up
    const nod = shake * 2 + (pose.blue > 0.9 ? 0.16 * Math.sin(light * 3) : 0);
    for (const part of [body, wing, beak, eye]) show(part, x, y, 0, nod);
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(stars, x + 2 + 3 * Math.cos(a), y + 4.4 + 1.1 * Math.sin(a), BEFORE + 1, 0.55, STAR, 2 * jolt);
      }
  };
}

// ---- a frog and a rope ----

/** Where the rope's crank is, and where it is taken hold of at its other end; how high its middle swings; and how high the frog goes. */
const CRANK = { x: -14, y: 4.2, r: THROW / 2 },
  FAR = 18,
  SWING = 7.4,
  JUMP = 7.2,
  BEADS = 27;

function frog({ set, actor, show, shine }: Boards): Play {
  set(PAINT.pond, at(block(38, 5, BEHIND, 0.3, 0.4), 0, FLOOR + 2.4));
  set(
    PAINT.leaf,
    ...[-18.4, -9.6, 11, 13.6].map((x, i) =>
      cut(
        [
          [x - 0.7, FLOOR],
          [x + 0.7, FLOOR],
          [x + [1.6, 0, 0, -0.4][i], [8, 11, 12, 9][i]],
        ],
        BEHIND,
        0.5,
      ),
    ),
  );
  set(HAIR, ...[-9.6, 11].map((x, i) => at(block(1.3, 4, BEHIND, 0.9, 0.6), x, 9.4 + i)));
  set(
    FINISH.brass,
    at(block(1.1, CRANK.y - FLOOR, PLAYER - 0.6, 0.8, 0.2), CRANK.x, (CRANK.y + FLOOR) / 2),
    at(block(1.4, CRANK.y - FLOOR + 1.4, PLAYER, 1.4, 0.3), FAR, (CRANK.y + FLOOR) / 2),
    at(disc(1.1, PLAYER, 2.2, 14), FAR, CRANK.y),
  );
  const crank = actor(
      mergeMeshes([disc(2.7, PLAYER - 0.2, 0.9, 28), at(disc(0.6, PLAYER + 0.7, 1.6, 12), 0, -CRANK.r)]),
      RED,
    ),
    // the rod has a slot across its top, for the crank's pin to go to and fro in
    yoke = actor(at(block(5.2, 1.7, ROD, 0.5, 0.5), 0, 0), RED),
    beads = [actor(dome(0.62, 0.62, 0, 10), RED, BEADS), actor(dome(0.62, 0.62, 0, 10), PAINT.cream, BEADS)] as const,
    pad = actor(at(block(7.4, 1.1, PLAYER - 0.4, 2.4, 0.4), 0, 0), BLUE);
  const Z = PLAYER;
  const green = actor(
      mergeMeshes([
        shape(
          [
            [-3, 0.4],
            [0, -0.2],
            [3, 0.4],
            [3.3, 2.6],
            [2.4, 5.2],
            [0, 5.9],
            [-2.4, 5.2],
            [-3.3, 2.6],
          ],
          Z,
          1.4,
        ),
        ...[-1, 1].flatMap((side) => [
          at(disc(1.35, Z, 1.9, 16), side * 1.7, 6),
          at(egg(3, 2.3, Z, 1.8), side * 3.1, 1.2),
          at(egg(3, 0.9, Z, 1.2), side * 3.6, 0.1),
        ]),
      ]),
      FROG,
    ),
    belly = actor(at(egg(3.6, 3.3, Z + 1.4, 0.3), 0, 1.9), BELLY),
    white = actor(mergeMeshes([-1, 1].map((side) => at(disc(0.85, Z + 1.9, 0.3, 14), side * 1.7, 6.1))), WHITE),
    dark = actor(
      mergeMeshes([
        ...[-1, 1].map((side) => at(disc(0.42, Z + 2.2, 0.2, 10), side * 1.6, 6.1)),
        at(block(3.4, 0.28, Z + 1.4, 0.3, 0.1), 0, 4.5),
      ]),
      FINISH.ink,
    ),
    bow = actor(
      mergeMeshes(
        [-1, 1].map((side) =>
          cut(
            [
              [0, 3.6],
              [side * 1.7, 4.3],
              [side * 1.7, 2.9],
            ],
            Z + 1.4,
            0.7,
          ),
        ),
      ),
      BLUE,
    ),
    stars = actor(lamp(), PAINT.lamp, 3, true);
  const middle = AXLES.frog[1][0] * 10,
    half = (FAR - CRANK.x) / 2,
    centre = (FAR + CRANK.x) / 2;
  return ({ pose, jolt }, _light, red, blue) => {
    const u = pose.red * TAU;
    show(crank, CRANK.x, CRANK.y, 0, u);
    show(yoke, CRANK.x, CRANK.y - CRANK.r + THROW * red);
    for (let i = 0; i < BEADS; i++) {
      const t = (i + 0.5) / BEADS,
        out = Math.sin(Math.PI * t) ** 0.7,
        x = centre + half * (2 * t - 1);
      show(beads[i % 2], x, CRANK.y - SWING * out * Math.cos(u), 3 + 3 * out * Math.sin(u));
    }
    const thrown = THROW * blue;
    show(pad, middle, FLOOR + 0.4 + thrown);
    const lies = pose.down,
      y = FLOOR + 1 + Math.max(thrown, JUMP * pose.blue) + 1.6 * Math.sin(lies * 1.4);
    for (const part of [green, belly, white, dark, bow]) show(part, middle + 2.6 * lies, y, 0, 1.5 * lies);
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(stars, middle - 3 + 3 * Math.cos(a), y + 6 + 1.1 * Math.sin(a), BEFORE + 1.4, 0.55, STAR, 2 * jolt);
      }
  };
}

// ---- two seals and a ball ----

/** Where a seal's nose is from the middle of its drum, how large the ball is, and how high it is tossed. */
const NOSE = { x: 4.7, y: 6.6 },
  DRUM = 2.6,
  BALL = 1.9,
  TOSS = 3;

function seals({ set, actor, show, shine }: Boards): Play {
  // an awning, in stripes with round ends
  const flaps = (from: number) =>
    [0, 1, 2, 3].map((i) => {
      const x = -18.4 + (2 * i + from) * 5.25;
      return cut(
        [
          [x - 2.6, 16.6],
          [x - 2.6, 14],
          ...Array.from({ length: 7 }, (_, j): Vec2 => [
            x - 2.6 * Math.cos((j / 6) * Math.PI),
            13.6 - 1.6 * Math.sin((j / 6) * Math.PI),
          ]),
          [x + 2.6, 14],
          [x + 2.6, 16.6],
        ],
        BEHIND,
        1.2,
      );
    });
  set(PAINT.cream, ...flaps(0));
  set(PAINT.rose, ...flaps(1));
  const seal = (side: 1 | -1) => {
    const turn = (mesh: Mesh) => (side > 0 ? mirrored(mesh) : mesh);
    const drum = actor(at(block(8.4, DRUM, PLAYER - 0.4, 2, 0.4), 0, -DRUM / 2), side < 0 ? RED : BLUE),
      band = actor(at(block(8.6, 0.8, PLAYER - 0.4, 2.3, 0.2), 0, -DRUM / 2), PAINT.cream),
      body = actor(
        turn(
          mergeMeshes([
            shape(
              [
                [-4.3, 0.2],
                [-1.6, 0],
                [1.8, 0.1],
                [2.9, 2.2],
                [3.2, 4.4],
                [4.7, 6.3],
                [3.9, 7],
                [1.7, 6.6],
                [0.4, 4.6],
                [-1.4, 2.3],
                [-4.2, 1.3],
              ],
              PLAYER,
              1.7,
            ),
            // its tail and its fore flipper
            cut(
              [
                [-3.6, 0.4],
                [-6, 2.6],
                [-5.2, 0.6],
                [-6.4, -0.4],
              ],
              PLAYER,
              1,
            ),
            cut(
              [
                [1.2, 1.8],
                [2.6, 1.6],
                [3.6, -0.2],
                [1.6, 0],
              ],
              PLAYER,
              2.2,
            ),
          ]),
        ),
        SEAL,
      ),
      ruff = actor(turn(at(block(3.4, 1, PLAYER, 2.1, 0.4), 1.7, 3.9, -0.5)), side < 0 ? RED : BLUE),
      eye = actor(turn(at(dome(0.36, 0.3, PLAYER + 1.7, 10), 3, 6)), WHITE);
    return { side, parts: [body, ruff, eye], drum, band };
  };
  const both = [seal(-1), seal(1)],
    ball = [actor(dome(BALL, BALL, 0, 20), WHITE), actor(mergeMeshes(each3(BALL)), RED)] as const,
    stars = actor(lamp(), PAINT.lamp, 3, true);
  const top = FLOOR + 0.4 + DRUM,
    x = AXLES.seals[1][0] * 10 - NOSE.x,
    high = top + NOSE.y + THROW + BALL * 0.9;
  return ({ pose, jolt }, _light, red, blue) => {
    both.forEach(({ side, parts, drum, band }, i) => {
      const y = top + THROW * (i ? blue : red),
        px = side * AXLES.seals[1][0] * 10;
      show(drum, px, y);
      show(band, px, y);
      for (const part of parts) show(part, px, y);
    });
    const b = pose.ball;
    if (b.live) {
      const px = b.x * x,
        py = b.y >= 0 ? high + TOSS * b.y : high + b.y * (high - FLOOR - BALL);
      for (const part of ball) show(part, px, py, BEFORE, -px / 3);
    }
    if (jolt > 0.08)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + jolt * 5;
        shine(stars, x + 3 * Math.cos(a), high + 2 + 1.1 * Math.sin(a), BEFORE + 1.4, 0.55, STAR, 2 * jolt);
      }
  };
}
/** The stripes on the ball: three leaves of it. */
function each3(r: number): Mesh[] {
  return [
    each(3, (i) => {
      const a = (i / 3) * TAU;
      return up(
        cut(
          [
            [0, 0],
            [r * 0.8 * Math.cos(a), r * 0.8 * Math.sin(a)],
            [r * 0.8 * Math.cos(a + 0.9), r * 0.8 * Math.sin(a + 0.9)],
          ],
          r * 0.75,
          0.3,
        ),
        0,
      );
    }),
  ];
}

const PLAYS: Readonly<Record<Stage['kind'], (boards: Boards) => Play>> = { smiths, cuckoo, frog, seals };
/** How far up the rod of each comes, and to which side of its cam: the first's, and the second's. */
const RODS: Readonly<Record<Stage['kind'], () => readonly [Mesh, Mesh]>> = {
  smiths: () => [rod(SHOULDER.y - 0.7), rod(SHOULDER.y - 0.7)],
  cuckoo: () => [
    rod(HINGE.y - THROW / 2 - 0.3, HINGE.x + HORN - AXLES.cuckoo[0][0] * 10),
    rod(PIVOT.y - THROW / 2 - 0.3, PIVOT.x - HORN - AXLES.cuckoo[1][0] * 10, PIVOT.y - THROW / 2 - 0.4),
  ],
  frog: () => [rod(CRANK.y - CRANK.r), rod(FLOOR)],
  seals: () => [rod(FLOOR + 0.6), rod(FLOOR + 0.6)],
};

export function drawStage(level: Level, plan: StagePlan, half: readonly [Finish, Finish], put: Put, pool: Make): Write {
  const { kind, flip, scale: k, beats } = plan,
    [X, Y] = onPlate(level, ...plan.at),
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
    shine: (to, x, y, z, scale, colour, bright) => {
      to.tint(X + s * x * k, Y + y * k, z * k, 0, k * scale, colour, bright);
    },
  };
  const { set, actor, show, shine } = boards,
    w = STAGE.w - 1.6,
    h = STAGE.h - 1.6;
  set(SCENE[kind], block(w, h, 0.05, BEHIND, 1.8));
  set(FINISH.dark, at(block(w - 1, 11.6, BEHIND, 0.15, 1.4), 0, -11));
  set(PAINT.plank, at(block(w, 1.2, BEHIND, 1.5, 0.2), 0, FLOOR - 0.6));
  set(FINISH.brass, finished(wire(roundRect(w, h, 2.2, 6), 0.75, 0.6, 6), 1, 1));

  const axles = AXLES[kind],
    want = level.dials[0].want.n,
    // the spring goes clockwise, and a stage that is the other way about is drawn as a mirror shows it
    ways = [-1 * s, -Math.sign(want) * s] as const,
    cams = ways.map((way, i) => actor(cam(kind, i as 0 | 1, beats[i], way), half[i])),
    rods = RODS[kind]().map((mesh, i) => actor(mesh, i ? BLUE : RED)),
    lamps = actor(lamp(), PAINT.lamp, 9, true),
    play = PLAYS[kind](boards);
  return ({ stage, lamps: light }) => {
    const now = stage!,
      red = lift(kind, 0, now.a),
      blue = lift(kind, 1, now.b);
    for (let i = 0; i < 2; i++) {
      const [x, y] = axles[i];
      show(cams[i], x * 10, y * 10, 0, (ways[i] * (i ? now.b : now.a) * TAU) / beats[i]);
      show(rods[i], x * 10, THROW * (i ? blue : red));
    }
    for (let i = 0; i < 9; i++) shine(lamps, (i - 4) * 4.6, FLOOR - 0.6, BEHIND + 1.5, 0.55, WARM, 0.14 + 2 * light);
    play(now, light, red, blue);
  };
}
