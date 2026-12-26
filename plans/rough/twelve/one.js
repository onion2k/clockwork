'use strict';
/**
 * The first six. Each is made with nothing done; `step` is told how far red has gone and how far blue has, in its own
 * cycles, and how fast each goes, in cycles a second. It is right when blue has gone as far as red, give or take a whole
 * one. `ok` is how right it is now, from 0 to 1, by what is to be seen of it and not by being told.
 */
const MACHINES = [];

MACHINES.push({
  name: 'The chalk flower', kind: 'They draw a picture', every: 1.15,
  how: 'Red turns the slate. Blue swings the chalk round over it. Together they go over the flower painted on the slate, and a sponge wipes it ready for the next.',
  wrong: 'The chalk wanders off the painted lines and scribbles.',
  make() {
    const X = 126, Y = 105, R = 47, r = 33;
    const at = (a, b) => [R * Math.cos(-a) + r * Math.cos(b - a), R * Math.sin(-a) + r * Math.sin(b - a)];
    const flower = Array.from({ length: 361 }, (_, i) => at((i / 360) * TAU, (i / 360) * TAU * 5));
    let marks = [], turned = 0, chalk = [0, 0];
    return {
      step(dt, u, v) {
        turned = (u / 5) * TAU;
        chalk = at(turned, v * TAU);
        const last = marks.at(-1), here = Math.atan2(r * Math.sin(v * TAU), R + r * Math.cos(v * TAU));
        if (!last || Math.hypot(last.x - chalk[0], last.y - chalk[1]) > 1.6) marks.push({ x: chalk[0], y: chalk[1], end: turned + TAU - 0.95 - here });
        marks = marks.filter((m) => m.end > turned);
      },
      ok() {
        const near = (p, list) => list.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 3.4), lines = flower.filter((_, i) => i % 6 === 0), drawn = marks.filter((_, i) => i % 4 === 0).map((m) => [m.x, m.y]), all = marks.map((m) => [m.x, m.y]);
        return Math.min(1, (drawn.filter((p) => near(p, flower)).length / (drawn.length || 1)) * Math.min(1, lines.filter((p) => near(p, all)).length / lines.length / 0.8));
      },
      draw(c, u, v) {
        back(c, '#5d4630', '#39291b');
        for (let y = 14; y < H; y += 34) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y, W, 1.5); }
        cog(c, 35, 178, 18, -u, RED, 12);
        cog(c, X, Y, 98, turned / TAU, RED, 60, 0);
        c.fillStyle = grad(c, 40, 20, 210, 190, '#3f5450', '#25332f'); c.beginPath(); c.arc(X, Y, 87, 0, TAU); c.fill();
        c.save(); c.translate(X, Y); c.rotate(turned);
        line(c, flower, 5, 'rgba(235,190,120,.42)');
        c.lineWidth = 2.6; c.strokeStyle = '#fffdf2'; c.lineCap = 'round'; c.beginPath();
        marks.forEach((m, i) => (i && Math.hypot(m.x - marks[i - 1].x, m.y - marks[i - 1].y) < 9 ? c.lineTo(m.x, m.y) : c.moveTo(m.x, m.y)));
        c.stroke(); c.restore();
        c.save(); c.translate(X, Y); c.rotate(-0.95); rod(c, 12, 0, 118, 0, 5, IRON); box(c, 10, -6, 76, 12, 5, '#e6c667'); c.restore();
        line(c, [[X + R, Y - 36], [312, Y - 25]], 3, shade(BLUE, -0.35)); line(c, [[X + R, Y + 36], [312, Y + 25]], 3, shade(BLUE, -0.35));
        box(c, X + R + 30, Y - 5, 116, 10, 4, IRON);
        c.lineWidth = 5; c.strokeStyle = shade(BLUE, -0.3); c.beginPath(); c.arc(X + R, Y, 37, 0, TAU); c.stroke();
        c.lineWidth = 2.6; c.strokeStyle = shade(BLUE, 0.15); c.beginPath(); c.arc(X + R - 0.5, Y - 0.5, 37, 0, TAU); c.stroke();
        const a = v * TAU;
        rod(c, X + R - 37 * Math.cos(a), Y - 37 * Math.sin(a), X + R + 37 * Math.cos(a), Y + 37 * Math.sin(a), 5, BLUE);
        cog(c, 312, Y, 27, v, BLUE);
        ball(c, X + R, Y, 5, BRASS);
        cast(c, X + R + r * Math.cos(a) + 3, Y + r * Math.sin(a) + 4, 7, 7); ball(c, X + R + r * Math.cos(a), Y + r * Math.sin(a), 7, '#fff7e6');
      },
    };
  },
});

