/**
 * A sketch, and no part of the game: two small puzzles with no dial, where the spring runs half of a mechanism and the
 * player's cogs have to run the other half in step with it. A belt of cakes, and an arm that puts a cherry on each; two
 * trains whose tracks cross. The rules of the cogs are the game's own, from src/.
 *
 * Made into together.html by together.mjs.
 */
import { Game } from '../../src/game';
import { readLevel, type Level, type Size } from '../../src/level';
import { memoryStore, Progress } from '../../src/progress';
import { answers } from '../../src/solve';
import { stand, type Stand } from '../../src/stand';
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
<linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>`;

// ---- a mechanism ----

/** What a mechanism is told each frame: how far each half has gone, in turns, clockwise being up; and whether the two go together. */
interface Told {
  readonly spring: number;
  readonly yours: number;
  readonly right: boolean;
  readonly dt: number;
}
interface Mechanism {
  readonly back: string;
  readonly art: string;
  go(root: Element, told: Told): void;
}
const set = (el: Element, x: number, y: number, a = 0, k = 1) =>
  el.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(a)})${k === 1 ? '' : ` scale(${f(k)})`}`);
const show = (el: Element, on: boolean) => el.setAttribute('visibility', on ? 'visible' : 'hidden');

/**
 * Cakes on a belt that the spring runs, and a wheel of six hands that the player's cogs turn. A cherry stays on a cake
 * only where the hand goes along with it, at its speed and over its middle: else it is thrown on ahead, or dragged off
 * behind. `ratio` is how many turns the hands have to go to one of the spring's.
 */
