/**
 * The machine round the puzzle, as it is drawn: what a level's plate is
 * dressed with, the toy its dials drive or the rig, and the pipes, the tank
 * and the gauge that stand about it.
 * What stands still is made again with the level; what moves is pools of a
 * fixed size, written each frame from what the machine is doing.
 */
import type { Mesh } from 'artshape-render/mesh/types';
import type { Vec2, Vec3 } from 'artshape-render/geom/types';
import { dress, type Fitting } from './dress';
import { FINISH, type Finish } from './finishes';
import { onEasel, type Level } from './level';
import * as shape from './ornaments';
import { ROUND } from './ornaments';
import { Pool, type Colour } from './pool';
import { PLAQUE } from './room';
import { stand } from './stand';
import { EASEL, PLATE } from './view';
import type { Rig } from './rig';
import { Rigs } from './rigs';
import type { Toy } from './toy';
import { Toys } from './toys';
import { roman } from './words';
import type { Works } from './works';

/** The most there can be of anything on one plate, and of bubbles in all the tubes. */
const MOST = 3;
const BUBBLES = 64;
/** How deep behind the plate's face its works are: the back, and the two layers of wheels. */
const BACK_Z = -9.6,
  DEEP_Z = -8.2,
  NEAR_Z = -6.2;
/** How high anything on the plate may stand and be clear of a chain on the lower tier, and how thick a sight glass is to its room. */
const CLEAR = 2.6,
  GLASS = 0.24;
/** The pipes lie on the bench, behind the plate. */
const PIPE_Z = -6.6;

/** The colours a gem can be. None is red, which is the spring's, nor the gold that says a thing is right. */
const GEMS: readonly Colour[] = [
  [0.01, 0.3, 0.1],
  [0.02, 0.08, 0.55],
  [0.24, 0.03, 0.42],
  [0.01, 0.28, 0.34],
];
const EMBER: Colour = [1, 0.34, 0.07];

/** The works behind a pane: which wheel, where, how deep, and how fast it goes against the spring. */
const TRAIN = [
  { big: true, x: -3.1, y: 2.2, z: DEEP_Z, rate: 0.5 },
  { big: false, x: 5.2, y: 4.1, z: DEEP_Z, rate: -0.82 },
  { big: false, x: -1.4, y: -6.3, z: NEAR_Z, rate: 1.25 },
] as const;
const BALANCE = { x: 3.6, y: -2.8 } as const;

/** A tube with something in it: its foot, how long and how wide it is, and how it lies. */
interface Tube {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly long: number;
  readonly r: number;
  /** Lying along +x, and always full, and not standing. */
  readonly flat: boolean;
  readonly bubbles: number;
}
const TANK: Tube = { x: -73, y: -34, z: -3, long: 46, r: 7, flat: false, bubbles: 18 };
const OVER: Tube = { x: -30, y: 88.4, z: PIPE_Z, long: 60, r: 2.1, flat: true, bubbles: 14 };
const GAUGE = { x: 73, y: 36, z: -6, r: 15 } as const;
const VALVE = { x: 73, y: -14, z: -1.5 } as const;

const alongX = -Math.PI / 2;

export class Dressing {
  private readonly works = new Pool(shape.clockWheel(6.2, 40, 5), FINISH.works, 2);
  private readonly small = new Pool(shape.clockWheel(3.3, 22, 4), FINISH.works, 4);
  private readonly balances = new Pool(shape.balance(), FINISH.gold, 2);
  private readonly embers = new Pool(shape.ember(), FINISH.ember, 2, true);
  private readonly needles = new Pool(shape.needle(), FINISH.ink, 2);
  private readonly arms = new Pool(shape.arm(), FINISH.axle, 1);
  private readonly knobs = new Pool(shape.knob(), FINISH.ivory, 1);
  private readonly gems = new Pool(shape.gem(), FINISH.gem, MOST, true);
  private readonly liquids = new Pool(shape.liquid(1), FINISH.liquid, 3);
  private readonly lips = new Pool(shape.lip(1), FINISH.bubble, 3);
  private readonly bubbles = new Pool(shape.bubble(), FINISH.bubble, BUBBLES);
  private readonly toys = new Toys();
  private readonly rigs = new Rigs();
  /** What moves on every level. */
  private readonly always: readonly Pool[] = [
    this.works,
    this.small,
    this.balances,
    this.embers,
    this.needles,
    this.arms,
    this.knobs,
    this.gems,
    this.liquids,
    this.lips,
    this.bubbles,
  ];
  /** What moves on the open one, in the order the renderer is given it: another level has another toy, or a rig. */
  pools: readonly Pool[] = [...this.always, ...this.toys.pools, ...this.rigs.pools];

