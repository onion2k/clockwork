/**
 * A sketch, and no part of the game: two small puzzles with no dial, where the spring runs half of a mechanism and the
 * player's cogs have to run the other half in step with it. A belt of cakes, and hands that put a cherry on each; two
 * trains whose tracks cross. Nothing goes from a cog to a mechanism but teeth, a chain or an axle, all of them seen. The
 * rules of the cogs are the game's own, from src/.
 *
 * Made into together.html by together.mjs.
 */
import { followChain, LINK, layLinks, linksIn } from '../../src/chain';
import { Game } from '../../src/game';
import { readLevel, type Level, type Size } from '../../src/level';
import { memoryStore, Progress } from '../../src/progress';
import { answers } from '../../src/solve';
import { fixed, type Tier } from '../../src/train';
import { holeAt, PLATE } from '../../src/view';

const TAU = Math.PI * 2,
  S = 3.8,
  W = 360,
  TRAY = { y: 452, h: 116 },
  H = TRAY.y + TRAY.h + 5;
/** How much quicker than the game's the spring goes, so that a sketch is not waited for. */
const QUICK = 1.5;
type V = [number, number];
const mod = (v: number, by: number) => ((v % by) + by) % by;
const X = (x: number) => 5 + (x - PLATE.x + PLATE.w / 2) * S,
  Y = (y: number) => 5 + (PLATE.y + PLATE.h / 2 - y) * S;
const f = (n: number) => n.toFixed(2);
const at = (r: number, a: number, x = 0, y = 0) => `${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`;
const ring = (r: number, x = 0, y = 0) => `M${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}Z`;

// ---- the metal ----

const teeth = (R: number, n: number) => {
  const m = (2 * R) / n;
  const shape = [[-1.15, -0.31], [0, -0.22], [0.9, -0.12], [0.9, 0.12], [0, 0.22], [-1.15, 0.31]];
  return `M${Array.from({ length: n }, (_, k) => shape.map(([o, w]) => at(R + o * m, ((k + w) / n) * TAU)).join('L')).join('L')}Z`;
};
const windows = (n: number, inner: number, outer: number, half: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, b = a + TAU / n, o = half / outer, q = half / inner;
    return `M${at(outer, a + o)}A${f(outer)} ${f(outer)} 0 0 1 ${at(outer, b - o)}L${at(inner, b - q)}A${f(inner)} ${f(inner)} 0 0 0 ${at(inner, a + q)}Z`;
  }).join('');
/** A cog lying at nought: what turns is given its turn by whoever draws it, and the light on it does not turn. */
function cog(size: number, metal: string, k = 1): string {
  const R = size * 10 * S * k, n = 16 * size, m = (2 * R) / n;
  const inner = R * 0.3, outer = R - 1.15 * m - R * 0.13;
  const d = teeth(R, n) + (size > 1 ? windows(size + 1, inner, outer, R * 0.055) : ring(R * 0.12, R * 0.5, 0));
  let lines = '';
  for (let r = size > 1 ? outer + 2 : R * 0.68; r < R - 1.3 * m; r += 3) lines += `<circle r="${f(r)}" fill="none" stroke="#000" stroke-opacity=".13" stroke-width=".7"/>`;
  return `<g data-shade transform="translate(3 6)"><path data-turn d="${d}" fill="#000" fill-opacity=".45" fill-rule="evenodd"/></g><g data-turn><path d="${d}" fill="url(#${metal})" fill-rule="evenodd" stroke="#000" stroke-opacity=".55" stroke-width=".8"/>${lines}</g>`;
}
const cap = (kind: 'ruby' | 'sapphire' | 'steel', r = 9) => `<circle r="${r + 3}" fill="url(#brass)" stroke="#0009"/><circle r="${r}" fill="url(#${kind})"/>`;
const DEFS = `<defs>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0cd84"/><stop offset=".5" stop-color="#bd8a37"/><stop offset="1" stop-color="#7a5320"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eceff3"/><stop offset=".5" stop-color="#9da5b0"/><stop offset="1" stop-color="#5c636e"/></linearGradient>
<linearGradient id="copper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d3018"/><stop offset=".4" stop-color="#d98a5c"/><stop offset="1" stop-color="#5c2512"/></linearGradient>
<radialGradient id="ruby" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a93"/><stop offset=".45" stop-color="#cc1a30"/><stop offset="1" stop-color="#5c0512"/></radialGradient>
<radialGradient id="sapphire" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b5d6ff"/><stop offset=".45" stop-color="#2f6fe0"/><stop offset="1" stop-color="#0b2566"/></radialGradient>
<radialGradient id="plate" cx=".35" cy=".2" r="1"><stop offset="0" stop-color="#4a4540"/><stop offset=".55" stop-color="#292624"/><stop offset="1" stop-color="#171514"/></radialGradient>
<radialGradient id="baize" cx=".4" cy=".2" r="1"><stop offset="0" stop-color="#26382d"/><stop offset="1" stop-color="#141f19"/></radialGradient>
<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a5a68"/><stop offset="1" stop-color="#20343f"/></linearGradient>
<radialGradient id="grass" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#5a8648"/><stop offset="1" stop-color="#2d4c2a"/></radialGradient>
<radialGradient id="warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".7" stop-color="#ffc35e" stop-opacity=".22"/><stop offset="1" stop-color="#ffc35e" stop-opacity="0"/></radialGradient>
<radialGradient id="glare"><stop offset="0" stop-color="#ff5a3c"/><stop offset=".35" stop-color="#ff3a20" stop-opacity=".6"/><stop offset="1" stop-color="#ff3a20" stop-opacity="0"/></radialGradient>
<radialGradient id="fire" cy=".7"><stop offset="0" stop-color="#ffd36b"/><stop offset=".6" stop-color="#e8641c"/><stop offset="1" stop-color="#5a1a08"/></radialGradient>
</defs>`;