function cakes(R: number, ratio: number): Mechanism {
  const HANDS = 6, reach = R * 0.44, pitch = (TAU * reach) / HANDS, roller = reach * ratio;
  const cy = -R * 0.2, belt = cy + reach + R * 0.29, top = cy + reach + 3.6;
  const N = 7, LOOSE = 26;
  const cake = `<g data-cake visibility="hidden"><path d="M-10.5 0V-8.5Q-10.5 -10 -9 -10H9Q10.5 -10 10.5 -8.5V0Z" fill="#c98a4a"/><path d="M-10.5 -5.2H10.5V-3.2H-10.5Z" fill="#fff1d8"/><path d="M-11.3 -9Q-11.3 ${f(top - belt)} -8 ${f(top - belt)}H8Q11.3 ${f(top - belt)} 11.3 -9Q11.3 -6.6 9.4 -6.6T7 -8.4T4.6 -6.2T1.8 -8.2T-1.2 -5.8T-4 -8.2T-6.8 -6.4T-9.2 -8Q-11.3 -7 -11.3 -9Z" fill="#f7a8b8"/><path d="M-8.5 ${f(top - belt + 1.6)}H3" stroke="#ffd9e0" stroke-width="1.4" stroke-linecap="round"/><g data-on transform="translate(0 ${f(top - belt - 3.2)})" visibility="hidden"><use href="#cherry"/></g></g>`;
  const back = `<rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" fill="url(#room)"/><g fill="#0002">${[-3, -2, -1, 0, 1, 2, 3].map((i) => `<rect x="${i * 20 - 1}" y="${-R}" width="2" height="${R * 1.5}"/>`).join('')}</g><path d="M${-R} ${belt + 12}H${R}V${R}H${-R}Z" fill="#17232a"/>`;
  const art = `
    <g data-rollers>${[-1.15, 0, 1.15].map((i) => `<g transform="translate(${f(i * roller * 3)} ${f(belt + roller)})"><g data-roll><circle r="${f(roller)}" fill="url(#ruby)" stroke="#0008"/><path d="M${f(-roller * 0.75)} 0H${f(roller * 0.75)}M0 ${f(-roller * 0.75)}V${f(roller * 0.75)}" stroke="#ffc9c4" stroke-opacity=".75" stroke-width="1.6"/></g></g>`).join('')}</g>
    <path d="M${-R} ${belt + 1.4}H${R}" stroke="#171310" stroke-width="3.4"/><path data-belt d="M${-R - 40} ${belt + 1.2}H${R + 40}" stroke="#8a7a66" stroke-width="1.6" stroke-dasharray="3 ${f(pitch / 4 - 3)}"/>
    <g data-cakes>${cake.repeat(N)}</g>
    <path d="M-9 ${-R}L-5.5 ${f(cy - reach - 9)}H5.5L9 ${-R}Z" fill="url(#brass)" stroke="#0007"/>
    <g transform="translate(0 ${f(cy)})"><g data-star>${Array.from({ length: HANDS }, (_, i) => `<g transform="rotate(${(i * 360) / HANDS})"><path d="M0 6V${f(reach - 6)}" stroke="#d7dde6" stroke-width="2.6"/><path d="M-4 ${f(reach - 1)}Q-4.6 ${f(reach - 6.5)} 0 ${f(reach - 6.5)}T4 ${f(reach - 1)}" fill="none" stroke="#d7dde6" stroke-width="2.2" stroke-linecap="round"/></g>`).join('')}</g>${cap('sapphire', 6)}</g>
    <g data-held>${'<use href="#cherry" visibility="hidden"/>'.repeat(HANDS)}</g><g data-loose>${'<use href="#cherry" visibility="hidden"/>'.repeat(LOOSE)}</g>`;

  // `slip` is what the hands are eased on by, so that where the two go together a hand is over the middle of each cake
  let slip = 0.5, was = NaN, wasBelt = 0, next = 0;
  const on = new Map<number, { cherry: boolean; knock: number }>();
  const full = Array<boolean>(HANDS).fill(true);
  const loose = Array.from({ length: LOOSE }, () => ({ live: false, x: 0, y: 0, vx: 0, vy: 0, down: false }));
  return {
    back,
    art,
    go(root, { spring, yours, right, dt }) {
      // the belt's top goes right as the spring goes clockwise, and so do the hands at their lowest as theirs go the other way
      const gone = (spring * TAU * roller) / pitch, hands = -yours * HANDS;
      if (right) { const off = hands + slip - gone; slip -= (off - Math.round(off)) * (1 - Math.exp(-dt * 5)); }
      const now = hands + slip, before = Number.isNaN(was) ? now : was;
      const speed = dt ? ((now - before) * pitch) / dt : 0, pace = dt ? ((gone - wasBelt) * pitch) / dt : 0;
      was = now; wasBelt = gone;
      const knownCake = (n: number) => { let c = on.get(n); if (!c) on.set(n, (c = { cherry: false, knock: 0 })); return c; };
      // a hand is at its lowest each time `now` comes to a whole number, and at its highest three along from that
      const lo = Math.min(before, now), hi = Math.max(before, now);
      for (let k = Math.ceil(lo + 1e-9); k <= hi; k++) {
        const down = mod(k, HANDS), up = mod(k + HANDS / 2, HANDS);
        full[up] = true;
        if (!full[down]) continue;
        const n = Math.round(gone), x = (gone - n) * pitch, under = Math.abs(x) < 11.5;
        full[down] = false;
        if (right && under && Math.abs(x) < 3.5 && Math.abs(speed - pace) < pace * 0.35) { knownCake(n).cherry = true; continue; }
        if (under) knownCake(n).knock = Math.sign(speed - pace) || 1;
        const c = loose[(next = (next + 1) % LOOSE)];
        const thrown = Math.max(-95, Math.min(95, speed * 1.1));
        Object.assign(c, { live: true, down: false, x: 0, y: top - 3.6, vx: under ? thrown + Math.sign(speed - pace) * 14 : thrown * 0.5, vy: under ? -52 : 0 });
      }
      const star = root.querySelector('[data-star]')!;
      // hand i hangs lowest where `now` + i is a whole number of rounds
      star.setAttribute('transform', `rotate(${f((-now * 360) / HANDS)})`);
      [...root.querySelector('[data-held]')!.children].forEach((el, i) => {
        const a = ((i - now) * TAU) / HANDS;
        show(el, full[i]);
        el.setAttribute('transform', `translate(${f(-Math.sin(a) * reach)} ${f(cy + Math.cos(a) * reach)})`);
      });
      const first = Math.ceil(gone - R / pitch - 0.7);
      [...root.querySelectorAll('[data-cake]')].forEach((el, i) => {
        const n = first + mod(i - first, N), x = (gone - n) * pitch;
        const c = knownCake(n);
        show(el, Math.abs(x) < R + 14);
        c.knock *= Math.exp(-dt * 5);
        set(el, x, belt, c.knock * 16 * Math.cos(gone * 26));
        show(el.querySelector('[data-on]')!, c.cherry && Math.abs(x) < R + 14);
      });
      for (const n of on.keys()) if (n < first - 2) on.delete(n);
      [...root.querySelector('[data-loose]')!.children].forEach((el, i) => {
        const c = loose[i];
        if (c.live) {
          if (c.down) c.x += pace * dt;
          else { c.vy += 330 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > belt - 3.4 && c.vy > 0) { c.y = belt - 3.4; if (c.vy > 60) { c.vy *= -0.35; c.vx *= 0.5; } else c.down = true; } }
          if (Math.abs(c.x) > R + 6) c.live = false;
        }
        show(el, c.live);
        el.setAttribute('transform', `translate(${f(c.x)} ${f(c.y)})`);
      });
      root.querySelector('[data-belt]')!.setAttribute('stroke-dashoffset', f(-gone * pitch));
      root.querySelectorAll('[data-roll]').forEach((el) => el.setAttribute('transform', `rotate(${f(spring * 360)})`));
    },
  };
}

