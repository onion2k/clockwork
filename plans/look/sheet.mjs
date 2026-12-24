import { createRequire } from 'node:module'; import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs';
const { chromium } = createRequire(path.join(os.homedir(), 'projects/artshape-game-template/package.json'))('@playwright/test');
const [out, w, ...files] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: files.length * +w, height: 400 } });
await p.setContent('<body style="margin:0;display:flex;align-items:flex-start;background:#333">' + files.map((f) => `<img style="width:${w}px" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`).join(''));
await p.waitForTimeout(200); await p.screenshot({ path: out, fullPage: true }); await b.close();
