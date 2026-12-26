'use strict';
// The other six.

MACHINES.push({
  name: 'The sweet sorter', kind: 'They sort', every: 4.8,
  how: 'Red lets sweets down the glass, a run of each colour at a time. Blue swings the spout from jar to jar. Together every jar fills with one colour.',
  wrong: 'The spout is over the wrong jar, so the colours get mixed and some go on the floor.',
  make() {
    const RUN = 0.74, COL = ['#ef6fa0', '#f3bd38', '#58b368'], AT = [0.25, 0.5833, 0.9167];
    const jars = COL.map((_, i) => Array(12).fill(i)), falling = []; let n = null, good = 1, ang = 0, fed = 0;
    const turn = (v) => { const q = mod(v - 0.036, 1) * 3, i = Math.floor(q); return (i + smooth((q - i - 0.84) / 0.16)) / 3 + 0.25; };
    const mouth = () => [180 + 84 * Math.cos(ang * TAU), 104 + 15 * Math.sin(ang * TAU)];
    // so many to a run, and then none while the spout goes on to the next
    const count = (u) => { const q = u * 3, i = Math.floor(q); return i * 6 + Math.min(6, Math.floor(((q - i) / RUN) * 6)); };
    return {
      step(dt, u, v) {
        ang = turn(v); fed = u; const now = count(u - 0.012); if (n === null) n = now;
        while (n < now) { falling.push({ c: mod(Math.floor(n / 6), 3), t: 0, s: 0 }); n++; }
        for (const f of falling) {
          f.t += dt; const [mx, my] = mouth();
          if (f.s === 0) { const k = clamp(f.t / 0.16); f.x = lerp(180, mx, k); f.y = lerp(66, my, k); if (k === 1) { f.s = 1; f.x = mx; f.y = my; f.vx = 0; f.vy = 40; const at = AT.findIndex((a) => Math.abs(mod(ang - a + 0.5, 1) - 0.5) < 0.075); f.jar = at; good += ((at === f.c ? 1 : 0) - good) * 0.06; } }
          else { f.vy += 420 * dt; f.y += f.vy * dt; f.x += f.vx * dt; if (f.jar >= 0 && f.y > [122, 108, 108][f.jar]) { jars[f.jar].push(f.c); if (jars[f.jar].length > 12) jars[f.jar].shift(); f.s = 9; } else if (f.jar < 0 && f.y > 186 && f.vy > 0) { f.vy *= -0.45; f.vx = 30 * Math.cos(f.t * 90); if (f.t > 1.4) f.s = 9; } }
        }
        for (let i = falling.length - 1; i >= 0; i--) if (falling[i].s === 9) falling.splice(i, 1);
      },
      ok: () => good,
      draw(c, u, v) {
        back(c, '#cfe3dc', '#e9d9bd'); for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.03)'; c.fillRect(i * 36, 0, 36, 150); }
        box(c, 0, 168, W, 42, 0, '#a87449');
        const jar = (i) => {
          const x = 180 + 84 * Math.cos(AT[i] * TAU), y = [186, 172, 172][i], w = 27, h = 60; cast(c, x + 5, y, w + 8, 7, 0.3);
          c.fillStyle = 'rgba(210,235,240,.35)'; c.beginPath(); c.roundRect(x - w, y - h, w * 2, h, 9); c.fill();
          jars[i].forEach((k, j) => ball(c, x - 16 + (j % 3) * 16 + (Math.floor(j / 3) % 2 ? 3 : -3), y - 9 - Math.floor(j / 3) * 13, 7.6, COL[k]));
          c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.roundRect(x - w, y - h, w * 2, h, 9); c.stroke(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x - w + 5, y - h + 8, 4, h - 18);
          c.lineWidth = 5; c.strokeStyle = COL[i]; c.beginPath(); c.ellipse(x, y - h + 1, w - 1, 5, 0, 0, TAU); c.stroke();
        };
        jar(1); jar(2); const [mx, my] = mouth(), front = my > 104;
        const spout = () => { line(c, [[180, 70], [mx, my]], 15, shade(BLUE, -0.4)); line(c, [[179, 68], [mx - 1, my - 2]], 9, BLUE); line(c, [[178, 66], [mx - 2, my - 4]], 2.5, shade(BLUE, 0.5)); for (const f of falling) if (f.s === 0) ball(c, f.x, f.y - 2, 5, COL[f.c]); egg(c, mx, my + 2, 9, 5, 0, BRASS); };
        if (!front) spout();
        for (const f of falling) if (f.s === 1) ball(c, f.x, f.y, 6.4, COL[f.c]);
        jar(0); if (front) spout();
        for (const f of falling) if (f.s === 1 && f.jar === 0 && f.y < 124) ball(c, f.x, f.y, 6.4, COL[f.c]);
        roll(c, 150, 62, 60, 13, BLUE); for (let i = 0; i < 16; i++) { const a = mod(i / 16 + turn(v), 1) * TAU; if (Math.cos(a) > 0) { c.fillStyle = shade(BLUE, -0.5); c.fillRect(180 + 29 * Math.sin(a) - 1, 64, 1 + 2 * Math.cos(a), 9); } }
        c.fillStyle = 'rgba(210,235,240,.6)'; c.fillRect(167, 0, 26, 62); c.save(); c.beginPath(); c.rect(167, 0, 26, 60); c.clip();
        const base = count(fed), q = fed * 3, part = mod((q - Math.floor(q)) / RUN * 6, 1); for (let j = 0; j < 9; j++) ball(c, 180 + (j + base) % 2 * 6 - 3, 58 - j * 8.6 + (q - Math.floor(q) < RUN ? part * 8.6 : 0), 6, COL[mod(Math.floor((base + j) / 6), 3)]); c.restore();
        c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.8)'; c.strokeRect(167, -4, 26, 66);
        cog(c, 144, 36, 23, u * 3, RED, 15, 5); cog(c, 238, 69, 24, -turn(v) * 1.4, BLUE, 16); box(c, 163, 28, 5, 20, 2, BRASS);
      },
    };
  },
});