function horse(c, x, y, p, col) {
  c.save(); c.translate(x, y - 5 * Math.sin(p * TAU)); c.rotate(0.07 * Math.sin(p * TAU + 1)); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const leg = (hx, hy, q, fore) => {
    const s = Math.sin(q * TAU), up = Math.max(0, Math.cos(q * TAU)), a = Math.PI / 2 - 0.95 * s, b = a + (fore ? -1 : 1) * (fore ? -1.5 : 1.3) * up * (fore ? 1 : 1) + (fore ? 0 : 0.25);
    const kx = hx + 19 * Math.cos(a), ky = hy + 19 * Math.sin(a);
    c.lineWidth = 7; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.stroke();
    c.lineWidth = 4.4; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + 19 * Math.cos(b), ky + 19 * Math.sin(b)); c.stroke();
  };
  leg(-25, 5, p, false); leg(-21, 6, p + 0.1, false); leg(20, 7, p + 0.52, true); leg(24, 5, p + 0.64, true);
  c.beginPath(); c.ellipse(0, 0, 34, 13.5, -0.04, 0, TAU); c.fill(); c.beginPath(); c.arc(-23, -1, 14, 0, TAU); c.fill(); c.beginPath(); c.arc(21, 0, 13, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(12, -8); c.quadraticCurveTo(30, -20, 42, -34); c.lineTo(50, -37); c.lineTo(65, -25); c.lineTo(62, -19); c.lineTo(49, -23); c.quadraticCurveTo(42, -8, 31, 6); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(45, -35); c.lineTo(46, -43); c.lineTo(51, -36); c.fill();
  c.lineWidth = 5; c.beginPath(); c.moveTo(-35, -5); c.quadraticCurveTo(-50, -16, -62, -6 + 5 * Math.sin(p * TAU)); c.stroke();
  c.beginPath(); c.moveTo(46, -37); c.quadraticCurveTo(26, -33, 14 , -20); c.quadraticCurveTo(10, -12, 2, -9); c.lineTo(24, -4); c.closePath(); c.fill();
  c.restore();
}
MACHINES.push({
  name: 'The galloping horse', kind: 'They make something appear', every: 0.12,
  how: 'Red spins a ring of pictures. Blue spins the drum of slots you look through. When each slot keeps up with its picture, the eye sees one horse, galloping.',
  wrong: 'The pictures smear into a blur and rush by.',
  make() {
    let slip = 0, rate = 0, pace = 0, ran = 0;
    return {
      step(dt, u, v, du, dv) { slip = v - u; rate += (dv / du - 1 - rate) * (1 - Math.exp(-8 * dt)); pace += (Math.abs(dv / du) - pace) * (1 - Math.exp(-8 * dt)); ran = u; },
      ok: () => (Math.abs(rate) < 0.05 && Math.abs(slip - Math.round(slip)) < 0.06 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#49324a', '#2b1f30');
        c.fillStyle = 'rgba(255,214,150,.07)'; c.beginPath(); c.moveTo(180, 0); c.lineTo(320, 210); c.lineTo(40, 210); c.fill();
        cast(c, 184, 188, 146, 18, 0.4);
        box(c, 44, 34, 272, 146, 10, '#e9d6ab');
        c.save(); c.beginPath(); c.roundRect(46, 38, 268, 138, 8); c.clip();
        c.fillStyle = grad(c, 0, 38, 0, 176, '#f6e8c6', '#e8d2a0'); c.fillRect(46, 38, 268, 138);
        c.fillStyle = '#b9a765'; c.fillRect(46, 146, 268, 30);
        const n = Math.max(1, Math.min(9, Math.round(Math.abs(rate) * 14) + 1)), wide = Math.min(1.3, Math.abs(rate)) * 105, off = (slip - Math.round(slip)) * 128;
        for (let k = -2; k <= 2; k++) for (let i = 0; i < n; i++) {
          c.globalAlpha = (n > 1 ? 1.25 / n : 1) * (Math.abs(rate) < 0.03 && k ? 0 : 1);
          horse(c, 176 + k * 128 + off + (n > 1 ? (i / (n - 1) - 0.5) * wide : 0), 104, mod(Math.floor(ran) + k, 8) / 8, '#5a3320');
        }
        c.globalAlpha = 1;
        // the slots, which are one grey to the eye when they go fast
        const bars = 0.88 * (1 - clamp(pace * 1.15)), gap = TAU / 26;
        c.fillStyle = `rgba(24,50,104,${0.16 * clamp(pace * 1.15)})`; c.fillRect(46, 38, 268, 138);
        if (bars > 0.02) for (let i = -7; i <= 7; i++) {
          const a = (i + mod(v, 1)) * gap, b = a + gap * 0.62;
          c.fillStyle = `rgba(35,72,150,${bars})`; c.fillRect(180 + 140 * Math.sin(clamp(a, -1.57, 1.57)), 38, 140 * (Math.sin(clamp(b, -1.57, 1.57)) - Math.sin(clamp(a, -1.57, 1.57))), 138);
        }
        c.fillStyle = grad(c, 46, 0, 314, 0, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.55)'); c.fillRect(46, 38, 268, 138);
        c.restore();
        const crown = (y, h, col, by) => { roll(c, 40, y, 280, h, col); for (let i = 0; i < 40; i++) { const a = mod(i / 40 + by, 1) * TAU; if (Math.cos(a) > 0) { c.fillStyle = shade(col, -0.5); c.fillRect(180 + 138 * Math.sin(a) - 2, y + h * 0.18, 1 + 3 * Math.cos(a), h * 0.64); } } };
        crown(22, 18, BLUE, v / 40); crown(174, 18, RED, u / 40);
        cog(c, 336, 31, 17, -v / 12, BLUE, 12); cog(c, 24, 183, 17, -u / 12, RED, 12);
      },
    };
  },
});

