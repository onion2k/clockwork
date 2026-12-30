import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { defineConfig } from 'vite';
import { sessions } from './scripts/sessions';
import { shaders } from './scripts/shaders';
import { worker } from './scripts/worker';

/**
 * Where the two packages actually are: inside node_modules when installed,
 * and a checkout elsewhere on the disk when linked for working on both at
 * once. The dev server has to be allowed to serve from there, and its
 * watcher told not to ignore them.
 */
const at = (pkg: string) => dirname(createRequire(import.meta.url).resolve(`${pkg}/package.json`));
const packages = ['artshape-render', 'artshape-sound'];

/**
 * What the gates write as they run. The mutation gate copies the whole project, page and all, and the dev server took
 * each copy for a change to the game: a player's page was loaded again in the middle of a level.
 */
const CHECKS = ['**/.stryker-tmp/**', '**/reports/**'];

export default defineConfig({
  server: {
    port: 5210,
    strictPort: true,
    watch: { ignored: [...CHECKS, ...packages.map((p) => `!**/node_modules/${p}/**`)] },
    fs: { allow: ['.', ...packages.map(at)] },
  },
  // the game's page alone is read for what it needs: a sketch in `plans/look` is kept as it was, and calls for what has gone
  optimizeDeps: { entries: ['index.html'], exclude: packages },
  plugins: [sessions(), shaders(), worker()],
});