MACHINES.push({
  name: 'The wallpaper press', kind: 'They have to line up', every: 1.5,
  how: 'Red draws the paper down and prints the outlines. Blue prints the colour a little further on. Together the colour falls inside the lines.',
  wrong: 'The colour is stretched, squashed or upside down, and slides off the lines.',
  make() {
    const P = 46, D = 58, ROWS = 170, seen = new Map(); let top = 0, off = 0, u0 = 0;
    const cup = (q) => (q > 3 && q < 25 ? (q < 9 ? 5 + 1.1 * (q - 3) : 11.5 * Math.sqrt(Math.max(0, 1 - ((q - 9) / 16) ** 2))) : 0), leaf = (q) => (q > 26 && q < 42 ? Math.sin(((q - 26) / 16) * Math.PI) : 0);
    return {
      step(dt, u, v) {
        u0 = u; const s = Math.floor(u * P - D); if (!seen.size) for (let k = s - ROWS; k <= s; k++) seen.set(k, k); for (let k = top || s; k <= s; k++) seen.set(k, k === s || !top ? v * P - D - (u * P - D - k) * 1 : seen.get(k) ?? v * P - D);
        if (top && s > top) for (let k = top + 1; k <= s; k++) seen.set(k, v * P - D); top = s; for (const k of seen.keys()) if (k < s - ROWS) seen.delete(k); const e = seen.get(s) - s; off = Math.abs(e - Math.round(e / P) * P);
      },
      ok: () => (off < 2.5 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#4a5a48', '#2c382c'); box(c, 40, 0, 16, H, 3, IRON); box(c, 304, 0, 16, H, 3, IRON);
        c.fillStyle = '#f5ecd6'; c.fillRect(66, 0, 228, H); const RY = 34, BY = RY + D, at = (s) => BY + (u0 * P - D - s);
        // what blue has printed, a line of the paper at a time
        for (const [s, q] of seen) { const y = at(s); if (y > H || y < BY) continue; const k = mod(-q, P), w = cup(k), l = leaf(k); for (let i = 0; i < 4; i++) { const x = 95 + i * 57; if (w) { c.fillStyle = i % 2 ? '#e8a13c' : '#e0607e'; c.fillRect(x - w, y, 2 * w, 1.6); } if (l) { c.fillStyle = '#6aa866'; c.fillRect(x - 3 - 13 * l, y, 10 * l, 1.6); c.fillRect(x + 3 + 3 * l, y, 10 * l, 1.6); } } }
        c.save(); c.beginPath(); c.rect(66, RY, 228, H); c.clip(); c.lineWidth = 1.7; c.strokeStyle = '#3b2f3a'; c.lineJoin = 'round';
        for (let m = Math.floor((u0 * P - H) / P) - 1; m <= u0 + 1; m++) for (let i = 0; i < 4; i++) {
          const x = 95 + i * 57, y = at(m * P); c.beginPath();
          c.moveTo(x - 5, y + 3); c.lineTo(x - 11.5, y + 9); c.bezierCurveTo(x - 12, y + 19, x - 7, y + 25, x, y + 25); c.bezierCurveTo(x + 7, y + 25, x + 12, y + 19, x + 11.5, y + 9); c.lineTo(x + 5, y + 3); c.lineTo(x, y + 9); c.closePath();
          c.moveTo(x, y + 25); c.lineTo(x, y + 43); c.moveTo(x - 3, y + 42); c.quadraticCurveTo(x - 17, y + 40, x - 15, y + 27); c.moveTo(x + 3, y + 42); c.quadraticCurveTo(x + 17, y + 40, x + 15, y + 27); c.stroke();
        } c.restore();
        c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(66, RY + 16, 228, 8); c.fillRect(66, BY + 15, 228, 8);
        const drum = (y, r, col, by, ink) => { roll(c, 58, y - r, 244, r * 2, col); for (let j = 0; j < 8; j++) { const a = mod(j / 8 + by, 1) * TAU; if (Math.sin(a) > 0) for (let i = 0; i < 4; i++) { c.fillStyle = ink; c.beginPath(); c.ellipse(95 + i * 57, y - r * Math.cos(a), 11, 5 * Math.sin(a), 0, 0, TAU); c.fill(); } } };
        drum(RY, 17, RED, u / 3, 'rgba(60,20,20,.55)'); drum(BY, 16, BLUE, v / 3, 'rgba(255,200,215,.6)');
        cog(c, 332, RY, 21, u / 3, RED, 14); cog(c, 332, BY, 21, v / 3, BLUE, 14); cog(c, 28, RY, 17, u / 3, RED, 12); cog(c, 28, BY, 17, v / 3, BLUE, 12);
      },
    };
  },
});