MACHINES.push({
  name: 'The tea tray', kind: 'They keep something level', every: 3,
  how: 'Red lifts one end of the tray and blue lifts the other, each with a cam that raises it slowly and lets it down quickly. Together the tea goes up and down and nothing moves.',
  wrong: 'The tray tips, the tea set slides to the low end and the tea slops out.',
  make() {
    const things = [{ x: -52, w: 15 }, { x: 0, w: 27 }, { x: 52, w: 15 }].map((t) => ({ ...t, home: t.x, v: 0 }));
    const tea = []; let l = 0, r = 0, since = 0;
    return {
      step(dt, u, v) {
        l = 34 * lift(u, 0.8); r = 34 * lift(v, 0.8); since += dt;
        const lean = (l - r) / 200;
        for (const t of things) {
          t.v += (lean * 1500 - (t.x - t.home) * 9) * dt; t.v *= Math.exp(-(Math.abs(lean) < 0.04 ? 7 : 1.6) * dt); t.x += t.v * dt;
          const edge = 84 - t.w;
          if (Math.abs(t.x) > edge) { if (Math.abs(t.v) > 40 && since > 0.12) { since = 0; for (let i = 0; i < 5; i++) tea.push({ x: 180 + t.x, y: 76 - (l + r) / 2, vx: Math.sign(t.v) * (20 + i * 14), vy: -70 - i * 12 }); } t.x = Math.sign(t.x) * edge; t.v *= -0.25; }
        }
        things.sort((a, b) => a.home - b.home);
        for (let i = 1; i < 3; i++) { const a = things[i - 1], b = things[i], near = a.w + b.w - (b.x - a.x); if (near > 0) { a.x -= near / 2; b.x += near / 2; const m = (a.v + b.v) / 2; a.v = b.v = m; } }
        for (const t of things) t.x = clamp(t.x, t.w - 84, 84 - t.w);
        fall(tea, dt);
      },
      ok: () => (Math.abs(l - r) < 3 ? 1 : 0),
      draw(c, u, v) {
        back(c, '#7fa08e', '#4c6a5c');
        for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(i * 42, 0, 20, 150); }
        box(c, 0, 150, W, 60, 0, '#6d4a30'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 150, W, 3);
        const top = 104, yl = top - l, yr = top - r;
        for (const [x, y, up, turns, col] of [[80, yl, l, u, RED], [280, yr, r, v, BLUE]]) {
          rod(c, x, y, x, 160 - 10 - up, 8, IRON); cam(c, x, 160, 12, 46, turns, col, (p) => lift(p, 0.8)); ball(c, x, 160 - 12 - up, 5, BRASS);
          box(c, x - 13, 112, 26, 11, 3, BRASS);
        }
        c.save(); c.translate(180, (yl + yr) / 2); c.rotate(Math.atan2(yr - yl, 200));
        cast(c, 0, 12, 112, 6, 0.2); box(c, -118, -4, 236, 9, 4, WOOD); box(c, -112, -13, 7, 13, 2, BRASS); box(c, 105, -13, 7, 13, 2, BRASS);
        for (const t of things) {
          const slop = clamp(-t.v / 220, -0.35, 0.35);
          if (t.home) {
            egg(c, t.x, -5, 15, 3, 0, CREAM); shape(c, [[t.x - 11, -20], [t.x + 11, -20], [t.x + 6, -6], [t.x - 6, -6]], grad(c, t.x - 11, 0, t.x + 11, 0, '#fff', '#c9b9a0'));
            c.lineWidth = 2.5; c.strokeStyle = CREAM; c.beginPath(); c.arc(t.x + Math.sign(t.home) * 11, -14, 4.5, 0, TAU); c.stroke();
            c.save(); c.translate(t.x, -20); c.rotate(slop); c.fillStyle = '#8a4d20'; c.beginPath(); c.ellipse(0, 0, 10, 2.6, 0, 0, TAU); c.fill(); c.restore();
          } else {
            c.lineWidth = 5; c.strokeStyle = '#d98f9b'; c.beginPath(); c.arc(t.x - 21, -20, 9, 0, TAU); c.stroke();
            shape(c, [[t.x + 14, -14], [t.x + 33, -33], [t.x + 37, -30], [t.x + 17, -5]], '#d58a97');
            egg(c, t.x, -18, 21, 17, 0, '#e8a3ad'); egg(c, t.x, -33, 9, 4, 0, '#d98f9b'); ball(c, t.x, -38, 3.6, BRASS);
            for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ball(c, t.x + 6 * Math.cos(a), -17 + 6 * Math.sin(a), 2.7, '#fff4f4'); } ball(c, t.x, -17, 2.6, BRASS);
          }
        }
        c.restore(); drops(c, tea, '#8a4d20', 2.4);
      },
    };
  },
});

