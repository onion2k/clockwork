/**
 * The service worker's decisions, with no worker: what of a build is kept for a boot offline, which of it is asked for
 * afresh, how a request is answered, and which caches are thrown away. A wrong answer here is a player whose game never
 * updates or never loads offline, which no gate on the game itself can see.
 */
import { describe, expect, it } from 'vitest';
import { buildName } from '../scripts/worker';
import { CACHE_PREFIX, kept, named, routeFor, stale } from '../src/offline';

const ORIGIN = 'https://onion2k.github.io';
const get = (path: string, mode = 'cors') => ({ method: 'GET', mode, url: `${ORIGIN}${path}` });

describe('what is kept of a build', () => {
  it('is what the game needs to open: not the source maps, the worker, the icons or what a Mac leaves behind', () => {
    const files = [
      'sw.js',
      'manifest.webmanifest',
      'index.html',
      'icons/icon-192.png',
      '.DS_Store',
      'assets/.DS_Store',
      'assets/index-Cs7JcrXq.js.map',
      'assets/index-Cs7JcrXq.js',
    ];
    expect(kept(files)).toEqual(['assets/index-Cs7JcrXq.js', 'index.html', 'manifest.webmanifest']);
  });

  it('is a file whose name has only a part of one of those in it', () => {
    const files = ['assets/icons/a.png', 'assets/sw.js', 'assets/world.map.js', 'sw.json'];
    expect(kept(files)).toEqual(files);
  });

  it('is asked for afresh, unless it is named by what is in it', () => {
    expect(named('assets/index-Cs7JcrXq.js')).toBe(true);
    for (const file of ['index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/assets/a.png'])
      expect(named(file), file).toBe(false);
  });
});

describe('the name of a build', () => {
  const page = (text: string) => Buffer.from(text);

  it('is the same for the same files, and moves with a name, or with what is in one', () => {
    const was = buildName([
      ['index.html', page('<p>one')],
      ['manifest.webmanifest', page('{}')],
    ]);
    expect(was).toMatch(/^[0-9a-f]{16}$/);
    const same = buildName([
      ['index.html', page('<p>one')],
      ['manifest.webmanifest', page('{}')],
    ]);
    expect(same).toBe(was);
    // the page's own words changed and no file's name: a cache kept by its names alone would hold the old page for ever
    const edited = buildName([
      ['index.html', page('<p>two')],
      ['manifest.webmanifest', page('{}')],
    ]);
    const renamed = buildName([
      ['index.html', page('<p>one')],
      ['manifest.json', page('{}')],
    ]);
    // and what ends one file does not begin the next
    const shifted = buildName([
      ['index.html', page('<p>one{')],
      ['manifest.webmanifest', page('}')],
    ]);
    expect(new Set([was, edited, renamed, shifted]).size).toBe(4);
  });
});

describe('how a request is answered', () => {
  it('fetches a page as the page, this place as an asset, and leaves the rest alone', () => {
    expect(routeFor(get('/clockwork/', 'navigate'), ORIGIN)).toBe('page');
    expect(routeFor(get('/clockwork/?paused=1', 'navigate'), ORIGIN)).toBe('page');
    expect(routeFor(get('/clockwork/assets/index-abc.js'), ORIGIN)).toBe('asset');
    expect(routeFor(get('/clockwork/manifest.webmanifest', 'no-cors'), ORIGIN)).toBe('asset');
    expect(routeFor({ ...get(''), url: 'https://example.com/thing.js' }, ORIGIN)).toBe('pass');
    // a place whose name only begins as this one's does is another place
    expect(routeFor({ ...get(''), url: `${ORIGIN}.example/x.js` }, ORIGIN)).toBe('pass');
  });

  it('never answers anything but a GET', () => {
    expect(routeFor({ ...get('/api'), method: 'POST' }, ORIGIN)).toBe('pass');
    expect(routeFor({ ...get('/clockwork/', 'navigate'), method: 'POST' }, ORIGIN)).toBe('pass');
  });
});

describe('the caches thrown away', () => {
  it("are this game's but the worker's own, and none of the other games' served from the same place", () => {
    const mine = `${CACHE_PREFIX}2`;
    expect(stale([`${CACHE_PREFIX}1`, mine, 'chess-1', 'old-clockwork-1', `${CACHE_PREFIX}3`], mine)).toEqual([
      `${CACHE_PREFIX}1`,
      `${CACHE_PREFIX}3`,
    ]);
  });
});