MACHINES.push({
  name: 'The sea serpent', kind: 'They move as one', every: 2.6,
  how: 'Every other rod under the serpent is on the red crank, and the ones between are on the blue. Together they send one long wave down its back.',
  wrong: 'Its back jerks up and down in lumps, and no wave ever gets to its tail.',
  make() {
    const N = 11, A = 15, X = (i) => 46 + i * 25, y = Array(N).fill(0); let off = 0, U = 0;
    return {
      step(dt, u, v) { U = u; off = 0; for (let i = 0; i < N; i++) { const w = i % 2 ? v : u; y[i] = A * Math.sin((w + i / 7) * TAU); off += Math.abs(y[i] - A * Math.sin((u + i / 7) * TAU)) / 5; } },
      ok: () => (off < 2 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#f3c98a', '#d98d6a'); ball(c, 62, 34, 17, '#ffe6a6'); c.fillStyle = 'rgba(255,255,255,.35)'; for (const [x, yy, w] of [[150, 24, 60], [176, 32, 74], [286, 44, 50]]) { c.beginPath(); c.roundRect(x, yy, w, 6, 3); c.fill(); }
        const wave = (yy, h, by, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 142); for (let x = 0; x <= W; x += 6) c.lineTo(x, yy + h * Math.sin((x / 60 + by) * TAU)); c.lineTo(W, 142); c.fill(); };
        wave(98, 3, U * 0.12, '#5fa6a6'); wave(108, 3, 0.4 - U * 0.1, '#3f8a92');
        const BASE = 84, pts = y.map((h, i) => [X(i), BASE - h]);
        c.fillStyle = '#2a1f1c'; c.fillRect(0, 142, W, H); c.fillStyle = grad(c, 0, 142, 0, H, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)'); c.fillRect(0, 142, W, 20);
        const shaft = (yy, k, col) => { for (let i = k; i < N; i += 2) rod(c, X(i), yy - y[i], X(i), BASE - y[i] + 6, 4.5, shade(col, 0.1)); let x = 12; const p = []; for (let i = k; i < N; i += 2) { p.push([x, yy], [X(i) - 7, yy], [X(i) - 7, yy - y[i]], [X(i) + 7, yy - y[i]], [X(i) + 7, yy]); x = X(i) + 7; } p.push([348, yy]); line(c, p, 6.5, shade(col, -0.45), 'butt'); line(c, p.map(([a, b]) => [a - 0.7, b - 0.8]), 3.6, col, 'butt'); };
        shaft(168, 1, BLUE); shaft(186, 0, RED);
        // a line through them all, as thick as the serpent is there
        const body = (w, col, dy = 0) => { c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i < N - 1; i++) { c.lineWidth = w * lerp(0.35, 1, clamp(i / 5)); const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(N - 1, i + 2)]; c.beginPath(); c.moveTo(b[0], b[1] + dy); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + dy + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] + dy - (e[1] - b[1]) / 6, d[0], d[1] + dy); c.stroke(); } };
        for (let i = 1; i < N; i++) { const [x, yy] = pts[i], s = lerp(0.5, 1, i / N); shape(c, [[x - 9 * s, yy - 9 * s], [x + 1, yy - 24 * s], [x + 8 * s, yy - 9 * s]], '#e0763a'); }
        body(27, '#1f5f45'); body(23, '#3f9d6a', -1); body(7, '#8fd59a', -7); body(7, '#e8dca0', 8);
        const [hx, hy] = pts[N - 1]; c.save(); c.translate(hx + 8, hy - 3); c.rotate(clamp((pts[N - 1][1] - pts[N - 2][1]) / 60, -0.5, 0.5));
        line(c, [[-6, 0], [6, -14]], 22, '#1f5f45'); egg(c, 14, -20, 19, 13, 0.1, '#3f9d6a'); egg(c, 28, -15, 12, 7, 0.15, '#58b57c'); ball(c, 13, -27, 5.4, '#fffbe8'); ball(c, 14.5, -27, 2.6, '#241b18'); shape(c, [[2, -28], [-6, -44], [9, -33]], '#e0763a'); ball(c, 36, -17, 1.6, '#173f2e'); line(c, [[22, -9], [36, -10]], 1.6, '#173f2e'); c.restore();
        wave(124, 3.4, U * 0.2, '#2f7a86'); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(mod(i * 57 - U * 12, 380) - 10, 132, 9, 1.6, 0, 0, TAU); c.fill(); } box(c, 0, 138, W, 7, 0, WOOD);
        cog(c, 18, 186, 15, u, RED, 11); cog(c, 342, 168, 15, v, BLUE, 11);
      },
    };
  },
});