MACHINES.push({
  name: 'The water wheels', kind: 'They pass something along', every: 1.05,
  how: 'Red lifts water from the pond and tips it down a chute, a bucket at a time. A blue bucket has to be under the chute each time, to carry it down to the flowers.',
  wrong: 'The water misses the buckets and splashes on the ground, and the flowers droop.',
  make() {
    const A = { x: 84, y: 112, r: 60 }, B = { x: 236, y: 134, r: 50 }, N = 6, FULL = 8;
    const a = Array(N).fill(0), b = Array(N).fill(0), wet = []; let got = 6, sent = 8, bloom = 0.6, spin = 0, turn = 0;
    // from the top, clockwise for red, and the other way for blue
    const red = (i) => mod(spin + i / N, 1) * TAU, blue = (i) => mod(turn + i / N, 1) * TAU;
    return {
      step(dt, u, v) {
        spin = u / N; turn = (v + 0.08) / N;
        for (let i = 0; i < N; i++) {
          const q = red(i), y = A.y - A.r * Math.cos(q);
          if (y > 160) a[i] = FULL;
          const from = 0.02, gone = clamp((mod(q + 1, TAU) - 1 - from) / 0.56);
          while (a[i] > 0 && q < 2 && a[i] > FULL * (1 - gone)) { a[i]--; wet.push({ x: A.x + A.r * Math.sin(q) + 6, y: A.y - A.r * Math.cos(q), s: 0 }); }
          const p = blue(i), up = -Math.sin(p), bx = B.x - B.r * Math.sin(p), by = B.y - B.r * Math.cos(p);
          if (up > -0.42 && b[i] > 0) { const n = Math.min(b[i], dt * 40); b[i] -= n; wet.push({ x: bx + 5 * Math.cos(p), y: by, vx: (by < B.y ? 60 : 0) + 7 * Math.sin(by * 9 + b[i] * 5), vy: 0, s: by < B.y ? 3 : 2, n }); }
        }
        for (const d of wet) {
          if (d.s === 0) { d.x += 170 * dt; d.y = Math.max(d.y, 62 + (d.x - 78) * 0.33); if (d.y < 62 + (d.x - 78) * 0.33) d.y += 170 * dt; if (d.x > 188) { d.s = 1; d.vx = 105; d.vy = 34; sent = sent * 0.985 + 1; got *= 0.985; } continue; }
          d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
          if (d.s === 1 && Math.hypot(d.x - B.x, d.y - B.y) < B.r + 3) {
            // it has come to the ring that the buckets go round on: into the one that is there, or by them and down through the wheel
            const at = Math.atan2(B.x - d.x, B.y - d.y); let into = -1;
            for (let i = 0; i < N; i++) if (Math.abs(mod(blue(i) - at + Math.PI, TAU) - Math.PI) < 0.24 && b[i] < FULL + 1) into = i;
            if (into >= 0) { b[into]++; d.s = 9; } else { d.s = 3; d.vx = 26 + 25 * Math.sin(d.y * 7); }
          }
          if (d.s === 2 && d.y > 188 && d.x < 240 && d.x > 184) { got += d.n; d.s = 9; }
          if (d.y > 200) d.s = 9;
        }
        for (let i = wet.length - 1; i >= 0; i--) if (wet[i].s === 9) wet.splice(i, 1);
        bloom += (clamp((got / sent - 0.6) / 0.35) - bloom) * (1 - Math.exp(-0.8 * dt));
      },
      ok: () => clamp(got / sent),
      draw(c, u, v) {
        back(c, '#a9cfd6', '#dfe8c5'); shape(c, [[0, 150], [90, 128], [200, 146], [360, 120], [360, 210], [0, 210]], '#8fae6a');
        c.fillStyle = '#6f9150'; c.fillRect(0, 176, W, 34); c.fillStyle = grad(c, 0, 160, 0, 210, '#5aa0b8', '#2c6480'); c.beginPath(); c.ellipse(84, 192, 82, 30, 0, 0, TAU); c.fill();
        rod(c, 84, 112, 50, 196, 9, WOOD); rod(c, 84, 112, 118, 196, 9, WOOD); rod(c, 236, 134, 212, 200, 8, WOOD); rod(c, 236, 134, 262, 200, 8, WOOD);
        const wheel = (o, turns, col, water, way) => {
          c.lineWidth = 7; c.strokeStyle = shade(col, -0.35); c.beginPath(); c.arc(o.x, o.y, o.r - 10, 0, TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = col; c.beginPath(); c.arc(o.x - 1, o.y - 1, o.r - 10, 0, TAU); c.stroke();
          for (let i = 0; i < N; i++) {
            const q = way * mod(turns + i / N, 1) * TAU, s = Math.sin(q), k = Math.cos(q); rod(c, o.x, o.y, o.x + (o.r - 8) * s, o.y - (o.r - 8) * k, 5, col);
            c.save(); c.translate(o.x + o.r * s, o.y - o.r * k); c.rotate(q + Math.PI / 2 * 1);
            shape(c, [[-14, -10], [14, -10], [10, 11], [-10, 11]], shade(WOOD, -0.6));
            const full = clamp(water[i] / FULL); if (full > 0.05) { const y = 9 - 16 * full, w = 10 + (11 - y) * 0.17; shape(c, [[-w, y], [w, y], [10, 9], [-10, 9]], '#53a9dd'); }
            line(c, [[-14, -10], [-10, 11], [10, 11], [14, -10]], 4, shade(WOOD, -0.25)); line(c, [[-14, -10], [-10, 11], [10, 11], [14, -10]], 2, shade(WOOD, 0.3));
            c.restore();
          }
          ball(c, o.x, o.y, 9, BRASS);
        };
        wheel(A, spin, RED, a, 1);
        // blue’s open the way they came from, so that they are upright on the way down
        c.save(); c.translate(2 * B.x, 0); c.scale(-1, 1); wheel(B, turn, BLUE, b, 1); c.restore();
        line(c, [[76, 64], [188, 101]], 9, shade(WOOD, -0.3), 'butt'); line(c, [[76, 60], [188, 97]], 3, shade(WOOD, 0.35), 'butt'); rod(c, 160, 96, 160, 190, 5, WOOD);
        drops(c, wet, '#3d92cc', 2.3);
        box(c, 182, 190, 60, 11, 3, WOOD); c.fillStyle = '#4e9fd0'; c.fillRect(186, 191, 52, 3); rod(c, 242, 197, 284, 199, 7, BRASS);
        for (let i = 0; i < 4; i++) {
          const x = 292 + i * 15, h = 26 + 26 * bloom + (i % 2) * 10, lean = (1 - bloom) * 20 * (i % 2 ? 1 : -1), hx = x + lean, hy = 194 - h + Math.abs(lean) * 0.7;
          c.lineWidth = 3; c.strokeStyle = '#4c7a37'; c.beginPath(); c.moveTo(x, 200); c.quadraticCurveTo(x, 194 - h, hx, hy); c.stroke();
          const col = ['#e9668a', '#f2b33c', '#c56bd0', '#f07f4f'][i]; for (let k = 0; k < 5; k++) { const q = (k / 5) * TAU + i; ball(c, hx + (3 + 3.4 * bloom) * Math.cos(q), hy + (3 + 3.4 * bloom) * Math.sin(q), 3 + 1.6 * bloom, col); } ball(c, hx, hy, 3.6, '#ffe08a');
        }
        box(c, 280, 192, 68, 18, 3, '#7a4a2c');
      },
    };
  },
});

MACHINES.push({
  name: 'The loom', kind: 'They weave', every: 1.7,
  how: 'Red lifts half the threads, then the other half. In between, blue has to throw the shuttle through and beat the thread down. The cloth grows as you watch.',
  wrong: 'The shuttle catches in the threads, and the cloth comes out full of holes and loops.',
  make() {
    const N = 14, X0 = 75, GAP = 15; const rows = []; let row = null, beaten = true, hold = 0, foul = 0, was = 0, wasU = 0, shuttle = 60, beater = 0, up = 1, good = 1, fell = 0;
    const height = (u) => { const p = mod(u, 1), side = mod(Math.floor(u), 2) ? 1 : -1, t = smooth((p - 0.76) / 0.24); return side * (1 - 2 * t); };
    const blank = () => Array(N).fill(-1);
    const push = (tight) => { if (!row) return; const want = rows[0]?.par === 0 ? 1 : 0; const par = row[0] === 1 ? 1 : 0; const clean = row.every((s, i) => s === ((i + par) % 2 ? 1 : 0)) && par === want && tight; rows.unshift({ s: row, tight, par, clean }); if (rows.length > 11) rows.pop(); fell = 8; good += ((clean ? 1 : 0) - good) * 0.2; row = null; };
    let par = 0; for (let i = 0; i < 11; i++) rows.push({ s: Array.from({ length: N }, (_, k) => ((k + i) % 2 ? 1 : 0)), tight: true, par: i % 2 ? 1 : 0, clean: true });
    return {
      step(dt, u, v, du, dv) {
        up = height(u); const p = mod(v, 1), side = mod(Math.floor(v), 2) ? -1 : 1, t = clamp((p - 0.04) / 0.46), x = 180 + side * (t * 2 - 1) * 132; hold += dt; fell = Math.max(0, fell - dt * 40);
        if (Math.sign(x - 180) !== Math.sign(shuttle - 180) && Math.abs(x - shuttle) > 200) shuttle = x;
        for (let i = 0; i < N; i++) { const at = X0 + i * GAP; if ((shuttle - at) * (x - at) < 0) { row ??= blank(); const h = (i % 2 ? 1 : -1) * up; row[i] = Math.abs(h) < 0.55 ? 2 : h > 0 ? 0 : 1; if (row[i] === 2) foul = 0.3; } }
        shuttle = x; foul = Math.max(0, foul - dt);
        beater = p > 0.52 && p < 0.75 ? Math.sin(((p - 0.52) / 0.23) * Math.PI) : 0;
        if (beater > 0.5 && row && row.every((s) => s >= 0)) push(Math.abs(up) > 0.5);
        if (beater > 0.12 && Math.abs(up) < 0.55 && rows[0]?.clean) { rows[0].clean = rows[0].tight = false; good -= 0.2 * good; }
        const pu = mod(u, 1); if (wasU < 0.88 && pu >= 0.88 && row) push(false); wasU = pu;
        if (dv === 0) good -= good * dt * 0.5;
      },
      ok: () => good,
      draw(c, u, v) {
        back(c, '#6b4a58', '#3d2a38'); box(c, 44, 0, 14, H, 3, WOOD); box(c, 302, 0, 14, H, 3, WOOD);
        const FELL = 132, x = (i) => X0 + i * GAP;
        c.save(); c.beginPath(); c.rect(60, FELL, 240, H - FELL); c.clip(); let y = FELL - fell;
        rows.forEach((r, k) => {
          const h = r.tight ? 8 : 12, weft = ['#2f8f8a', '#e0a63a', '#c4563f'][mod(Math.floor((k + rows.length) / 2), 3)];
          for (let i = 0; i < N; i++) {
            const left = x(i) - GAP / 2, s = r.s[i];
            c.fillStyle = s === 1 ? '#7a6a55' : '#f4ead4'; c.fillRect(left, y, GAP, h);
            if (s === 1) { box(c, left - 0.5, y + 0.6, GAP + 1, 7, 3, weft); }
            if (s !== 1) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(left, y, 1.6, h); }
            if (s === 2 || !r.tight) { c.lineWidth = 2.6; c.strokeStyle = weft; c.beginPath(); c.arc(x(i), y + 3, 5 + (i % 3), Math.PI, TAU); c.stroke(); }
          } y += h;
        });
        c.restore();
        const thread = (i, high) => { const w = high ? 7 : 5; if (high) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x(i) + 1, 0, 7, FELL); } c.fillStyle = grad(c, x(i) - 4, 0, x(i) + 4, 0, high ? '#fffaf0' : '#b3a184', high ? '#d9c8a8' : '#7d6d57'); c.fillRect(x(i) - w / 2, 0, w, FELL); };
        const raised = (i) => (i % 2 ? 1 : -1) * up;
        for (let i = 0; i < N; i++) if (raised(i) <= 0) thread(i, false);
        const side = mod(Math.floor(v), 2) ? -1 : 1, home = 180 - side * 132;
        if (Math.abs(shuttle - home) > 2) line(c, [[home, FELL - 6], [shuttle, 101 + (foul > 0 ? 3 * Math.sin(foul * 80) : 0)]], 2.4, '#ffcf5e');
        const sy = 101 + (foul > 0 ? 3 * Math.sin(foul * 80) : 0);
        cast(c, shuttle + 2, sy + 5, 27, 7); egg(c, shuttle, sy, 27, 8, foul > 0 ? 0.12 : 0, BLUE); box(c, shuttle - 9, sy - 3, 18, 6, 3, '#ffcf5e');
        for (let i = 0; i < N; i++) if (raised(i) > 0) thread(i, raised(i) > 0.3);
        for (const [k, yb] of [[0, 24], [1, 42]]) { const h = (k ? 1 : -1) * up; box(c, 56, yb - 5 - 4 * h, 248, 9, 4, RED); for (let i = k; i < N; i += 2) { ball(c, x(i), yb - 4 * h, 3, BRASS); } }
        const by = lerp(68, FELL - 6, beater); cast(c, 184, by + 7, 126, 4, 0.25); box(c, 52, by - 5, 256, 10, 3, shade(BLUE, 0.05)); c.fillStyle = shade(BLUE, -0.5); for (let i = 0; i <= N; i++) c.fillRect(x(i) - GAP / 2 - 1, by - 2, 2, 10);
        cog(c, 24, 34, 20, u / 2, RED, 14); rod(c, 24 + 11 * Math.cos(u * Math.PI), 34 + 11 * Math.sin(u * Math.PI), 58, 33 + 4 * up, 4, RED);
        cog(c, 337, 98, 20, v / 2, BLUE, 14); rod(c, 337 + 11 * Math.cos(v * Math.PI), 98 + 11 * Math.sin(v * Math.PI), 306, by, 4, BLUE);
      },
    };
  },
});