  private fittings: readonly Fitting[] = [];
  private tubes: readonly Tube[] = [];
  /** Whether there is an easel beside the plate, where the gauge would be. */
  private easel = false;
  /** What is round a plate that is alone, and round one with an easel: each made when it is first wanted. */
  private readonly round: (Pool[] | undefined)[] = [];
  private readonly parts = {
    frame: shape.paneFrame(),
    bolts: shape.paneBolts(),
    glint: shape.paneGlint(),
    hairspring: shape.hairspring(),
    face: shape.gaugeFace(),
    rim: shape.gaugeFrame(),
    marks: shape.gaugeMarks(),
    red: shape.gaugeRed(),
    shine: shape.gaugeGlint(),
    tube: shape.tube(1),
    cap: shape.tubeCap(1),
    shineDown: shape.tubeGlint(1),
    quadrant: shape.quadrant(),
    under: shape.quadrantFace(),
    collet: shape.collet(),
    plaque: shape.plaque(PLAQUE.w, PLAQUE.h),
  };

  /** What of it stands still on this level, which is the `number`th of `of`, and the rounds and the other openings it wants cut out of the plate, or of the easel where it has one. */
  still(level: Level, number: number, of: number): { pools: Pool[]; panes: Vec3[]; ports: Vec2[][] } {
    const at = stand(level);
    this.fittings = dress(level, of > 1 ? (number - 1) / (of - 1) : 1, at);
    this.easel = onEasel(level);
    const { parts } = this,
      rig = this.rigs.still(level),
      pools: Pool[] = [
        ...(this.round[Number(this.easel)] ??= surround(this.easel)),
        ...this.toys.still(level, at),
        ...rig.pools,
      ];
    this.pools = [...this.always, ...this.toys.pools, ...this.rigs.pools];
    const only = (kind: Fitting['kind']) => this.fittings.filter((f) => f.kind === kind);
    const put = (mesh: Mesh, finish: Finish, on: readonly Fitting[], z = 0) => {
      if (!on.length) return;
      const pool = new Pool(mesh, finish, on.length);
      for (const { x, y, r } of on) pool.add(x, y, z, 0, r / ROUND);
      pools.push(pool);
    };
    const panes = only('window'),
      gauges = only('gauge'),
      levers = only('lever'),
      gems = only('gem');
    put(parts.frame, FINISH.bronze, panes);
    put(parts.bolts, FINISH.bronze, panes);
    put(parts.glint, FINISH.glint, panes);
    if (panes.length) {
      const pool = new Pool(parts.hairspring, FINISH.axle, panes.length);
      for (const { x, y, r } of panes)
        pool.add(x + (BALANCE.x * r) / ROUND, y + (BALANCE.y * r) / ROUND, NEAR_Z + 1.6, 0, r / ROUND);
      pools.push(pool);
    }
    put(parts.face, FINISH.cream, gauges);
    put(parts.rim, FINISH.bronze, gauges);
    put(parts.marks, FINISH.ink, gauges);
    put(parts.red, FINISH.warning, gauges);
    put(parts.shine, FINISH.glint, gauges);
    put(parts.quadrant, FINISH.bronze, levers);
    put(parts.under, FINISH.bare, levers);
    put(parts.collet, FINISH.bronze, gems);

    // a sight glass is as tall as its room, and stands in the middle of it
    this.tubes = [
      TANK,
      OVER,
      ...only('glass').map(({ x, y, r }): Tube => ({
        x,
        y: y - r * 0.68,
        // let into the plate as far as brings its caps under the lowest chain
        z: CLEAR - r * GLASS * shape.CAP,
        long: r * 1.36,
        r: r * GLASS,
        flat: false,
        bubbles: 9,
      })),
    ];
    const tubes = new Pool(parts.tube, FINISH.glass, this.tubes.length),
      shine = new Pool(parts.shineDown, FINISH.glint, this.tubes.length),
      caps = new Pool(parts.cap, FINISH.bronze, this.tubes.length * 2);
    for (const { x, y, z, long, r, flat } of this.tubes) {
      const turn = flat ? alongX : 0;
      tubes.stretch(x, y, z, turn, r, long, r);
      shine.stretch(x, y, z, turn, r * 1.03, long, r * 1.03);
      caps.add(x, y, z, turn + Math.PI, r);
      caps.add(flat ? x + long : x, flat ? y : y + long, z, turn, r);
    }
    pools.push(tubes, shine, caps);

    const plaque = new Pool(parts.plaque, FINISH.plaque, 1),
      figures = new Pool(shape.figures(roman(number), PLAQUE.figure), FINISH.figure, 1);
    plaque.add(PLAQUE.x, PLAQUE.y, 0);
    figures.add(PLAQUE.x, PLAQUE.y, 0);
    pools.push(plaque, figures);
    // the toy is let into a round of the plate as the glass is
    const rounds = at ? [...panes, at] : panes;
    return {
      pools,
      panes: rounds.map(({ x, y, r }): Vec3 => [x, y, r * shape.PANE]),
      ports: rig.openings.map((o) => [...o]),
    };
  }

