// Makes together.html out of together.ts and the game's own rules: node plans/rough/together.mjs
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
const { outputFiles } = await build({ entryPoints: ['plans/rough/together.ts'], bundle: true, format: 'iife', write: false, target: 'es2022', charset: 'utf8' });
const js = outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync('plans/rough/together.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clockwork in step</title>
<meta name="claude:search" content="Two clockwork puzzles to try by touch, with no words and no dial. In one a belt carries cakes past a wheel of hands holding cherries. In the other a red train and a blue train run on tracks that cross. Cogs are dragged from a tray onto a plate until the two halves of each machine work together.">
<style>
:root{color-scheme:dark;--bg:#0c0b0a;--gold:#e2bb78;--line:#c9a05a55}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:#efe6d3;font:16px/1.4 Palatino,Georgia,serif;overflow-x:clip}
main{max-width:960px;margin:auto;padding:12px;display:grid;gap:28px;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));align-items:start}
figure{margin:0 auto;width:100%;max-width:440px}
figure>svg{display:block;width:100%;height:auto;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;cursor:grab}
figure>div{display:flex;justify-content:space-between;padding:8px 6px 0}
button{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:#14110f;cursor:pointer;display:grid;place-items:center;padding:0}
button svg{width:17px;height:17px;fill:var(--gold)}
:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
</style>
</head>
<body>
<h1>Two machines to bring into step</h1>
<main id="all"></main>
<script>
${js}</script>
</body>
</html>
`);