MACHINES.push({
  name: 'The bell barrel', kind: 'One follows the other to make a tune', every: 5.2, sound: true,
  how: 'Red turns a barrel with a winding line of pins. Blue slides one hammer from side to side. If it follows the line, each pin trips it under the right bell and the tune plays.',
  wrong: 'The hammer is never where the line is, and the bells hang quiet.',
  make(ring) {
    const TUNE = [0, 1, 2, 4, 1, 2, 3, 2], X = (n) => 86 + n * 47, bells = [0, 0, 0, 0, 0].map(() => 0); let car = 86, hit = 0, last = null, good = 1, spun = 0;
    const where = (v) => { const q = mod(v, 1) * 8, i = Math.floor(q), t = smooth((q - i - 0.28) / 0.44); return X(lerp(TUNE[i], TUNE[(i + 1) % 8], t)); };
    return {
      step(dt, u, v) {
        spun = u; car = where(v); const n = Math.floor(u * 8); hit = Math.max(0, hit - dt * 5); for (let i = 0; i < 5; i++) bells[i] *= Math.exp(-2.6 * dt);
        if (last !== null && n !== last) { const at = TUNE[mod(n, 8)], on = Math.abs(car - X(at)) < 9; if (on) { hit = 1; bells[at] = 1; ring?.(at); } good += ((on ? 1 : 0) - good) * 0.12; } last = n;
      },
      ok: () => good,
      draw(c, u, v) {
        back(c, '#34506b', '#1f3044'); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(i * 48 + 10, 0, 22, H); }
        rod(c, 40, 12, 320, 12, 7, WOOD);
        for (let i = 0; i < 5; i++) {
          const s = 1.18 - i * 0.11, sw = Math.sin(bells[i] * 22) * bells[i] * 0.22; c.save(); c.translate(X(i), 14); c.rotate(sw); c.scale(s, s);
          if (bells[i] > 0.05) { const g = c.createRadialGradient(0, 22, 4, 0, 22, 34); g.addColorStop(0, `rgba(255,226,140,${0.75 * bells[i]})`); g.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = g; c.fillRect(-36, -14, 72, 72); }
          c.fillStyle = grad(c, -16, 0, 16, 0, '#ffe9a8', BRASS, '#7c5517'); c.beginPath(); c.moveTo(-5, 2); c.bezierCurveTo(-12, 8, -9, 22, -17, 32); c.lineTo(17, 32); c.bezierCurveTo(9, 22, 12, 8, 5, 2); c.closePath(); c.fill(); ball(c, 0, 34, 3.6, '#8a6320'); c.restore();
        }
        const cy = 150, R = 52; roll(c, 50, cy - R, 260, R * 2, '#a8432f'); c.save(); c.beginPath(); c.rect(50, cy - R, 260, 2 * R); c.clip();
        const y = (a) => cy - R * Math.cos(a), pts = [];
        for (let k = 0; k <= 64; k++) { const a = (k / 64) * Math.PI; pts.push([where(spun + a / TAU), y(a)]); }
        line(c, pts, 13, 'rgba(255,221,150,.2)'); line(c, pts, 2.5, 'rgba(255,221,150,.6)');
        for (let k = 0; k < 8; k++) { const a = mod(k / 8 - spun, 1) * TAU; if (a < Math.PI) { const px = X(TUNE[k]), py = y(a); cast(c, px + 2, py + 4, 6, 5 * Math.sin(a) + 1); ball(c, px, py - 3 * Math.cos(a), 5.4, BRASS); } } c.restore();
        box(c, 40, cy - R - 3, 12, R * 2 + 6, 3, BRASS); box(c, 308, cy - R - 3, 12, R * 2 + 6, 3, BRASS);
        cog(c, 24, cy, 24, u * 2, RED, 16); rod(c, 40, 84, 336, 84, 5, IRON);
        rod(c, car, 80, 330 + 10 * Math.cos(v * TAU * 2), 76 + 10 * Math.sin(v * TAU * 2), 4, BLUE); cog(c, 336, 80, 20, v * 2, BLUE, 14);
        box(c, car - 11, 74, 22, 19, 4, BLUE); rod(c, car, 93, car, 98 - 3 * hit, 5, BRASS); rod(c, car, 76, car, 62 - 9 * hit, 5, WOOD); ball(c, car, 61 - 9 * hit, 6, '#f3e7cc');
      },
    };
  },
});
