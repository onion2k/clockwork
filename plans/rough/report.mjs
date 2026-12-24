import fs from 'node:fs';
for (const f of process.argv.slice(2)) { const r = JSON.parse(fs.readFileSync(f)); console.log(`\n${r.what}: ${r.plates} plates tried, ${r.dull} dull, ${r.plates_with} held a puzzle`);
  for (const b of r.best) console.log(` ${b.k} | holes ${b.holes.map((h) => h.join(',')).join('  ')} | tray 1-4: ${b.tray.join(' ')} | right ${b.right}, wrong readings ${b.wrong} (${b.tempt.join('; ')}) | parts ${b.parts}, stacks ${b.stacks} | luck ${(b.luck * 100).toFixed(1)}%\n    ${b.sol.map((p) => `${p.s}@${p.h}${p.t ? 'u' : 'l'}`).join(' ')}`); }
