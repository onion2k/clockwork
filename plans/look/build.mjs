import { createRequire } from 'node:module'; import os from 'node:os'; import fs from 'node:fs'; import path from 'node:path';
const P = path.join(os.homedir(), 'projects');
const { build } = createRequire(path.join(P, 'artshape-render/package.json'))('esbuild');
const here = import.meta.dirname;
const alias = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^artshape-render\// }, (a) => ({ path: path.join(P, 'artshape-render/src', a.path.slice(16) + '.ts') }));
  b.onResolve({ filter: /^cts2\// }, (a) => ({ path: path.join(P, 'cts2', a.path.slice(5)) }));
} };
await build({ entryPoints: [path.join(here, 'check.js')], bundle: true, platform: 'node', format: 'esm', outfile: path.join(here, 'out/check.mjs'), plugins: [alias], logLevel: 'error' });
if (fs.existsSync(path.join(here, 'main.js'))) {
  const r = await build({ entryPoints: [path.join(here, 'main.js')], bundle: true, format: 'esm', target: 'es2022', minify: true, write: false, plugins: [alias], logLevel: 'error' });
  const html = fs.readFileSync(path.join(here, 'page.html'), 'utf8');
  fs.writeFileSync(path.join(here, 'clockwork.html'), html.replace('/*CODE*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script')));
}
