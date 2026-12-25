/**
 * What the service worker decides, with no worker round it: which files of a
 * build are kept for a boot with no network, which of them are asked for
 * afresh, how each request is answered, and which caches are thrown away.
 * The worker (`sw.ts`) gives these to the browser, and does nothing else.
 */

/**
 * What this game's caches begin with. Other games are served from the same place and share its caches, so a worker
 * throws away those named so that are not its own, and touches no other.
 */
export const CACHE_PREFIX = 'clockwork-';

/** How a request is answered: as the page, from the network first; as an asset, from the cache first; or not at all. */
export type Route = 'page' | 'asset' | 'pass';

/**
 * What is kept of the files a build wrote, in order: what the game needs to open. So not the source maps, the worker, or
 * what a Mac leaves behind; nor the icons, which are more than all the rest and are the browser's, to install the game with.
 */
export function kept(files: readonly string[]): string[] {
  return files.filter((file) => !/(^|\/)\.|\.map$|^sw\.js$|^icons\//.test(file)).sort();
}

/** Whether a file is named by what is in it, as the built scripts are: one of those the browser already has is never old. */
export const named = (file: string) => file.startsWith('assets/');

/**
 * How a request is answered. A page is fetched while there is a network, so that a new build is seen on the next load,
 * and is the kept one when there is none. Anything else from this place is the kept one where there is one.
 */
export function routeFor(request: { method: string; mode: string; url: string }, origin: string): Route {
  if (request.method !== 'GET') return 'pass';
  if (request.mode === 'navigate') return 'page';
  return request.url.startsWith(`${origin}/`) ? 'asset' : 'pass';
}

/** The caches a worker throws away as it takes over: this game's, but for its own. */
export function stale(caches: readonly string[], own: string): string[] {
  return caches.filter((name) => name.startsWith(CACHE_PREFIX) && name !== own);
}
