/**
 * The service worker, built as the build closes: `src/sw.ts` made into
 * `sw.js` beside the page, told the files that build wrote and given a name
 * for what is in them. The name is of what is in the files and not only of
 * what they are called, since the page, the manifest and the icons keep their
 * names when they change, and a player offline would have had the old ones.
 * There is none in the dev server, where a page kept would be a page gone
 * stale at every edit.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { build } from 'esbuild';
import type { Plugin } from 'vite';
import { kept } from '../src/offline';

/** A name for these files, by what each is called and what is in it. */
export function buildName(files: readonly (readonly [name: string, bytes: Buffer])[]): string {
  const hash = createHash('sha256');
  for (const [name, bytes] of files) hash.update(`${name}\0${bytes.length}\0`).update(bytes);
  return hash.digest('hex').slice(0, 16);
}

export function worker(): Plugin {
  let out = 'dist';
  return {
    name: 'worker',
    apply: 'build',
    configResolved(config) {
      out = config.build.outDir;
    },
    async closeBundle() {
      const files = kept(
        readdirSync(out, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => relative(out, join(entry.parentPath, entry.name)).split(sep).join('/')),
      );
      await build({
        entryPoints: ['src/sw.ts'],
        bundle: true,
        format: 'esm',
        minify: true,
        outfile: join(out, 'sw.js'),
        define: {
          __FILES__: JSON.stringify(files),
          __BUILD__: JSON.stringify(buildName(files.map((file) => [file, readFileSync(join(out, file))] as const))),
        },
        logLevel: 'warning',
      });
    },
  };
}