  /** The box that a rig's window fills, for the well under it to be lit. */
  get well() {
    return this.rigs.well;
  }
  /** Everything of it that moves, where it is this frame: a rig by how far round the spring is, and each of the level's last wheels. */
  write(works: Works, toy: Toy, rig: Rig, spring: number, last: number, other: number) {
    this.toys.write(toy);
    this.rigs.write(rig, spring, last, other);
    for (const f of this.fittings) {
      const { kind, x, y, r, chance } = f,
        k = r / ROUND;
      if (kind === 'window') {
        this.embers.tint(x, y, BACK_Z, 0, k, EMBER, 0.2 + 0.4 * works.light);
        for (const { big, x: dx, y: dy, z, rate } of TRAIN)
          (big ? this.works : this.small).add(x + dx * k, y + dy * k, z, works.turned * rate + chance * 6, k);
        const swing = works.calm ? 0.4 : 1.9 * Math.sin(works.turned * 5 + chance * 6);
        this.balances.add(x + BALANCE.x * k, y + BALANCE.y * k, NEAR_Z + 1, swing, k);
      } else if (kind === 'gauge') this.needles.add(x, y, 0, shape.FROM - shape.SWEEP * works.needle, k);
      else if (kind === 'lever') {
        const over = 0.62 - 1.24 * works.lever;
        this.arms.add(x, y - r * 0.12, 0, over, k * 0.82);
        this.knobs.add(x, y - r * 0.12, 0, over, k * 0.82);
      } else if (kind === 'gem')
        this.gems.tint(x, y, 0.3, chance * 6, k, GEMS[Math.floor(chance * GEMS.length)], 0.55 + 2.2 * works.light);
    }
    if (!this.easel)
      this.needles.add(GAUGE.x, GAUGE.y, GAUGE.z, shape.FROM - shape.SWEEP * works.needle, GAUGE.r / ROUND);
    for (const tube of this.tubes) this.fill(tube, works);
  }

  /** What is in a tube, and the bubbles going up it, or along it. */
  private fill({ x, y, z, long, r, flat, bubbles }: Tube, works: Works) {
    const high = flat ? long : long * works.liquid;
    // a hair wider than the glass, so that it is what is seen where it reaches
    this.liquids.stretch(x, y, z, flat ? alongX : 0, r * 1.015, high, r * 1.015);
    if (!flat) this.lips.add(x, y + high, z, 0, r * 1.02);
    for (let i = 0; i < bubbles; i++) {
      // each sets out at a place and goes at a pace of its own, the same every time
      const own = (i * 0.618034) % 1,
        pace = 0.55 + 0.7 * ((i * 0.5698403 + 0.21) % 1);
      const along = (own + works.bubbles * pace * (24 / long)) % 1,
        size = (0.16 + r * (0.05 + 0.09 * ((i * 0.7548777) % 1))) * (0.6 + 0.5 * along);
      const off = r * (0.62 * Math.sin(i * 2.4) + 0.12 * Math.sin(works.time * 2 + i));
      const up = z + Math.sqrt(r * r * 1.03 - off * off) - size * 0.4,
        at = size + (high - 2 * size) * along;
      if (flat) this.bubbles.add(x + at, y + off, up, 0, size);
      else this.bubbles.add(x + off, y + at, up, 0, size);
    }
  }
}

/** What stands round the plate on every level, and never moves. */
/**
 * The pipes and the glass round the plate and the tray, once for all levels with an easel and once for all with none: that is
 * where the gauge would be, and its valve, and so the tall pipes to the right are past it.
 */
