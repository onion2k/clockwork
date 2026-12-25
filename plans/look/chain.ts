// The chain as it was judged: a level's answer drawn by the game's own scene. ?level=N (0 to 7) &set=0..2 of finishes.
import { GameRenderer } from 'artshape-render/game/renderer';
import { createContext } from 'artshape-render/gpu/context';
import { layLinks, followChain } from '../../src/chain';
import * as shape from '../../src/cogs';
import { FINISH, reliefs, type Finish } from '../../src/finishes';
import { light } from '../../src/lighting';
import { PlateScene, Pool } from '../../src/picture';
import { follow } from '../../src/phase';
import { seeded } from '../../src/random';
import { eyeFor, holeAt, TIER_Z } from '../../src/view';
const q = new URLSearchParams(location.search);
const L: any[] = [
  [[[0,0],[0,5]], 1, [0,2.5], [[1,0,1]], [0,0,1]], [[[2,1],[5,6],[2,3],[5,3]], 1, [3.5,3.5], [[1,1,1],[3,0,1],[3,1,2]], [0,0,3]],
  [[[1,2],[1,8],[1,5],[4,2]], 1, [2.5,5], [[1,1,2],[3,0,2],[3,1,1]], [1,1,3]], [[[0,7],[0,4],[3,4],[3,7],[0,1]], 2, [1.5,4], [[1,1,1],[2,0,1],[3,0,2],[3,1,2]], [1,1,3]],
  [[[4,4],[1,1],[1,4],[4,1],[1,7]], 2, [2.5,4], [[1,1,2],[2,0,2],[4,0,1],[4,1,1]], [1,1,4]], [[[1,7],[2,2],[5,2],[5,7],[7,7],[3,8]], 2, [4,5], [[1,0,2],[1,1,2],[2,0,1],[3,0,3],[3,1,3]], [1,1,3]],
  [[[7,2],[3,7],[1,1],[6,7],[5,2],[3,2]], 1, [4,4], [[1,0,1],[3,0,2],[3,1,1],[5,0,3],[5,1,3]], [1,3,5]], [[[0,4],[4,0],[1,0],[0,2],[4,4],[6,4]], 1, [3,2], [[1,0,1],[2,0,2],[2,1,2],[4,0,1],[4,1,3]], [0,0,4]]];
const [holes, dials, middle, wheels, [tier, from, to]] = L[+(q.get('level') ?? 3)];
const level: any = { id: 'x', name: 'x', holes, middle, dials: Array.from({ length: dials }, (_, i) => ({ hole: i + 1, want: { n: 1, d: 1 } })), tray: { kind: 'parts', sizes: [1, 2, 3] }, chains: 1 };
const parts = [{ hole: 0, tier: 0, size: 1 }, ...wheels.map(([hole, tier, size]: number[]) => ({ hole, tier, size }))];
const angle = new Map<any, number>([[parts[0], 0.3]]); const chained = (p: any) => p.tier === tier && (p.hole === from || p.hole === to);
const meshing = (a: any, b: any) => a.tier === b.tier && (holes[a.hole][0] - holes[b.hole][0]) ** 2 + (holes[a.hole][1] - holes[b.hole][1]) ** 2 === (a.size + b.size) ** 2;
for (let n = 0; n < 9; n++) for (const b of parts) if (!angle.has(b)) { const a = parts.find((a) => angle.has(a) && (meshing(a, b) || (chained(a) && chained(b)))) ?? (n > 6 ? parts.find((a) => angle.has(a) && a.hole === b.hole) : undefined);
  if (a) angle.set(b, meshing(a, b) ? follow(level, a, angle.get(a)!, b) : a.hole === b.hole ? 0.2 : followChain(holeAt(level, a.hole), a.size, angle.get(a)!, holeAt(level, b.hole), b.size)); }
const canvas = document.querySelector('canvas')!, w = (canvas.width = innerWidth * devicePixelRatio), h = (canvas.height = innerHeight * devicePixelRatio);
const ctx = await createContext(canvas), r = new GameRenderer(ctx, 2, 4, 16, 1); light(ctx, r); r.setRelief(reliefs(seeded(7)));
const S: Record<string, [Finish, Finish, Finish]> = { 0: [FINISH.copper, FINISH.copper, FINISH.gold] };
const [fo, fi, fp] = S[q.get('set') ?? '0'], outer = new Pool(shape.outerLink(), fo, 48), inner = new Pool(shape.innerLink(), fi, 48), pins = new Pool(shape.pins(), fp, 48);
const a = parts.find((p) => p.hole === from && p.tier === tier)!, b = parts.find((p) => p.hole === to && p.tier === tier)!;
layLinks({ a: holeAt(level, from), sizeA: a.size, b: holeAt(level, to), sizeB: b.size, angle: angle.get(a)! }, (x, y, along, isInner) => { if (isInner) inner.add(x, y, TIER_Z[tier as 0 | 1], along); else { outer.add(x, y, TIER_Z[tier as 0 | 1], along); pins.add(x, y, TIER_Z[tier as 0 | 1], along); } });
const scene = new PlateScene(), eye = eyeFor(w, h); scene.write({ level, wheels: parts.slice(1).map((p) => ({ ...p, angle: angle.get(p)! })), spring: 0.3, dials: level.dials.map((d: any) => ({ hole: d.hole, hand: 0.4, frame: 0.4 })), held: null, rings: [], hint: null, armed: null, peek: null, left: [1, 1, 1, 0], used: 3, shake: 0 } as any, eye);
r.setDynamic([...scene.dynamic(), outer.group(), inner.group(), pins.group()]); r.setStatic(scene.still(level));
r.resize(w, h); Object.assign(r.camera, { position: eye.position, target: eye.target, fov: eye.fov, aspect: eye.aspect, near: 40, far: 1500 }); r.camera.update();
await r.ready; const draw = () => { r.frame(ctx.context.getCurrentTexture().createView(), 'redraw', 0); }; draw(); await r.prepare(); draw(); await ctx.device.queue.onSubmittedWorkDone(); draw(); document.title = 'ready';