// ---- a mechanism ----

/** What a mechanism is told each frame: how far round the spring's cog and the last one are, and whether they are as they should be. */
interface Told {
  readonly spring: number;
  readonly last: number;
  readonly right: boolean;
  readonly dt: number;
}
/** What is drawn under the cogs and over them, and how it goes. It is made of cogs and chains itself, from the two axles on. */
interface Mechanism {
  readonly back: string;
  readonly front: string;
  go(all: Element, told: Told): void;
}
const set = (el: Element, x: number, y: number, a = 0, k = 1) =>
  el.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(a)})${k === 1 ? '' : ` scale(${f(k)})`}`);
const show = (el: Element, on: boolean) => el.setAttribute('visibility', on ? 'visible' : 'hidden');
const deg = (a: number) => (a * 360) / TAU;
/** Something round the plate's own way up, at nought, that turns by its name; the light on it stays where the lamp is. */
const turner = (name: string, metal: string, d: string, more = '', shade = 1) =>
  `<linearGradient id="lit${name}" data-light="${name}" href="#${metal}"/>${shade ? `<g transform="translate(${3 * shade} ${6 * shade})"><path data-spin="${name}" d="${d}" fill="#000" fill-opacity=".42" fill-rule="evenodd"/></g>` : ''}<g data-spin="${name}"><path d="${d}" fill="url(#lit${name})" fill-rule="evenodd" stroke="#000" stroke-opacity=".6" stroke-width=".8"/>${more}</g>`;
/** By an angle of the screen, clockwise. */
const spin = (all: Element, name: string, a: number) => {
  all.querySelectorAll(`[data-spin="${name}"]`).forEach((el) => el.setAttribute('transform', `rotate(${f(deg(a))})`));
  all.querySelector(`[data-light="${name}"]`)?.setAttribute('gradientTransform', `rotate(${f(-deg(a))} .5 .5)`);
};
const sprocket = (size: number) => teeth(size * 10 * S, 16 * size);

/** A chain round two wheels, as the game lays one: `a` and `b` are places on the plate, and the sizes may be between the game's. */
function chain(name: string, a: V, sizeA: number, b: V, sizeB: number) {
  const loop = { a, sizeA: sizeA as Size, b, sizeB: sizeB as Size }, n = linksIn(a, loop.sizeA, b, loop.sizeB);
  const points: string[] = [];
  layLinks({ ...loop, angle: 0 }, (x, y) => points.push(`${f(X(x))} ${f(Y(y))}`));
  const inner = '<rect x="-7.6" y="-2.7" width="15.2" height="5.4" rx="2.7" fill="#5d646e" stroke="#000a" stroke-width=".6"/>';
  const outer = '<g><rect x="-10.4" y="-4.3" width="20.8" height="8.6" rx="4.3" fill="#b4bbc5" stroke="#000c" stroke-width=".8"/><path d="M-6 -2.4H6" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><circle cx="-7.4" r="1.7" fill="#4a505a"/><circle cx="7.4" r="1.7" fill="#4a505a"/></g>';
  let links: Element[] | null = null;
  return {
    art: `<path d="M${points.join('L')}Z" transform="translate(3 7)" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="8"/><g data-chain="${name}">${inner.repeat(n / 2)}${outer.repeat(n / 2)}</g>`,
    /** With the first wheel at `angle`; and what the second is at for it. */
    go(all: Element, angle: number): number {
      links ??= [...all.querySelector(`[data-chain="${name}"]`)!.children];
      let i = 0;
      layLinks({ ...loop, angle }, (x, y, along, thin) => {
        set(links![(thin ? 0 : n / 2) + (i >> 1)], X(x), Y(y), -deg(along));
        i++;
      });
      return followChain(a, loop.sizeA, angle, b, loop.sizeB);
    },
  };
}

type Lay = (hole: V) => V;
/** The upper tier is drawn this much up the screen. */
const RAISED = 5;

/**
 * Cakes on a belt that is a chain, and the spring runs it by another; and six hands on the axle of the player's last
 * cog, over it. A cherry stays on a cake only where the hand goes along with it, at its speed and over its middle: else
 * it is thrown on ahead, or dragged off behind.
 */
function cakes(world: Lay, spring: V, last: V): Mechanism {
  const HANDS = 6, N = 7, LOOSE = 26, DRIVE = 0.625, BELT = 0.75, LONG = 14 * LINK;
  // a cake to every four links, and a hand's length that makes its end go as fast as the chain at half the spring's speed
  const pitch = 4 * LINK * S, reach = 2 * BELT * 10 * S;
  const end = world([spring[0], last[1] - 3]), start: V = [end[0] - LONG, end[1]];
  const drive = chain('drive', world(spring), DRIVE, end, DRIVE), belt = chain('belt', end, BELT, start, BELT);
  const [cx, cy] = [X(world(last)[0]), Y(world(last)[1]) - RAISED];
  const on = Y(end[1]) - BELT * 10 * S - 4.3 - cy, top = reach + 5.4, high = on - top;
  const right = X(end[0]) - cx, left = X(start[0]) - cx, low = Y(end[1]) - cy;
  const oven = left + 22, box = right + 33;
  const cake = `<g data-cake visibility="hidden"><path d="M-19 0V${f(-high * 0.7)}H19V0Q19 0 17 0H-17Z" fill="#c98a4a" stroke="#0005" stroke-width=".7"/><path d="M-19 ${f(-high * 0.44)}H19V${f(-high * 0.27)}H-19Z" fill="#fff1d8"/><path d="M-20.5 ${f(-high * 0.6)}Q-21 ${f(-high)} -14 ${f(-high)}H14Q21 ${f(-high)} 20.5 ${f(-high * 0.6)}Q20 ${f(-high * 0.46)} 16.5 ${f(-high * 0.52)}T11.5 ${f(-high * 0.36)}T6 ${f(-high * 0.52)}T0 ${f(-high * 0.3)}T-6 ${f(-high * 0.52)}T-12 ${f(-high * 0.38)}T-17 ${f(-high * 0.52)}T-20.5 ${f(-high * 0.6)}Z" fill="#f7a8b8" stroke="#0004" stroke-width=".6"/><path d="M-14 ${f(-high + 3)}H5" stroke="#ffdfe6" stroke-width="2" stroke-linecap="round"/><g data-on transform="translate(0 ${f(-high - 5)})" visibility="hidden"><use href="#cherry"/></g></g>`;
  const wall = `M${f(left - 36)} 62Q${f(left - 36)} 50 ${f(left - 24)} 50H${f(right + 72)}Q${f(right + 84)} 50 ${f(right + 84)} 62V${f(low + 27)}Q${f(right + 84)} ${f(low + 39)} ${f(right + 72)} ${f(low + 39)}H${f(left - 24)}Q${f(left - 36)} ${f(low + 39)} ${f(left - 36)} ${f(low + 27)}Z`;
  const back = `<g transform="translate(${f(cx)} ${f(cy)})"><path d="${wall}" fill="url(#room)" stroke="url(#brass)" stroke-width="5"/><path data-warm d="${wall}" fill="#e08a2a" opacity="0" style="mix-blend-mode:screen"/><path d="${wall}" fill="none" stroke="#0008" stroke-width="1.2"/><path d="M${f(left)} ${f(low)}H${f(right)}" stroke="#0005" stroke-width="13" stroke-linecap="round"/></g>
    ${belt.art}
    <g transform="translate(${f(cx + left)} ${f(cy + low)})">${turner('idle', 'steel', sprocket(BELT) + ring(9, 0, 0), '', 0)}${cap('steel', 6)}</g><g transform="translate(${f(cx + right)} ${f(cy + low)})">${turner('belt', 'steel', sprocket(BELT), '', 0)}</g>
    <g transform="translate(${f(cx)} ${f(cy)})"><path d="M${f(right + 24)} ${f(on)}H${f(right + 74)}V${f(on + 4)}H${f(right + 24)}Z" fill="url(#steel)" stroke="#0008"/><g data-cakes>${cake.repeat(N)}</g><g data-low>${'<use href="#cherry" visibility="hidden"/>'.repeat(LOOSE)}</g>
      <path d="M${f(oven - 55)} ${f(on + 5)}V${f(on - 44)}Q${f(oven - 55)} ${f(on - 54)} ${f(oven - 45)} ${f(on - 54)}H${f(oven - 6)}Q${f(oven)} ${f(on - 54)} ${f(oven)} ${f(on - 48)}V${f(on - 30)}L${f(oven - 9)} ${f(on - 27)}V${f(on + 5)}Z" fill="url(#copper)" stroke="#000a"/><circle cx="${f(oven - 32)}" cy="${f(on - 26)}" r="13" fill="#1a0d08" stroke="url(#brass)" stroke-width="3"/><circle cx="${f(oven - 32)}" cy="${f(on - 26)}" r="10" fill="url(#fire)"/>
      <path d="M${f(box)} ${f(on + 4)}V${f(on - 32)}L${f(box + 7)} ${f(on - 41)}H${f(box + 44)}V${f(on + 4)}Z" fill="#e9dcc3" stroke="#000a"/><path d="M${f(box + 7)} ${f(on - 41)}V${f(on + 4)}" stroke="#0003"/><path d="M${f(box + 21)} ${f(on - 41)}h9V${f(on + 4)}h-9Z" fill="#f08ca2"/></g>`;
  const front = `${drive.art}<g transform="translate(${f(X(world(spring)[0]))} ${f(Y(world(spring)[1]))})">${turner('from', 'brass', sprocket(DRIVE), '', 0.5)}</g><g transform="translate(${f(cx + right)} ${f(cy + low)})">${turner('to', 'brass', sprocket(DRIVE), '', 0.5)}${cap('ruby', 8)}</g>
    <g transform="translate(${f(cx)} ${f(cy)})"><path d="M${f(-reach - 58)} -40H${f(-reach - 16)}L${f(-reach - 24)} -18L${f(-reach - 5)} -9L${f(-reach - 9)} 0L${f(-reach - 38)} -8Z" fill="url(#brass)" stroke="#000a"/>${[[-52, -42], [-41, -44], [-30, -43], [-21, -42], [-47, -50], [-36, -52], [-26, -50]].map(([x, y]) => `<use href="#cherry" transform="translate(${f(-reach + x)} ${y})"/>`).join('')}
      <g transform="translate(4 8)" opacity=".35"><path data-spin="star" d="${Array.from({ length: HANDS }, (_, i) => `M0 0L${at(reach - 8, (i / HANDS + 0.25) * TAU)}`).join('')}" stroke="#000" stroke-width="6"/></g>
      <g data-spin="star">${Array.from({ length: HANDS }, (_, i) => `<g transform="rotate(${(i * 360) / HANDS})"><path d="M-3.6 8L-2.6 ${f(reach - 9)}H2.6L3.6 8Z" fill="#3f7fe8" stroke="#081a44" stroke-width=".9"/><path d="M-6.6 ${f(reach - 1)}Q-7.4 ${f(reach - 9.5)} 0 ${f(reach - 9.5)}T6.6 ${f(reach - 1)}" fill="none" stroke="#081a44" stroke-width="5" stroke-linecap="round"/><path d="M-6.6 ${f(reach - 1)}Q-7.4 ${f(reach - 9.5)} 0 ${f(reach - 9.5)}T6.6 ${f(reach - 1)}" fill="none" stroke="#e8edf4" stroke-width="3.2" stroke-linecap="round"/></g>`).join('')}</g>
      <g data-held>${'<use href="#cherry" visibility="hidden"/>'.repeat(HANDS)}</g></g>`;

  // `slip` is what the hands are eased round by as it comes right, so that there is a hand over the middle of each cake
  let slip = 0.5, was = NaN, wasBelt = 0, next = 0;
  const topped = new Map<number, { cherry: boolean; knock: number }>();
  const full = Array<boolean>(HANDS).fill(true);
  const loose = Array.from({ length: LOOSE }, () => ({ live: false, x: 0, y: 0, vx: 0, vy: 0, down: false }));
  return {
    back,
    front,
    go(all, { spring: a, last: b, right: so, dt }) {
      const to = drive.go(all, a), idle = belt.go(all, to);
      spin(all, 'from', -a); spin(all, 'to', -to); spin(all, 'belt', -to); spin(all, 'idle', -idle);
      // the belt's top goes right as the spring goes clockwise, and so do the hands at their lowest as theirs go the other way
      const gone = (-a / TAU) * 3, hands = (b / TAU) * HANDS;
      if (so) { const off = hands + slip - gone; slip -= (off - Math.round(off)) * (1 - Math.exp(-dt * 5)); }
      const now = hands + slip, before = Number.isNaN(was) || Math.abs(now - was) > 1 ? now : was;
      const speed = dt ? ((now - before) * pitch) / dt : 0, pace = dt ? ((gone - wasBelt) * pitch) / dt : 0;
      was = now; wasBelt = gone;
      const cakeOf = (n: number) => { let c = topped.get(n); if (!c) topped.set(n, (c = { cherry: false, knock: 0 })); return c; };
      const lo = Math.min(before, now), hi = Math.max(before, now);
      // each takes a cherry as it passes the spout, a quarter of the way round from the belt
      for (let k = Math.ceil(lo + 1.5 + 1e-9); k <= hi + 1.5; k++) full[mod(k, HANDS)] = true;
      for (let k = Math.ceil(lo + 1e-9); k <= hi; k++) {
        const down = mod(k, HANDS);
        if (!full[down]) continue;
        const n = Math.round(gone), x = (gone - n) * pitch, under = Math.abs(x) < 21;
        full[down] = false;
        if (so && under && Math.abs(x) < 6 && Math.abs(speed - pace) < pace * 0.35) { cakeOf(n).cherry = true; continue; }
        if (under) cakeOf(n).knock = Math.sign(speed - pace) || 1;
        const thrown = Math.max(-150, Math.min(150, speed * 1.1));
        Object.assign(loose[(next = (next + 1) % LOOSE)], { live: true, down: false, x: 0, y: top - 6, vx: under ? thrown + Math.sign(speed - pace) * 24 : thrown * 0.5, vy: under ? -85 : 0 });
      }
      spin(all, 'star', (-now * TAU) / HANDS);
      [...all.querySelector('[data-held]')!.children].forEach((el, i) => { const c = ((i - now) * TAU) / HANDS; show(el, full[i]); set(el, -Math.sin(c) * reach, Math.cos(c) * reach); });
      const first = Math.ceil(gone - (box + 24) / pitch);
      [...all.querySelectorAll('[data-cake]')].forEach((el, i) => {
        const n = first + mod(i - first, N), x = (gone - n) * pitch, c = cakeOf(n), seen = x > oven - 34 && x < box + 24;
        show(el, seen);
        c.knock *= Math.exp(-dt * 5);
        set(el, x, on, c.knock * 11 * Math.cos(gone * 26));
        show(el.querySelector('[data-on]')!, c.cherry && seen);
      });
      for (const n of topped.keys()) if (n < first - 2) topped.delete(n);
      [...all.querySelector('[data-low]')!.children].forEach((el, i) => {
        const c = loose[i], floor = on - 5.4;
        if (c.live) {
          if (c.down) c.x += pace * dt;
          else { c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > floor && c.vy > 0) { c.y = floor; if (c.vy > 90) { c.vy *= -0.35; c.vx *= 0.5; } else c.down = true; } }
          if (c.x < oven - 20 || c.x > box + 20) c.live = false;
        }
        show(el, c.live);
        set(el, c.x, c.y);
      });
    },
  };
}

/**
 * Two trains, each on a toothed ring that carries it round, and the rings cross. The red ring is in the teeth of the
 * spring's cog, and its train never waits. The blue ring is turned by a chain from the player's last cog, and where the
 * red train is in a crossing the blue one is held back while its ring goes on under it. In step, it never has to be.
 */
function trains(world: Lay, spring: V, last: V): Mechanism {
  const RING = 1.375, R = RING * 10 * S, r = R * 0.76, d = r * 0.71, cross = Math.acos(d / r);
  const CARS = 3, long = 13.2 / r, body = CARS * long, room = 0.16, reachOf = (1 + RING) * 10 * S;
  const from = (a: number, b: number) => mod(a - b + Math.PI, TAU) - Math.PI;
  // the red ring over the spring's cog, in its teeth, and the blue one up from that, clear of the last cog
  const lean = -1.55, tilt = -1.5;
  const [sx, sy] = [X(world(spring)[0]), Y(world(spring)[1])];
  const red: V = [sx + Math.cos(lean) * reachOf, sy + Math.sin(lean) * reachOf], blue: V = [red[0] + Math.cos(tilt) * 2 * d, red[1] + Math.sin(tilt) * 2 * d];
  const plateOf = ([x, y]: V): V => [(x - 5) / S + PLATE.x - PLATE.w / 2, PLATE.y + PLATE.h / 2 - (y - 5) / S];
  const pull = chain('pull', world(last), 1, plateOf([blue[0], blue[1] + RAISED]), RING);
  const [mx, my] = [(red[0] + blue[0]) / 2, (red[1] + blue[1]) / 2];
  const sleepers = `<circle r="${f(r)}" fill="none" stroke="#6b5136" stroke-width="11" stroke-dasharray="${f((TAU * r) / 60)} ${f((TAU * r) / 30)}"/>`;
  const rails = [-2.9, 2.9].map((o) => `<circle r="${f(r + o)}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2.4"/><circle r="${f(r + o)}" fill="none" stroke="#dde3ea" stroke-width="1.3"/>`).join('');
  const spot = ([x, y]: V, what: string) => `<g transform="translate(${f(x)} ${f(y)})">${what}</g>`;
  const tree = (x: number, y: number, k: number) => `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><circle cx="1.5" cy="2.5" r="6" fill="#0004"/><circle r="6" fill="#24502a"/><circle cx="-1.6" cy="-1.8" r="3" fill="#3f7a3c"/></g>`;
  const wagon = (c: string) => `<g><rect x="-5.5" y="-4" width="11" height="8" rx="1.3" fill="${c}" stroke="#000a" stroke-width=".7"/><path d="M-3.6 0H3.6" stroke="#fff3" stroke-width="3.6"/></g>`;
  const engine = (c: string, dark: string) => `<g><path d="M-5.5 -4H1.6Q6.6 -4 6.6 0T1.6 4H-5.5Z" fill="${c}" stroke="#000a" stroke-width=".7"/><rect x="-6" y="-4.7" width="5" height="9.4" rx="1" fill="${dark}" stroke="#000a" stroke-width=".7"/><circle cx="2.6" r="1.7" fill="#1a1512"/><circle cx="5.9" r="1.3" fill="#ffe9a8"/></g>`;
  const train = (name: string, c: string, dark: string) => `<g data-train="${name}">${wagon(dark).repeat(CARS - 1)}${engine(c, dark)}</g>`;
  const y = Math.sqrt(R * R - d * d) + 6;
  const signal = (i: number) => `<g transform="translate(0 ${f(i ? y : -y)}) rotate(${f(-deg(tilt) + 90)})"><circle data-glare="${i}" r="21" fill="url(#glare)" opacity="0"/><rect x="-8.5" y="-4.6" width="17" height="9.2" rx="4.6" fill="#15110f" stroke="#c9a05a"/><circle cx="-3.9" r="3" data-stop="${i}"/><circle cx="3.9" r="3" data-clear="${i}"/></g>`;
  const lawn = (grow: number, fill: string) => [red, blue].map((c) => spot(c, `<circle r="${f(R - 7 + grow)}" fill="${fill}"/>`)).join('');
  // the wheels lie under the grass with only their teeth out from it, and what shows of them besides is the way that
  // each has let into the grass, with its sleepers, which is what carries the train
  const way = (c: V, name: string) => spot(c, `<circle r="${f(r)}" fill="none" stroke="#1d150d" stroke-width="12.5"/><g data-spin="${name}">${sleepers}</g>`);
  const back = `${spot([red[0] + 3, red[1] + 7], `<circle r="${f(R - 2)}" fill="#0007"/>`)}${spot([blue[0] + 4, blue[1] + 10], `<circle r="${f(R - 2)}" fill="#0007"/>`)}
    ${spot(red, turner('red', 'brass', teeth(R, 16 * RING), '', 0))}${spot(blue, turner('blue', 'steel', teeth(R, 16 * RING), '', 0))}`;
  const front = `${pull.art}<g transform="translate(${f(X(world(last)[0]))} ${f(Y(world(last)[1]) - RAISED)})">${turner('pull', 'steel', sprocket(1), '', 0.6)}</g>
    ${lawn(1.6, '#15240f')}${lawn(0, '#437038')}<g data-warm opacity="0">${lawn(0, '#a8b04a')}</g>${way(red, 'red')}${way(blue, 'blue')}${spot(red, rails)}${spot(blue, rails)}
    ${tree(red[0] - 11, red[1] + 9, 1.1)}${tree(red[0] + 7, red[1] + 15, 0.8)}${tree(red[0] + 14, red[1] + 2, 0.7)}${tree(blue[0] - 13, blue[1] - 8, 0.8)}${tree(blue[0] + 8, blue[1] - 14, 1.1)}
    <g transform="translate(${f(mx)} ${f(my)}) rotate(${f(deg(tilt))})">${signal(0)}${signal(1)}${train('red', '#ee3d45', '#a3232b')}${train('blue', '#5b9bff', '#2756b8')}</g><g data-puffs>${'<circle fill="#fff"/>'.repeat(5)}</g>`;

  // a train's place is an angle down the screen from the line between the rings' middles, and is of its own middle
  const onRed = [-cross, cross], onBlue = [Math.PI + cross, Math.PI - cross], half = body / 2 + room;
  let at2 = Math.PI * 2, wasRed = NaN, wasBlue = NaN, held = -1, puffed = 0, glide = 0;
  const puffs = Array.from({ length: 5 }, () => ({ age: 9, x: 0, y: 0 }));
  return {
    back,
    front,
    go(all, { spring: a, last: b, dt }) {
      const ringBlue = -pull.go(all, b), n = 16 * RING;
      // in the teeth of the spring's: a tooth of the one is in a gap of the other, on the line between them
      const ringRed = lean + Math.PI - Math.PI / n + (16 / n) * (lean + a);
      spin(all, 'red', ringRed); spin(all, 'blue', ringBlue); spin(all, 'pull', -b);
      const turnRed = Number.isNaN(wasRed) || !dt ? 0 : ringRed - wasRed, turnBlue = Number.isNaN(wasBlue) || !dt ? 0 : from(ringBlue, wasBlue);
      wasRed = ringRed; wasBlue = ringBlue;
      const place = ringRed - tilt, going = Math.sign(turnBlue), wayRed = Math.sign(turnRed) || -1;
      // one that is held goes on being held a little past what would have stopped it, or it would be stopped again at a hair
      const spare = held < 0 ? 0 : 0.12;
      held = -1;
      if (going)
        for (let i = 0; i < 2; i++) {
          // its nose is just short of the crossing, and no more
          const ahead = from(onBlue[i], at2) * going;
          if (ahead < half || ahead > half + 0.1) continue;
          const gap = from(onRed[i], place) * wayRed, travels = 2 * half * Math.min(3, Math.abs(turnRed / turnBlue));
          if (gap > -half - spare && gap < half + travels + spare) held = i;
        }
      if (held < 0) at2 += turnBlue;
      // one whose ring is stopped while it is in a crossing rolls on out of it, since the red does not wait
      if (going) glide = turnBlue / dt;
      else if (onBlue.some((c) => Math.abs(from(c, at2)) < half)) at2 += glide * dt;
      const lay = (name: string, where: number, x: number) =>
        [...all.querySelector(`[data-train="${name}"]`)!.children].forEach((el, i) => { const c = where - (i - (CARS - 1) / 2) * long; set(el, x + r * Math.cos(c), r * Math.sin(c), deg(c) - 90); });
      lay('red', place, -d);
      lay('blue', at2, d);
      for (let i = 0; i < 2; i++) {
        all.querySelector(`[data-stop="${i}"]`)!.setAttribute('fill', held === i ? '#ff4a3a' : '#3a1512');
        all.querySelector(`[data-glare="${i}"]`)!.setAttribute('opacity', held === i ? '1' : '0');
        all.querySelector(`[data-clear="${i}"]`)!.setAttribute('fill', held === i ? '#12301a' : '#59e07a');
      }
      // it blows off steam while it is held
      puffed += dt;
      if (held >= 0 && puffed > 0.2) { puffed = 0; const p = puffs.reduce((p, q) => (q.age > p.age ? q : p)), c = at2 - long + tilt; Object.assign(p, { age: 0, x: blue[0] + r * Math.cos(c), y: blue[1] + r * Math.sin(c) }); }
      [...all.querySelector('[data-puffs]')!.children].forEach((el, i) => { const p = puffs[i]; p.age += dt; el.setAttribute('cx', f(p.x + p.age * 6)); el.setAttribute('cy', f(p.y - p.age * 15)); el.setAttribute('r', f(3 + p.age * 10)); el.setAttribute('opacity', f(Math.max(0, 0.8 - p.age))); });
    },
  };
}

// ---- the two puzzles ----

interface Puzzle { readonly level: Level; readonly name: string; readonly make: (world: Lay, spring: V, last: V) => Mechanism }
const level = (id: string, holes: V[], size: Size, middle: V, sizes: Size[], n: number, d: number): Level =>
  readLevel({ id, name: id, holes, dials: [{ hole: 1, want: { n, d }, tier: 1, size }], middle, tray: { kind: 'parts', sizes }, chains: 0, toy: 'bell' });
const PUZZLES: Puzzle[] = [
  { name: 'A belt of cakes that the spring runs by a chain, and hands with cherries on the last cog, which your cogs have to turn', level: level('cakes', [[3, 0], [0, 0], [3, 3], [0, 3]], 1, [1, 0.5], [1, 2, 2], -1, 2), make: cakes },
  { name: 'Two trains on toothed rings that cross: the spring turns the red one, and your cogs have to turn the blue one', level: level('trains', [[0, 0], [4, 4], [4, 0], [2, 0]], 2, [2.9, 1.5], [1, 1, 2, 2, 3], -1, 1), make: trains },
];

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const icon = (d: string) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;

function puzzle({ level, name, make }: Puzzle, index: number) {
  const game = new Game(new Progress(memoryStore()), {}, { levels: [level], answers: { [level.id]: answers(level, 5) } });
  const world: Lay = ([x, y]) => [PLATE.x + (x - level.middle[0]) * 10, PLATE.y + (y - level.middle[1]) * 10];
  const mech = make(world, level.holes[0] as V, level.holes[1] as V);
  const own = (t: string) => t.replace(/id="(\w+)"/g, `id="$1${index}"`).replace(/url\(#(\w+)\)/g, `url(#$1${index})`).replace(/href="#(\w+)"/g, `href="#$1${index}"`);
  const screw = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><circle r="7" fill="url(#brass)" stroke="#000a"/><path d="M-5 0H5" stroke="#2a1c06" stroke-width="2"/></g>`;
  const foot = 5 + PLATE.h * S;
  const fig = document.createElement('figure');
  fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${name}">${own(`${DEFS}
    <defs><g id="cherry"><circle r="5.4" fill="#d3142c" stroke="#5c0512" stroke-width=".6"/><circle cx="-1.7" cy="-1.8" r="1.5" fill="#ffb3b3"/><path d="M.6 -5Q1.2 -9 4.4 -10.6" fill="none" stroke="#4d7a2c" stroke-width="1.5"/></g></defs>
    <rect x="5" y="5" width="${PLATE.w * S}" height="${PLATE.h * S}" rx="16" fill="url(#plate)" stroke="#000"/><rect x="13" y="13" width="${PLATE.w * S - 16}" height="${PLATE.h * S - 16}" rx="10" fill="none" stroke="#c9a05a" stroke-opacity=".5"/>${screw(28, 28, 20)}${screw(W - 28, 28, 80)}${screw(28, foot - 23, -35)}${screw(W - 28, foot - 23, 10)}
    <rect x="5" y="${TRAY.y}" width="350" height="${TRAY.h}" rx="14" fill="url(#baize)" stroke="#3b3733" stroke-width="3"/>
    <g data-under>${mech.back}</g><g data-holes></g>
    <g data-lower></g><g data-high></g><g data-over>${mech.front}</g><g data-caps></g><g data-tray></g><g data-hand></g><rect width="${W}" height="${H}" fill="#0000"/>`)}</svg><div><button id="back${index}" aria-label="Put every cog back">${icon('M8 2.5a5.5 5.5 0 1 1-5.2 3.7h1.9A3.7 3.7 0 1 0 8 4.3v2.2L4.4 3.4 8 .3z')}</button><button id="stop${index}"></button></div>`;
  document.getElementById('all')!.append(fig);
  const svg = fig.querySelector('svg')!, layer = (n: string) => svg.querySelector(`[data-${n}]`)!;

  // ---- the plate ----
  const turns: { el: Element; hole: number; tier: Tier; light: SVGElement | null }[] = [];
  const made = (html: string) => { const g = document.createElementNS(NS, 'g'); g.innerHTML = own(html); return g; };
  let lights = 0;
  /** A cog drawn, with a light of its own that stays where the lamp is as it goes round. */
  const cogOf = (size: Size, metal: string, k = 1) => {
    const g = made(cog(size, metal, k)), lit = g.querySelector('g[data-turn] path')!, grad = svg.querySelector(`#${metal}${index}`)!.cloneNode(true) as SVGElement;
    grad.id = `${metal}${index}-${lights++}`; g.prepend(grad); lit.setAttribute('fill', `url(#${grad.id})`);
    return { g, grad };
  };
  const turnTo = (g: Element, grad: Element | null, a: number) => { const deg = f((-a * 360) / TAU); g.querySelectorAll('[data-turn]').forEach((el) => el.setAttribute('transform', `rotate(${deg})`)); grad?.setAttribute('gradientTransform', `rotate(${f((a * 360) / TAU)} .5 .5)`); };
  function lay() {
    for (const n of ['lower', 'high', 'caps', 'holes']) layer(n).replaceChildren();
    turns.length = 0;
    const own2 = fixed(level);
    level.holes.forEach((_, i) => { const [x, y] = holeAt(level, i); const g = made(`<circle r="11" fill="url(#brass)" stroke="#0009"/><circle r="6" fill="#0d0b0a"/>`); g.setAttribute('transform', `translate(${f(X(x))} ${f(Y(y))})`); layer('holes').append(g); });
    for (const p of [...own2, ...game.placed.filter((q) => 'hole' in q)] as { hole: number; tier: Tier; size: Size }[]) {
      const [x, y] = holeAt(level, p.hole), { g, grad } = cogOf(p.size, p.tier ? 'steel' : 'brass');
      g.setAttribute('transform', `translate(${f(X(x))} ${f(Y(y) - p.tier * RAISED)})`);
      if (p.tier) g.querySelector('[data-shade]')!.setAttribute('transform', 'translate(5 12)');
      layer(p.tier ? 'high' : 'lower').append(g);
      turns.push({ el: g, hole: p.hole, tier: p.tier, light: grad });
    }
    const tops = new Map<number, number>();
    for (const t of turns) tops.set(t.hole, Math.max(tops.get(t.hole) ?? 0, t.tier));
    for (const [hole, tier] of tops) { const [x, y] = holeAt(level, hole), g = made(hole === 0 ? cap('ruby', 11) : hole === 1 ? cap('sapphire', 11) : cap('steel', 6)); g.setAttribute('transform', `translate(${f(X(x))} ${f(Y(y) - tier * RAISED)})`); layer('caps').append(g); }
    // the tray: each size there is, one behind another where there are more than one
    layer('tray').replaceChildren();
    spots.forEach(({ size, x, y }) => { const n = game.left(size); for (let i = n - 1; i >= 0; i--) { const { g } = cogOf(size, 'brass', IN_TRAY); g.setAttribute('transform', `translate(${f(x + i * 9)} ${f(y - i * 7)})`); g.append(made(cap('steel', 4))); layer('tray').append(g); } });
  }
  const IN_TRAY = 0.46, kinds = [...new Set(level.tray.kind === 'parts' ? level.tray.sizes : [])].sort() as Size[];
  const wide = kinds.reduce((sum, k) => sum + k * 35 + 34, -34);
  let left = (W - wide) / 2 - 3;
  const spots = kinds.map((size) => { const x = left + size * 17.5; left += size * 35 + 34; return { size, x, y: TRAY.y + TRAY.h / 2 + 3 }; });

  // ---- the hand: a cog is dragged, or tapped and then a hole ----
  const point = (e: PointerEvent): V => { const b = svg.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]; };
  let drag: { size: Size; x: number; y: number; x0: number; y0: number; id: number; from: { hole: number; tier: Tier } | null } | null = null;
  let armed: Size | null = null;
  const LIFT = 34;
  const holeNear = (x: number, y: number, size: Size) => { let best: number | null = null, least = 34; level.holes.forEach((_, i) => { if (i < 2) return; const [a, b] = holeAt(level, i), d = Math.hypot(X(a) - x, Y(b) - y); if (d < least && typeof game.landing(size, i) === 'number') [best, least] = [i, d]; }); return best as number | null; };
  function hand() {
    const h = layer('hand'); h.replaceChildren();
    const size = drag?.size ?? armed;
    if (size === null) return;
    for (let i = 2; i < level.holes.length; i++) if (typeof game.landing(size, i) === 'number') { const [x, y] = holeAt(level, i); h.append(made(`<circle cx="${f(X(x))}" cy="${f(Y(y))}" r="15" fill="none" stroke="#ffe08a" stroke-width="3"/>`)); }
    if (!drag) { const s = spots.find((q) => q.size === size)!; h.append(made(`<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${size * 19 + 6}" fill="none" stroke="#ffe08a" stroke-width="2.5"/>`)); return; }
    const over = holeNear(drag.x, drag.y - LIFT, size) ?? holeNear(drag.x, drag.y, size);
    const { g } = cogOf(size, over !== null && game.landing(size, over) === 1 ? 'steel' : 'brass');
    const [x, y] = over === null ? [drag.x, drag.y - LIFT] : [X(holeAt(level, over)[0]), Y(holeAt(level, over)[1])];
    g.setAttribute('transform', `translate(${f(x)} ${f(y)})`); g.setAttribute('opacity', '.88'); g.append(made(cap('steel', 6))); h.append(g);
  }
  svg.addEventListener('pointerdown', (e) => {
    if (drag) return;
    const [x, y] = point(e), spot = spots.find((s) => Math.hypot(x - s.x - 4, y - s.y) < Math.max(26, s.size * 19 + 8) && game.left(s.size) > 0);
    if (spot) { game.take(spot.size); drag = { size: spot.size, x, y, x0: x, y0: y, id: e.pointerId, from: null }; }
    else {
      if (armed !== null) { const hole = holeNear(x, y, armed); if (hole !== null) { game.take(armed); game.drop(hole); armed = null; lay(); hand(); return; } }
      const on = [...(game.placed as { hole: number; tier: Tier; size: Size }[])].sort((a, b) => b.tier - a.tier || a.size - b.size).find((p) => { const [a, b] = holeAt(level, p.hole); return Math.hypot(X(a) - x, Y(b) - p.tier * RAISED - y) < p.size * 10 * S + 3; });
      if (!on) { armed = null; hand(); return; }
      game.takeOff(on.hole, on.tier); drag = { size: on.size, x, y: y + LIFT, x0: x, y0: y + LIFT, id: e.pointerId, from: { hole: on.hole, tier: on.tier } };
    }
    armed = null; svg.setPointerCapture(e.pointerId); lay(); hand(); e.preventDefault();
  });
  // everything is pressed through the clear sheet over it, since a touch whose own cog is drawn again is lost;
  // a finger that has taken a cog up does not move the page, and one on the bare plate does
  svg.addEventListener('touchstart', (e) => { if (drag) e.preventDefault(); }, { passive: false });
  svg.addEventListener('pointermove', (e) => { if (drag?.id !== e.pointerId) return; const [x, y] = point(e); drag.x = x; drag.y = y + (drag.from ? LIFT : 0); hand(); });
  const up = (e: PointerEvent, off: boolean) => {
    if (drag?.id !== e.pointerId) return;
    const { size, x, y, x0, y0, from } = drag, tapped = Math.hypot(x - x0, y - y0) < 9;
    drag = null;
    if (off) game.putBack();
    else if (tapped && from) { game.putBack(); game.move(from, { hole: from.hole, tier: (1 - from.tier) as Tier }); }
    else if (tapped) { game.drop(null); armed = size; }
    else game.drop(holeNear(x, y - LIFT, size) ?? holeNear(x, y, size));
    lay(); hand();
  };
  svg.addEventListener('pointerup', (e) => up(e, false));
  svg.addEventListener('pointercancel', (e) => up(e, true));

  // ---- as it goes ----
  let on = !still, glow = 0;
  const [backButton, stop] = fig.querySelectorAll('button');
  const say = () => { stop.innerHTML = icon(on ? 'M3 2h3.6v12H3zM9.4 2H13v12H9.4z' : 'M3.5 1.5l10 6.5-10 6.5z'); stop.setAttribute('aria-label', on ? 'Stop' : 'Start'); };
  stop.addEventListener('click', () => { on = !on; say(); });
  backButton.addEventListener('click', () => { armed = null; game.restart(); lay(); hand(); });
  const me = {
    game, level, lay,
    get on() { return on; },
    step(dt: number) {
      game.step(dt * QUICK);
      const { motion } = game, turned = motion.angle(1, level.dials[0].tier);
      for (const { el, hole, tier, light } of turns) turnTo(el, light, hole === 0 ? motion.spring : motion.angle(hole, tier));
      mech.go(svg, { spring: motion.spring, last: turned, right: game.solved, dt });
      glow += ((game.solved ? 1 : 0) - glow) * (1 - Math.exp(-dt * 3));
      layer('warm').setAttribute('opacity', f(glow * 0.6));
    },
  };
  lay(); say(); me.step(0);
  return me;
}

const shown = PUZZLES.map(puzzle);
let last = performance.now();
const tick = (t: number) => {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!(window as { held?: boolean }).held) for (const me of shown) if (me.on) me.step(dt);
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
(window as { sketches?: unknown }).sketches = shown;