function surround(easel: boolean): Pool[] {
  const all: Pool[] = [],
    past = easel ? 118 + EASEL.x - PLATE.x - 30 : 118;
  /** What is only where there is no easel. */
  type Place = readonly [number, number, number, number?];
  const on = (...places: Place[]): Place[] => (easel ? [] : places);
  const put = (
    mesh: Mesh,
    finish: Finish,
    places: readonly (readonly [number, number, number, number?, number?])[] = [[0, 0, 0]],
  ) => {
    const pool = new Pool(mesh, finish, places.length);
    for (const [x, y, z, angle, scale] of places) pool.add(x, y, z, angle, scale);
    all.push(pool);
  };
  const z = PIPE_Z,
    side = 50.6,
    top = OVER.y,
    foot = -89;
  // round the plate and the tray, out of one end of the glass over them and back into the other
  put(
    shape.pipe(
      shape.bent(
        [
          [OVER.x, top, z],
          [-side, top, z],
          [-side, foot, z],
          [side, foot, z],
          [side, top, z],
          [OVER.x + OVER.long, top, z],
        ],
        7,
      ),
      1.9,
    ),
    FINISH.pipe,
  );
  put(shape.flange(1.9), FINISH.bronze, [
    [-side, 58, z],
    [side, 58, z],
    [-side, 2, z],
    [side, 2, z],
    [-side, -62, z],
    [side, -62, z],
    [-22, foot, z, Math.PI / 2],
    [22, foot, z, Math.PI / 2],
  ]);
  // and out of that to the tank on one side and the gauge on the other
  const wide = 2.6;
  put(
    shape.pipe(
      shape.bent(
        [
          [-46, 2, z],
          [-60, 2, z],
          [-60, 27, z],
          [TANK.x, 27, z],
          [TANK.x, 16, z],
        ],
        5,
      ),
      wide,
    ),
    FINISH.pipe,
  );
  put(
    shape.pipe(
      shape.bent(
        [
          [TANK.x, -30, z],
          [TANK.x, -52, z],
          [-44, -52, z],
        ],
        6,
      ),
      wide,
    ),
    FINISH.pipe,
  );
  if (!easel) {
    put(
      shape.pipe(
        shape.bent(
          [
            [73, 24, z],
            [73, -52, z],
            [44, -52, z],
          ],
          6,
        ),
        wide,
      ),
      FINISH.pipe,
    );
    put(
      shape.pipe(
        [
          [46, 36, z],
          [62, 36, z],
        ],
        wide,
      ),
      FINISH.pipe,
    );
  }
  put(
    shape.pipe(
      [
        [-118, -140, z],
        [-118, 140, z],
      ],
      5,
    ),
    FINISH.pipe,
  );
  put(
    shape.pipe(
      [
        [-132, -140, z],
        [-132, 140, z],
      ],
      3,
    ),
    FINISH.bronze,
  );
  put(
    shape.pipe(
      [
        [past, -140, z],
        [past, 140, z],
      ],
      5,
    ),
    FINISH.pipe,
  );
  put(
    shape.pipe(
      [
        [past + 14, -140, z],
        [past + 14, 140, z],
      ],
      3,
    ),
    FINISH.bronze,
  );
  put(shape.flange(wide), FINISH.bronze, [
    [-60, 14, z],
    ...on([73, 12, z], [73, -38, z]),
    [-58, -52, z, Math.PI / 2],
    ...on([60, -52, z, Math.PI / 2], [55.5, 36, z, Math.PI / 2]),
  ]);
  put(shape.flange(5), FINISH.bronze, [
    [-118, 40, z],
    [-118, -40, z],
    [past, 20, z],
    [past, -60, z],
  ]);
  if (easel) return all;
  put(shape.valve(), FINISH.warning, [[VALVE.x, VALVE.y, VALVE.z, 0.3]]);
  const { x, y, r } = GAUGE,
    k = r / ROUND;
  put(shape.gaugeFace(), FINISH.cream, [[x, y, GAUGE.z, 0, k]]);
  put(shape.gaugeFrame(), FINISH.bronze, [[x, y, GAUGE.z, 0, k]]);
  put(shape.gaugeMarks(), FINISH.ink, [[x, y, GAUGE.z, 0, k]]);
  put(shape.gaugeRed(), FINISH.warning, [[x, y, GAUGE.z, 0, k]]);
  put(shape.gaugeGlint(), FINISH.glint, [[x, y, GAUGE.z, 0, k]]);
  return all;
}