/**
 * Two trains on two rounds of track that cross twice. The spring runs the red one, which never waits. The player's cogs
 * run the blue one, which has to stop short of a crossing for as long as the red is in it, and then hurry on to where
 * its cog has got to. In step, and the right way round, they go through by turns.
 */
function trains(R: number, ratio: number): Mechanism {
  const r = R * 0.53, d = R * 0.34, cross = Math.acos(d / r);
  const CARS = 3, long = 11.5 / r, body = CARS * long, room = 0.2;
  const track = (x: number) => `<g transform="translate(${f(x)} 0)"><circle r="${f(r)}" fill="none" stroke="#5b4a35" stroke-width="9" stroke-dasharray="2.2 3.1"/>${[-2.7, 2.7].map((o) => `<circle r="${f(r + o)}" fill="none" stroke="#c4ccd4" stroke-width="1.2"/>`).join('')}</g>`;
  const engine = (c: string, dark: string) => `<path d="M-5 -3.6H1.5Q6 -3.6 6 0T1.5 3.6H-5Z" fill="${c}" stroke="#0009" stroke-width=".7"/><rect x="-5.4" y="-4.2" width="4.6" height="8.4" rx="1" fill="${dark}" stroke="#0009" stroke-width=".7"/><circle cx="2.4" r="1.5" fill="#1a1512"/><circle cx="5.4" r="1.1" fill="#ffe9a8"/>`;
  const wagon = (c: string) => `<rect x="-5" y="-3.7" width="10" height="7.4" rx="1.2" fill="${c}" stroke="#0009" stroke-width=".7"/><path d="M-3.4 0H3.4" stroke="#0004" stroke-width="3.4"/>`;
  const train = (name: string, c: string, dark: string) => `<g data-${name}>${wagon(dark)
    .replace(/^/, '<g>')
    .concat('</g>')
    .repeat(CARS - 1)}<g>${engine(c, dark)}</g></g>`;
  const tree = (x: number, y: number, k: number) => `<g transform="translate(${f(x * R)} ${f(y * R)}) scale(${k})"><circle cx="1.5" cy="2.5" r="6" fill="#0004"/><circle r="6" fill="#24502a"/><circle cx="-1.6" cy="-1.8" r="3" fill="#3f7a3c"/></g>`;
  const back = `<rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" fill="url(#grass)"/>${tree(-0.3, -0.02, 1)}${tree(0.36, 0.1, 0.9)}${tree(0.28, -0.14, 0.7)}${tree(-0.02, -0.78, 0.9)}${tree(0.1, 0.76, 1)}${tree(-0.12, 0.7, 0.7)}`;
  const y = Math.sin(cross) * r;
  const signal = (i: number) => `<g transform="translate(0 ${f((i ? 1 : -1) * (y + 15))})"><circle data-glare="${i}" r="19" fill="url(#glare)" opacity="0"/><rect x="-7.5" y="-4" width="15" height="8" rx="4" fill="#15110f" stroke="#c9a05a" stroke-width=".8"/><circle cx="-3.4" r="2.6" data-stop="${i}"/><circle cx="3.4" r="2.6" data-clear="${i}"/></g>`;
  const art = `${track(-d)}${track(d)}${signal(0)}${signal(1)}${train('red', '#d8323a', '#8c1c22')}${train('blue', '#3f7fe8', '#1f4694')}<g data-puffs>${'<circle fill="#fff"/>'.repeat(5)}</g>`;

  // angles are down the screen from the right, and each is where the train's middle is
  let slip = 0, seen = NaN, waits = 0, lag = 0;
  const puffs = Array.from({ length: 5 }, () => ({ age: 9, x: 0, y: 0 }));
  let puffed = 0, last = 0;
  /** Where each crossing is on each round: the upper, and then the lower. */
  const onRed = [-cross, cross], onBlue = [Math.PI + cross, Math.PI - cross];
  const from = (a: number, b: number) => mod(a - b + Math.PI, TAU) - Math.PI;
  return {
    back,
    art,
    go(root, { spring, yours, right, dt }) {
      const red = spring * TAU, blue = (yours * TAU) / Math.abs(ratio);
      // as they should go, one is as far one way round as the other is the other
      if (right) { const off = from(blue + slip, -red); slip -= off * (1 - Math.exp(-dt * 3)); }
      const to = blue + slip + Math.PI;
      const wanted = to - Math.PI;
      if (Number.isNaN(seen)) seen = wanted;
      const way = Math.sign(wanted - last) || 1, pace = dt ? Math.abs(wanted - last) / dt : 0;
      last = wanted;
      // on toward where its cog has got to, but not into a crossing that the red is in, or will be before it is through
      const redPace = 0.9 * QUICK, hurry = Math.max(pace * 2.2, 1.6);
      let step = Math.min(Math.abs(wanted - seen), (Math.abs(wanted - seen) > 0.02 ? hurry : pace) * dt) * (Math.sign(wanted - seen) || 1);
      if (Math.abs(wanted - seen) < 0.02) step = wanted - seen;
      const half = body / 2;
      waits = -1;
      for (let i = 0; i < 2; i++) {
        const ahead = from(onBlue[i], seen) * way;
        // its nose is just short of the crossing, and no more
        if (ahead < half + room || ahead > half + room + 0.12) continue;
        const time = (body + 2 * room) / Math.max(pace, hurry * 0.8), gap = from(onRed[i], red);
        const clear = gap < -(half + room) || gap > half + room + redPace * time;
        if (!clear) { waits = i; step = 0; }
      }
      lag = Math.abs(wanted - seen);
      // a whole round behind is where it was
      if (lag > TAU) seen += Math.sign(wanted - seen) * TAU;
      seen += step;
      const lay = (name: string, a: number, x: number, forward: number) =>
        [...root.querySelector(`[data-${name}]`)!.children].forEach((el, i) => {
          const b = a + forward * (i - (CARS - 1) / 2) * long;
          set(el, x + r * Math.cos(b), r * Math.sin(b), (b * 360) / TAU + forward * 90);
        });
      lay('red', red, -d, 1);
      lay('blue', seen, d, -1);
      for (let i = 0; i < 2; i++) {
        root.querySelector(`[data-stop="${i}"]`)!.setAttribute('fill', waits === i ? '#ff4a3a' : '#3a1512');
        root.querySelector(`[data-glare="${i}"]`)!.setAttribute('opacity', waits === i ? '1' : '0');
        root.querySelector(`[data-clear="${i}"]`)!.setAttribute('fill', waits === i ? '#12301a' : '#59e07a');
      }
      // it blows off steam while it is made to wait
      puffed += dt;
      if (waits >= 0 && puffed > 0.2) { puffed = 0; const p = puffs.reduce((a, b) => (b.age > a.age ? b : a)), b = seen - long; Object.assign(p, { age: 0, x: d + r * Math.cos(b), y: r * Math.sin(b) }); }
      [...root.querySelector('[data-puffs]')!.children].forEach((el, i) => { const p = puffs[i]; p.age += dt; el.setAttribute('cx', f(p.x + p.age * 5)); el.setAttribute('cy', f(p.y - p.age * 13)); el.setAttribute('r', f(2.4 + p.age * 8)); el.setAttribute('opacity', f(Math.max(0, 0.75 - p.age))); });
    },
  };
}