MACHINES.push({
  name: 'The rowing boat', kind: 'They go straight', every: 1.8,
  how: 'Red pulls the oars down one side and blue pulls the other. Together the boat goes straight ahead through the lilies.',
  wrong: 'One side pulls harder, and the boat swings round and goes in circles.',
  make() {
    let turn = 0, spin = 0, go = 0, x = 0, y = 0, a = 0, b = 0, wa = 0, wb = 0; const rings = [];
    const oar = (p) => { p = mod(p, 1); return p < 0.6 ? [lerp(-0.62, 0.62, smooth(p / 0.6)), 1] : [lerp(0.62, -0.62, smooth((p - 0.6) / 0.4)), 0]; };
    const pads = Array.from({ length: 13 }, (_, i) => ({ x: mod(i * 137.3, 420), y: mod(i * 91.7 + 20, 270), r: 8 + (i * 7) % 6, f: i % 4 === 0 }));
    return {
      step(dt, u, v, du, dv) {
        const push = (p, d) => { const [, w] = oar(p); return w ? Math.sin((mod(p, 1) / 0.6) * Math.PI) * d : 0; };
        const ta = push(u, du / dt), tb = push(v, dv / dt); [a, wa] = oar(u); [b, wb] = oar(v);
        spin += ((ta - tb) * 9 - Math.sin(turn) * 0.75 - spin * 1.7) * dt; turn += spin * dt; go += ((ta + tb) * 160 - go * 1.6) * dt; x += go * Math.cos(turn) * dt; y += go * Math.sin(turn) * dt;
        for (const [w, s, t] of [[wa, -1, a], [wb, 1, b]]) if (w && Math.abs(t) < 0.05 && !(rings.at(-1)?.t < 0.1 && rings.at(-1)?.s === s)) for (const k of [-30, 0, 30]) rings.push({ x: x + Math.cos(turn) * k - Math.sin(turn) * s * 58, y: y + Math.sin(turn) * k + Math.cos(turn) * s * 58, t: 0, s });
        for (const r of rings) r.t += dt; while (rings[0]?.t > 1.3) rings.shift();
      },
      ok: () => (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.16 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#4d9fb0', '#2b7489'); const wx = (px) => mod(px - x, 420) - 30, wy = (py) => mod(py - y, 270) - 30;
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const px = wx(i * 61.7), py = wy(i * 37.1); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + 9, py - 4, px + 18, py); c.stroke(); }
        for (const p of pads) { const px = wx(p.x), py = wy(p.y); cast(c, px + 3, py + 4, p.r, p.r, 0.2); c.fillStyle = '#5da35a'; c.beginPath(); c.moveTo(px, py); c.arc(px, py, p.r, 0.5 + p.x, p.x + 6.1); c.fill(); if (p.f) { for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; ball(c, px + 4 * Math.cos(q), py + 4 * Math.sin(q), 3, '#ffd3e2'); } ball(c, px, py, 2.4, '#ffd75e'); } }
        for (const r of rings) { c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r.t / 1.3)})`; c.lineWidth = 1.8; c.beginPath(); c.arc(180 + r.x - x, 105 + r.y - y, 3 + r.t * 9, 0, TAU); c.stroke(); }
        c.save(); c.translate(180, 105); c.rotate(turn); c.scale(0.94, 0.94);
        c.fillStyle = 'rgba(0,20,30,.28)'; c.beginPath(); c.ellipse(5, 8, 88, 27, 0, 0, TAU); c.fill();
        const hull = (k) => { c.beginPath(); c.moveTo(94 * k, 0); c.bezierCurveTo(62 * k, -29 * k, -54 * k, -29 * k, -84 * k, -15 * k); c.lineTo(-84 * k, 15 * k); c.bezierCurveTo(-54 * k, 29 * k, 62 * k, 29 * k, 94 * k, 0); c.fill(); };
        const oars = (s, t, w, col) => { for (const k of [-34, 0, 34]) { const px = k, py = s * 22, ex = px + 46 * Math.sin(-t), ey = py + s * 46 * Math.cos(t); if (!w) cast(c, ex + 5, ey + 8, 8, 5, 0.2); rod(c, px - 12 * Math.sin(-t), py - s * 12 * Math.cos(t), ex, ey, 4, '#d9b27c'); c.save(); c.translate(ex, ey); c.rotate(s * (Math.PI / 2) + s * t); c.globalAlpha = w ? 0.75 : 1; box(c, -5, -5, 19, w ? 7 : 10, 4, col); c.restore(); } };
        c.fillStyle = shade(WOOD, -0.35); hull(1); c.fillStyle = WOOD; hull(0.93); c.fillStyle = shade(WOOD, -0.45); hull(0.8); for (const k of [-34, 0, 34]) box(c, k - 15, -20, 8, 40, 2, '#c08a55');
        oars(-1, a, wa, RED); oars(1, b, wb, BLUE);
        for (const [s, t, col] of [[-1, a, RED], [1, b, BLUE]]) { rod(c, -34 + 12 * Math.sin(t), s * 11, 34 + 12 * Math.sin(t), s * 11, 4, col); for (const k of [-34, 0, 34]) { const px = k - 9 + 5 * Math.sin(t); cast(c, px + 2, s * 11 + 2, 8, 8); ball(c, px, s * 11, 7.6, '#c9a27c'); ball(c, px + 2, s * 11 - 5, 3, '#a67c58'); ball(c, px + 2, s * 11 + 5, 3, '#a67c58'); ball(c, px - 1.5, s * 11, 4.6, col); } }
        c.restore(); cog(c, 22, 188, 16, u, RED, 12); cog(c, 338, 188, 16, v, BLUE, 12);
      },
    };
  },
});

function bear(c, x, y, way, lean, hx, hy, col, hat) {
  c.save(); c.translate(x, y); c.scale(way, 1); const X = way * (hx - x), Y = hy - y; cast(c, 0, 1, 30, 6, 0.35);
  rod(c, -8, -30, -14, -3, 17, shade(col, -0.15)); rod(c, 6, -30, 11, -3, 17, col); egg(c, -11, -2, 12, 5, 0, shade(col, -0.35)); egg(c, 15, -2, 12, 5, 0, shade(col, -0.3)); c.rotate(lean);
  egg(c, 0, -46, 23, 28, 0, col); egg(c, 6, -42, 14, 19, 0, shade(col, 0.28)); ball(c, 8, -83, 17, col); ball(c, -4, -97, 6.5, col); ball(c, 15, -99, 6.5, col); egg(c, 20, -79, 10, 7.5, 0, shade(col, 0.4)); ball(c, 27, -81, 3.2, '#241a17'); ball(c, 15, -87, 2.3, '#241a17');
  c.fillStyle = hat; c.beginPath(); c.ellipse(5, -96, 16, 6, -0.15, Math.PI, TAU); c.arc(4, -98, 11, Math.PI, TAU); c.fill(); box(c, -10, -99, 30, 5, 2, shade(hat, -0.2)); line(c, [[-14, -62], [16, -60]], 6, hat); c.rotate(-lean);
  const sx = 8 + 60 * Math.sin(lean), sy = -58, mx = (sx + X) / 2, my = (sy + Y) / 2 + Math.max(3, 16 - Math.abs(X - sx) * 0.2); line(c, [[sx, sy], [mx, my], [X, Y]], 12, shade(col, -0.35)); line(c, [[sx - 1, sy - 1], [mx - 1, my - 1], [X - 1, Y - 1]], 8.5, shade(col, 0.08)); ball(c, X, Y, 7.4, shade(col, 0.15)); c.restore();
}
MACHINES.push({
  name: 'The two-bear saw', kind: 'One gives as the other pulls', every: 1.7,
  how: 'Each bear has one end of the saw, and each is moved by its own wheel: a long pull, and a quick give. When one gives as the other pulls, slices come off the log.',
  wrong: 'They both push and the saw bends up like a bow, or both pull and nobody gets anywhere.',
  make() {
    const L = 164, A = 17, slices = []; let a = 0, b = 0, cut = 0.3, was = 0, off = 0; const dust = [];
    return {
      step(dt, u, v) {
        a = A * (1 - 2 * lift(u, 0.8)); b = A * (1 - 2 * lift(v, 0.8)); off = Math.abs(a - b); const moved = Math.abs(a - was); was = a;
        if (off < 5) { cut += moved * 0.0026; if (moved > 0.3 && dust.length < 60) dust.push({ x: 180 + Math.sin(a * 7) * 18, y: 92 + cut * 58, vx: Math.sin(a * 3) * 30, vy: -20 }); }
        if (cut >= 1) { cut = 0; slices.push({ x: 180, y: 122, r: 0, t: 0 }); } for (const s of slices) { s.t += dt; s.y = Math.min(168, 122 + 200 * s.t * s.t); s.x += s.t > 0.45 ? 52 * dt : 0; s.r += s.t > 0.45 ? 1.8 * dt : 0; } while (slices[0]?.x > 400) slices.shift(); fall(dust, dt, 420, 196);
      },
      ok: () => (off < 5 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#b9d3c0', '#7e9c74'); for (let i = 0; i < 9; i++) { const x = i * 44 + 8, h = 60 + (i * 31) % 34; shape(c, [[x - 24, 146], [x, 146 - h], [x + 24, 146]], i % 2 ? '#5f8a67' : '#4f7a5b'); } c.fillStyle = '#8a7a4c'; c.fillRect(0, 144, W, 66); c.fillStyle = grad(c, 0, 144, 0, H, 'rgba(0,0,0,.18)', 'rgba(0,0,0,0)'); c.fillRect(0, 144, W, 30);
        rod(c, 152, 134, 202, 192, 8, WOOD); rod(c, 208, 134, 158, 192, 8, WOOD); cast(c, 184, 192, 44, 7, 0.3);
        const end = (x, y, r, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); ball(c, 0, 0, r, '#6d472a'); c.fillStyle = '#e2bd86'; c.beginPath(); c.arc(0, 0, r * 0.86, 0, TAU); c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#b98c55'; for (const k of [0.65, 0.44, 0.22]) { c.beginPath(); c.arc(1, 1, r * k, 0, TAU); c.stroke(); } line(c, [[0, 0], [r * 0.7, r * 0.2]], 1.4, '#b98c55'); c.restore(); };
        end(180, 122, 32); const sy = 92 + cut * 58; c.fillStyle = '#4b2f1b'; c.fillRect(178, 90, 5, sy - 88);
        const lx = 180 - L / 2 + a, rx = 180 + L / 2 + b, d = rx - lx, bow = d < L ? Math.sqrt(0.375 * (L - d) * d) : 0, tug = d > L ? (d - L) / 2 : 0;
        for (const [w, col] of [[11, '#6d727b'], [8, '#c9ced6']]) { c.lineWidth = w; c.lineCap = 'butt'; c.strokeStyle = col; c.beginPath(); c.moveTo(lx + tug, sy); c.quadraticCurveTo(180 + (a + b) / 2, sy - 2 * bow, rx - tug, sy); c.stroke(); }
        c.fillStyle = '#6d727b'; for (let i = 1; i < 20; i++) { const t = i / 20, px = lerp(lx + tug, rx - tug, t), py = sy - 4 * bow * t * (1 - t) + 5; c.beginPath(); c.moveTo(px - 4, py); c.lineTo(px, py + 5); c.lineTo(px + 4, py); c.fill(); }
        if (tug > 1) { rod(c, lx, sy, lx + tug, sy, 2.5, '#b58a5a'); rod(c, rx - tug, sy, rx, sy, 2.5, '#b58a5a'); }
        for (const x of [lx, rx]) rod(c, x, sy - 13, x, sy + 9, 7, WOOD); drops(c, dust, '#ecd09a', 1.6);
        bear(c, 58 + a * 0.3, 190, 1, a / 130 - 0.03, lx, sy, '#9a6238', RED); bear(c, 302 + b * 0.3, 190, -1, -b / 130 - 0.03, rx, sy, '#7d5a45', BLUE); for (const s of slices) end(s.x, s.y, 27, s.r);
        const crank = (x, turns, col, hx) => { cog(c, x, 186, 20, turns, col, 14); const k = turns * TAU; rod(c, x + 12 * Math.cos(k), 186 + 12 * Math.sin(k), hx, sy + 9, 4, col); }; crank(18, u, RED, lx); crank(342, -v, BLUE, rx);
      },
    };
  },
});

MACHINES.push({
  name: 'The mouse on the cheese', kind: 'One keeps its place on the other', every: 0.62,
  how: 'Red rolls the cheese round. A blue cable turns the key in a clockwork mouse and works its legs. Together it runs and runs and stays on the top.',
  wrong: 'Too slow and it is carried off backwards. Too fast and it runs off the front.',
  make() {
    let a = 0, va = 0, tumble = 0, bump = 0, up = 0; const R = 118, CX = 180, CY = 214, stars = [];
    return {
      step(dt, u, v, du, dv, right) {
        const want = clamp((dv - du) / dt * 0.55, -1.6, 1.6); va += (want - va) * (1 - Math.exp(-6 * dt)); a += va * dt; if (right) a *= Math.exp(-2.2 * dt); bump = Math.max(0, bump - dt * 2);
        if (Math.abs(a) > 0.62) { if (!bump) { bump = 1; for (let i = 0; i < 5; i++) stars.push({ x: CX + R * Math.sin(a), y: CY - R * Math.cos(a) - 34, vx: (i - 2) * 34, vy: -90 - (i % 2) * 40 }); } a = Math.sign(a) * 0.62; va = -Math.sign(a) * 0.35; } tumble = lerp(tumble, right ? 0 : bump, 1 - Math.exp(-14 * dt)); up = Math.abs(a); fall(stars, dt, 260);
      },
      ok: () => (up < 0.09 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#5a4c74', '#3a2f4e'); c.fillStyle = '#7a6796'; c.beginPath(); c.arc(180, 150, 126, Math.PI, 0); c.fill(); c.fillStyle = '#2c2340'; c.beginPath(); c.arc(180, 150, 116, Math.PI, 0); c.fill(); for (let i = 0; i < 9; i++) ball(c, 70 + i * 27.5, 44 - 24 * Math.sin((i / 8) * Math.PI) + 4, 2.3, '#ffe7a0');
        const spin = (u / 9) * TAU; c.fillStyle = shade('#e8b23c', -0.45); c.beginPath(); c.arc(CX + 5, CY + 5, R + 2, 0, TAU); c.fill(); const g = c.createRadialGradient(CX - 40, CY - 60, 10, CX, CY, R); g.addColorStop(0, '#ffe38a'); g.addColorStop(0.75, '#f0bf47'); g.addColorStop(1, '#c98e22'); c.fillStyle = g; c.beginPath(); c.arc(CX, CY, R, 0, TAU); c.fill();
        for (let i = 0; i < 16; i++) { const q = spin + (i / 16) * TAU, r = R * [0.86, 0.62, 0.78, 0.5][i % 4], s = [9, 13, 7, 10][i % 4], x = CX + r * Math.sin(q), y = CY - r * Math.cos(q); c.fillStyle = '#b57d1c'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); c.fillStyle = '#d99c2e'; c.beginPath(); c.arc(x + 1.5, y + 2, s * 0.78, 0, TAU); c.fill(); }
        for (let i = 0; i < 40; i++) { const q = spin + (i / 40) * TAU; if (Math.cos(q) > 0.3) line(c, [[CX + (R - 6) * Math.sin(q), CY - (R - 6) * Math.cos(q)], [CX + R * Math.sin(q), CY - R * Math.cos(q)]], 2, '#a56f16'); }
        for (const s of [-1, 1]) { const q = s * 0.86, x = CX + (R + 24) * Math.sin(q), y = CY - (R + 24) * Math.cos(q); rod(c, x + s * 8, y + 4, x + s * 8, H, 8, WOOD); c.save(); c.translate(x, y); c.rotate(q); box(c, -9, -28, 18, 44, 8, '#c25a6a'); for (const k of [-16, 0]) ball(c, 0, k, 2.6, BRASS); c.restore(); }
        const fx = CX + R * Math.sin(a), fy = CY - R * Math.cos(a), bx = fx - 6, by = fy - 38;
        c.save(); c.translate(fx, fy); c.rotate(a + tumble * 2.6 * Math.sign(a || 1)); c.translate(0, -tumble * 16); const p = v * TAU, hop = -2.6 * Math.abs(Math.sin(p)); cast(c, 0, 1, 26, 3.5, 0.25);
        const leg = (x, q, col) => { const s = Math.sin(q), h = Math.max(0, Math.cos(q)); line(c, [[x, -14], [x + 4 + 9 * s, -8 - 4 * h], [x - 2 + 15 * s, -2 - 9 * h]], 5, col); egg(c, x + 1 + 15 * s, -2 - 9 * h, 5, 2.8, 0, '#f0b9b4'); };
        c.lineWidth = 3; c.strokeStyle = '#e3a49e'; c.beginPath(); c.moveTo(-24, -18 + hop); c.bezierCurveTo(-44, -10, -42, -34, -60, -26 + 4 * Math.sin(p)); c.stroke(); leg(-13, p + 3.5, '#6f7580'); leg(12, p + 0.6, '#6f7580');
        egg(c, -3, -20 + hop, 25, 14.5, -0.1, '#a7afbb'); ball(c, 21, -29 + hop, 11.5, '#a7afbb'); shape(c, [[26, -36 + hop], [39, -24 + hop], [25, -20 + hop]], '#a7afbb'); ball(c, 38.5, -25 + hop, 2.8, '#e58c93'); ball(c, 25, -32 + hop, 2.2, '#211a1f'); ball(c, 13, -40 + hop, 8, '#a7afbb'); ball(c, 13.5, -39.5 + hop, 5.2, '#efb6b4'); leg(-17, p, '#959ca8'); leg(9, p + 4, '#959ca8');
        c.save(); c.translate(-6, -35 + hop); rod(c, 0, 4, 0, -5, 4, BRASS); const k = Math.cos(p / 2); for (const s of [-1, 1]) { c.lineWidth = 3; c.strokeStyle = BRASS; c.beginPath(); c.ellipse(s * 6 * k, -10, Math.abs(5.6 * k) + 0.8, 5.6, 0, 0, TAU); c.stroke(); } c.restore(); c.restore();
        c.lineWidth = 5; c.strokeStyle = shade(BLUE, -0.4); const cable = () => { c.beginPath(); c.moveTo(330, 42); c.bezierCurveTo(300, -4, bx + 20, -14, bx, by - 14); c.stroke(); }; if (tumble < 0.35) { cable(); c.lineWidth = 2.6; c.strokeStyle = shade(BLUE, 0.2); cable(); }
        for (const s of stars) { c.save(); c.translate(s.x, s.y); c.rotate(s.age * 6); shape(c, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 2.4 : 6, q = (i / 10) * TAU; return [r * Math.cos(q), r * Math.sin(q)]; }), '#ffe07a'); c.restore(); }
        cog(c, 332, 46, 23, v / 2, BLUE, 16); cog(c, 34, 184, 25, -u / 3, RED, 18);
      },
    };
  },
});
