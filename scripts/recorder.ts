/**
 * What a player did and what the game made of it, written down as it
 * happens: put on the page by `sessions.ts` for `npm run record`, and never
 * on the page that is built. The game knows nothing of it. It listens at the
 * window, after the game has had each event, and reads the game through its
 * test API, so a line says where the pointer was and what was then in the
 * hand, over which hole, and on the plate.
 */
import type { GameApi } from '../src/debug';
import { SPRING_TALLY_KEY, STAMP_TALLY_KEY, STEP_TALLY_KEY, TALLY_KEY } from '../src/tally';

/** How often what has happened is sent, in milliseconds, and the most lines kept while there is nowhere to send them. */
const EVERY = 1000;
export const MOST_LINES = 5000;
/** A wait between frames longer than this, in milliseconds, is written down: a hand feels it. */
const GAP = 100;

/** The lines not yet sent. */
export class Lines {
  private lines: string[] = [];
  private lost = 0;

  constructor(private readonly now: () => number) {}

  add(what: string, more: object = {}) {
    if (this.lines.length >= MOST_LINES) {
      this.lines.shift();
      this.lost++;
    }
    this.lines.push(JSON.stringify({ t: Math.round(this.now()), what, ...more }));
  }

  /** All there is, a line each, and none of it kept; empty where there is nothing. */
  take(): string {
    if (this.lost) this.lines.unshift(JSON.stringify({ t: Math.round(this.now()), what: 'lost', lines: this.lost }));
    const all = this.lines.map((line) => `${line}\n`).join('');
    this.lines = [];
    this.lost = 0;
    return all;
  }
}

/** What is read, where it is not what it was when it was last asked for, and null where it is. */
export function changed(read: () => string | null): () => string | null {
  let was: string | null = null;
  return () => {
    const now = read();
    if (now === was) return null;
    return (was = now);
  };
}

/** What is in the hand, and where the last thing done left the plate. */
function hand(game: GameApi) {
  const { held, heldChain, over, armed, said, peek } = game.hand();
  const chain = heldChain && { on: heldChain.on };
  return { held: held && [held.size, held.tier], chain, over, armed, said, peek: peek?.hole ?? null };
}
function plate(game: GameApi) {
  const { level, placed, chain, locked, solved } = game.state();
  const line = document.querySelector('#line')?.textContent;
  return { level, placed: placed.map((p) => [p.hole, p.tier, p.size]), chain, locked, solved, line };
}

const under = (e: Event, what: string) => (e.target instanceof Element ? e.target.closest(what) : null);

/** Where each set of levels being tried keeps its tally, by what the address calls it. */
const TALLIES: Partial<Record<string, string>> = {
  spring: SPRING_TALLY_KEY,
  step: STEP_TALLY_KEY,
  stamp: STAMP_TALLY_KEY,
};

function record(game: GameApi) {
  const id = `${new Date().toISOString().slice(0, 19).replace(/\D/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;
  const lines = new Lines(() => performance.now());
  const size = () => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio, zoom: visualViewport?.scale });
  lines.add('start', {
    at: new Date().toISOString(),
    browser: navigator.userAgent,
    touch: navigator.maxTouchPoints,
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    ...size(),
    ...plate(game),
  });

  /** The pointers that are down: one that is only passing over says nothing. */
  const down = new Set<number>();
  const pointer = (e: PointerEvent) => {
    if (e.type === 'pointerdown') down.add(e.pointerId);
    else if (!down.has(e.pointerId)) return;
    const at = { id: e.pointerId, by: e.pointerType, x: Math.round(e.clientX), y: Math.round(e.clientY) };
    if (e.type === 'pointermove') {
      lines.add('move', { ...at, buttons: e.buttons, ...hand(game) });
      return;
    }
    // a capture may be lost before the up is heard, and the order they come in is what is wanted then
    if (e.type === 'pointerup' || e.type === 'pointercancel') down.delete(e.pointerId);
    const on = under(e, 'button, canvas')?.id;
    const { button, buttons } = e;
    lines.add(e.type.replace('pointer', ''), { ...at, button, buttons, on, ...hand(game), ...plate(game) });
  };
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const)
    addEventListener(type, pointer);
  addEventListener('click', (e) => {
    const button = under(e, 'button');
    if (button) lines.add('press', { on: button.id || button.textContent, ...plate(game) });
  });
  addEventListener('keydown', (e) => lines.add('key', { key: e.key, ...plate(game) }));
  for (const type of ['blur', 'focus'] as const) addEventListener(type, () => lines.add(type, hand(game)));
  addEventListener('resize', () => lines.add('resize', size()));
  addEventListener('error', (e) => lines.add('error', { message: e.message }));
  addEventListener('unhandledrejection', (e) => lines.add('error', { message: String(e.reason) }));

  let last = performance.now();
  const frame = (now: number) => {
    if (now - last > GAP) lines.add('gap', { ms: Math.round(now - last), ...hand(game) });
    last = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // the trial's own count of how each level went, as it keeps it: `npm run felt` reads the last there is
  const trial = new URLSearchParams(location.search).get('trial');
  const key = TALLIES[trial ?? ''] ?? TALLY_KEY;
  const kept = changed(() => (trial === null ? null : localStorage.getItem(key)));
  const tally = () => {
    const now = kept();
    if (now) lines.add('tally', { kept: now });
  };

  const to = `/__session?id=${id}`;
  const send = () => {
    tally();
    const body = lines.take();
    if (body) void fetch(to, { method: 'POST', body }).catch(() => console.warn('the recording has nowhere to go'));
  };
  setInterval(send, EVERY);
  document.addEventListener('visibilitychange', () => {
    lines.add(document.hidden ? 'hidden' : 'seen', hand(game));
    // a page that is going may not be let finish a request, and a beacon is sent whatever becomes of it
    if (!document.hidden) return;
    tally();
    navigator.sendBeacon(to, lines.take());
  });
  send();
}

if (typeof document !== 'undefined') {
  const waiting = setInterval(() => {
    if (!window.game?.ready) return;
    clearInterval(waiting);
    record(window.game);
  }, 50);
}