// ---- the two puzzles ----

interface Puzzle { readonly level: Level; readonly name: string; make(R: number): Mechanism }
const level = (id: string, holes: V[], size: Size, middle: V, sizes: Size[], n: number, d: number): Level =>
  readLevel({ id, name: id, holes, dials: [{ hole: 1, want: { n, d }, tier: 1, size }], middle, tray: { kind: 'parts', sizes }, chains: 0, toy: 'bell' });
const PUZZLES: Puzzle[] = [
  { name: 'A belt of cakes that the spring runs, and a wheel of hands with cherries that your cogs have to turn', level: level('cakes', [[3, 3], [0, 3], [3, 0], [0, 0]], 1, [1.5, 3], [1, 2, 2], -1, 2), make: (R) => cakes(R, 0.5) },
  { name: 'Two trains on tracks that cross: the spring runs the red one, and your cogs have to run the blue one', level: level('trains', [[0, 0], [4, 4], [4, 0], [2, 0]], 2, [3, 1.5], [1, 1, 2, 2, 3], -1, 1), make: (R) => trains(R, 1) },
];

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const icon = (d: string) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;

function puzzle({ level, name, make }: Puzzle, index: number) {
  const game = new Game(new Progress(memoryStore()), {}, { levels: [level], answers: { [level.id]: answers(level, 5) } });
  const place: Stand = stand(level)!, R = place.r * S * 0.93, mech = make(R);
  const own = (t: string) => t.replace(/id="(\w+)"/g, `id="$1${index}"`).replace(/url\(#(\w+)\)/g, `url(#$1${index})`).replace(/href="#(\w+)"/g, `href="#$1${index}"`);
  const [cx, cy] = [X(place.x), Y(place.y)];
  const spring = holeAt(level, 0), out = holeAt(level, 1);
  /** A shaft along the plate from a hole to the frame, with a line on it that goes round as it does. */
  const shaft = ([x, y]: readonly [number, number], who: string) => {
    const dx = cx - X(x), dy = cy - Y(y), long = Math.hypot(dx, dy) - place.r * S * 0.97;
    return `<g transform="translate(${f(X(x))} ${f(Y(y))}) rotate(${f((Math.atan2(dy, dx) * 360) / TAU - 90)})"><rect x="-3" y="2" width="11" height="${f(long)}" fill="#0006"/><rect x="-5" width="10" height="${f(long)}" fill="url(#copper)" stroke="#0008" stroke-width=".6"/><g data-shaft="${who}"><path d="M0 0V${f(long)}" stroke="${who === 'spring' ? '#ff8a7c' : '#8fc0ff'}" stroke-width="2.2"/><path d="M0 0V${f(long)}" stroke="${who === 'spring' ? '#ff8a7c' : '#8fc0ff'}" stroke-width="2.2"/></g></g>`;
  };
  const bolts = Array.from({ length: 8 }, (_, i) => `<circle cx="${f(Math.cos((i / 8) * TAU + 0.2) * place.r * S)}" cy="${f(Math.sin((i / 8) * TAU + 0.2) * place.r * S)}" r="2.3" fill="#e0b56a" stroke="#0007" stroke-width=".6"/>`).join('');
  const screw = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><circle r="7" fill="url(#brass)" stroke="#000a"/><path d="M-5 0H5" stroke="#2a1c06" stroke-width="2"/></g>`;
  const foot = 5 + PLATE.h * S;
  const fig = document.createElement('figure');
  fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${name}">${own(`${DEFS}
    <defs><g id="cherry"><circle r="3.5" fill="#d3142c"/><circle cx="-1.1" cy="-1.2" r="1" fill="#ffb3b3"/><path d="M.4 -3.2Q.8 -6 3 -7" fill="none" stroke="#4d7a2c" stroke-width="1"/></g><clipPath id="hole"><circle r="${f(R)}"/></clipPath></defs>
    <rect x="5" y="5" width="${PLATE.w * S}" height="${PLATE.h * S}" rx="16" fill="url(#plate)" stroke="#000"/><rect x="13" y="13" width="${PLATE.w * S - 16}" height="${PLATE.h * S - 16}" rx="10" fill="none" stroke="#c9a05a" stroke-opacity=".5"/>${screw(28, 28, 20)}${screw(W - 28, 28, 80)}${screw(28, foot - 23, -35)}${screw(W - 28, foot - 23, 10)}
    <rect x="5" y="${TRAY.y}" width="350" height="${TRAY.h}" rx="14" fill="url(#baize)" stroke="#3b3733" stroke-width="3"/>
    ${shaft(spring, 'spring')}${shaft(out, 'yours')}
    <g data-holes></g>
    <g transform="translate(${f(cx)} ${f(cy)})"><circle r="${f(place.r * S + 5)}" cx="3" cy="5" fill="#0007"/><g clip-path="url(#hole)"><g>${mech.back}</g><circle data-warm r="${f(R * 1.2)}" fill="url(#warm)" opacity="0"/><g data-mech>${mech.art}</g><circle r="${f(R)}" fill="url(#gloss)"/><circle r="${f(R - 1)}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="5"/></g><circle data-frame r="${f(place.r * S)}" fill="none" stroke="url(#brass)" stroke-width="${f(place.r * S * 0.12)}"/><circle r="${f(place.r * S * 1.06)}" fill="none" stroke="#0007"/>${bolts}</g>
    <g data-low></g><g data-high></g><g data-caps></g><g data-tray></g><g data-hand></g><rect width="${W}" height="${H}" fill="#0000"/>`)}</svg><div><button id="back${index}" aria-label="Put every cog back">${icon('M8 2.5a5.5 5.5 0 1 1-5.2 3.7h1.9A3.7 3.7 0 1 0 8 4.3v2.2L4.4 3.4 8 .3z')}</button><button id="stop${index}"></button></div>`;
  document.getElementById('all')!.append(fig);
  const svg = fig.querySelector('svg')!, layer = (n: string) => svg.querySelector(`[data-${n}]`)!;
  const mechRoot = layer('mech');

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
    for (const n of ['low', 'high', 'caps', 'holes']) layer(n).replaceChildren();
    turns.length = 0;
    const own2 = fixed(level);
    level.holes.forEach((_, i) => { const [x, y] = holeAt(level, i); const g = made(`<circle r="11" fill="url(#brass)" stroke="#0009"/><circle r="6" fill="#0d0b0a"/>`); g.setAttribute('transform', `translate(${f(X(x))} ${f(Y(y))})`); layer('holes').append(g); });
    for (const p of [...own2, ...game.placed.filter((q) => 'hole' in q)] as { hole: number; tier: Tier; size: Size }[]) {
      const [x, y] = holeAt(level, p.hole), { g, grad } = cogOf(p.size, p.tier ? 'steel' : 'brass');
      g.setAttribute('transform', `translate(${f(X(x))} ${f(Y(y) - p.tier * 5)})`);
      if (p.tier) g.querySelector('[data-shade]')!.setAttribute('transform', 'translate(5 12)');
      layer(p.tier ? 'high' : 'low').append(g);
      turns.push({ el: g, hole: p.hole, tier: p.tier, light: grad });
    }
    const tops = new Map<number, number>();
    for (const t of turns) tops.set(t.hole, Math.max(tops.get(t.hole) ?? 0, t.tier));
    for (const [hole, tier] of tops) { const [x, y] = holeAt(level, hole), g = made(hole === 0 ? cap('ruby', 11) : hole === 1 ? cap('sapphire', 11) : cap('steel', 6)); g.setAttribute('transform', `translate(${f(X(x))} ${f(Y(y) - tier * 5)})`); layer('caps').append(g); }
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
      const on = [...(game.placed as { hole: number; tier: Tier; size: Size }[])].sort((a, b) => b.tier - a.tier || a.size - b.size).find((p) => { const [a, b] = holeAt(level, p.hole); return Math.hypot(X(a) - x, Y(b) - p.tier * 5 - y) < p.size * 10 * S + 3; });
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
  const shafts = [...svg.querySelectorAll('[data-shaft]')];
  const me = {
    game, level, lay,
    get on() { return on; },
    step(dt: number) {
      game.step(dt * QUICK);
      const { motion } = game, spring = -motion.spring / TAU, yours = -motion.dials[0].hand / TAU;
      for (const { el, hole, tier, light } of turns) turnTo(el, light, hole === 0 ? motion.spring : motion.angle(hole, tier));
      mech.go(mechRoot, { spring, yours, right: game.solved, dt });
      // two lines on opposite sides of each shaft, seen only while they are on the near side
      for (const el of shafts) { const a = (el.getAttribute('data-shaft') === 'spring' ? spring : yours) * TAU * 1.5; [...el.children].forEach((line, i) => { const b = a + i * Math.PI, near = Math.cos(b); line.setAttribute('transform', `translate(${f(Math.sin(b) * 4)} 0)`); line.setAttribute('opacity', f(Math.max(0, near) * 0.9)); }); }
      glow += ((game.solved ? 1 : 0) - glow) * (1 - Math.exp(-dt * 3));
      layer('warm').setAttribute('opacity', f(glow));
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
