/**
 * The service worker: what gives the browser what `offline.ts` decides, so
 * that the game opens with no network once it has been opened with one.
 * `scripts/worker.ts` builds it beside the page as `sw.js`, with the files of
 * that build and a name for it, and `main.ts` asks for it once the game is
 * ready. It keeps the whole build as it is installed, takes over at once, and
 * throws away what the last one kept. Nothing is added after that, so what is
 * kept never grows. Nothing of the game is in it.
 */
import { CACHE_PREFIX, kept, named, routeFor, stale } from './offline';

/** The files the build wrote, and a name for what is in them, put here by `scripts/worker.ts`. */
declare const __FILES__: readonly string[];
declare const __BUILD__: string;

/** What of a worker is used here: the page's types have none of it. */
interface Extendable {
  waitUntil(done: Promise<unknown>): void;
}
interface Fetching extends Extendable {
  request: Request;
  respondWith(response: Promise<Response>): void;
}
interface Worker {
  location: { origin: string };
  addEventListener(type: 'install' | 'activate', listener: (event: Extendable) => void): void;
  addEventListener(type: 'fetch', listener: (event: Fetching) => void): void;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
}

const worker = self as unknown as Worker;
const own = `${CACHE_PREFIX}${__BUILD__}`;

/** The build kept, all of it or none. A file not named by what is in it could be the last build's, from the browser's own cache. */
async function keep() {
  const cache = await caches.open(own);
  await cache.addAll(kept(__FILES__).map((file) => (named(file) ? file : new Request(file, { cache: 'reload' }))));
  await worker.skipWaiting();
}

async function takeOver() {
  await Promise.all(stale(await caches.keys(), own).map((name) => caches.delete(name)));
  await worker.clients.claim();
}

/**
 * What is kept under this name. It is found by its address alone: a server that says its answers vary by who asks would
 * otherwise have the page's own script refused it.
 */
const find = async (what: Request | string) => (await caches.open(own)).match(what, { ignoreVary: true });

async function page(request: Request): Promise<Response> {
  try {
    return await fetch(request);
  } catch {
    return (await find('index.html')) ?? Response.error();
  }
}

const asset = async (request: Request) => (await find(request)) ?? fetch(request);

worker.addEventListener('install', (event) => event.waitUntil(keep()));
worker.addEventListener('activate', (event) => event.waitUntil(takeOver()));
worker.addEventListener('fetch', (event) => {
  const route = routeFor(event.request, worker.location.origin);
  if (route === 'page') event.respondWith(page(event.request));
  else if (route === 'asset') event.respondWith(asset(event.request));
});
