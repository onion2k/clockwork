/**
 * The game as a browser installs it: the manifest names it, its icons are there at the sizes it says and not too big, and
 * its colours are the page's own dark, so that the splash and the window's edges are what the page boots on. An icon
 * could go missing, or be another size than the manifest says, and no browser would say so until a player tried it.
 */
import { readFileSync, statSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as Record<string, unknown> & {
  icons: { src: string; sizes: string; type: string; purpose?: string }[];
};
const page = readFileSync('index.html', 'utf8');
/** The dark the page boots on, as its style has it. */
const dark = /#boot \{[^}]*background: (#[0-9a-f]{6})/.exec(page)?.[1];

/** What the icons may come to between them, in kB: a browser fetches them to install the game, and a player who does not has none. */
const ICONS_KB = 400;

const sizeOf = (file: string) => {
  const { width, height } = PNG.sync.read(readFileSync(file));
  return `${width}x${height}`;
};

describe('the manifest', () => {
  it('names the game, opens it on its own from where it is served, and is as dark as the page', () => {
    // where it is served is a folder of its own beside the other games, so nothing here may begin at the root
    expect(manifest).toMatchObject({
      name: 'Clockwork',
      short_name: 'Clockwork',
      id: './',
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: dark,
      theme_color: dark,
    });
  });

  it('has an icon of 192 and of 512, and one of 512 to be cut to any shape, each the size it says', () => {
    expect(manifest.icons.map(({ sizes, purpose }) => [sizes, purpose])).toEqual([
      ['192x192', undefined],
      ['512x512', undefined],
      ['512x512', 'maskable'],
    ]);
    for (const { src, sizes, type } of manifest.icons) {
      expect(type, src).toBe('image/png');
      expect(src).toMatch(/^icons\//);
      expect(sizeOf(`public/${src}`), src).toBe(sizes);
    }
  });

  it('has icons that are not too big, with the one an iPhone takes', () => {
    const apple = 'public/icons/apple-touch-icon.png';
    expect(sizeOf(apple)).toBe('180x180');
    const files = [...manifest.icons.map(({ src }) => `public/${src}`), apple];
    expect(files.reduce((kb, file) => kb + statSync(file).size / 1024, 0)).toBeLessThanOrEqual(ICONS_KB);
  });
});

describe('the page', () => {
  it('says where the manifest and the iPhone icon are, and how dark it is', () => {
    for (const tag of [
      '<link rel="manifest" href="manifest.webmanifest" />',
      '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png" />',
      `<meta name="theme-color" content="${dark}" />`,
      '<meta name="mobile-web-app-capable" content="yes" />',
      '<meta name="apple-mobile-web-app-capable" content="yes" />',
      '<meta name="apple-mobile-web-app-title" content="Clockwork" />',
    ])
      expect(page).toContain(tag);
  });
});
