'use strict';
// What the twelve are drawn with. Every picture is 360 by 210, lit from the top left.
const TAU = Math.PI * 2, W = 360, H = 210;
const RED = '#d0402f', BLUE = '#2f73dc', BRASS = '#d9a743', WOOD = '#8d5c35', IRON = '#565962', CREAM = '#f3e7cc';
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const shades = new Map();
/** A colour made lighter (up to 1) or darker (down to -1). */
function shade(hex, by) {
  const key = hex + by;
  let s = shades.get(key);
  if (!s) {
    const to = by > 0 ? 255 : 0, t = Math.abs(by);
    s = '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(hex.slice(i, i + 2), 16), to, t)).toString(16).padStart(2, '0')).join('');
    shades.set(key, s);
  }
  return s;
}
function grad(c, x0, y0, x1, y1, ...stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
function back(c, top, foot) { c.fillStyle = grad(c, 0, 0, 0, H, top, foot); c.fillRect(0, 0, W, H); }
function cast(c, x, y, rx, ry, dark = 0.3) {
  c.fillStyle = `rgba(0,0,0,${dark})`;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
}
function ball(c, x, y, r, col) {
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  g.addColorStop(0, shade(col, 0.55)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.45));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function egg(c, x, y, rx, ry, turn, col) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(1, ry / rx); ball(c, 0, 0, rx, col); c.restore();
}
function box(c, x, y, w, h, r, col) {
  c.fillStyle = grad(c, 0, y, 0, y + h, shade(col, 0.22), col, shade(col, -0.35));
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
/** A round bar lying across: lit along the top. */
function roll(c, x, y, w, h, col) {
  c.fillStyle = grad(c, 0, y, 0, y + h, shade(col, -0.25), shade(col, 0.45), col, shade(col, -0.3), shade(col, -0.6));
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill();
}
function line(c, pts, w, col, cap = 'round') {
  c.lineCap = cap; c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = col;
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}
function rod(c, x1, y1, x2, y2, w, col) {
  line(c, [[x1, y1], [x2, y2]], w, shade(col, -0.45));
  line(c, [[x1 - w * 0.08, y1 - w * 0.08], [x2 - w * 0.08, y2 - w * 0.08]], w * 0.68, col);
  line(c, [[x1 - w * 0.2, y1 - w * 0.2], [x2 - w * 0.2, y2 - w * 0.2]], w * 0.2, shade(col, 0.5));
}
function shape(c, pts, col) {
  c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
}
/** A driving wheel: so many teeth, spokes, and a stone at its middle. `turns` is how far round it is, clockwise. */
function cog(c, x, y, r, turns, col, n = Math.round(r * 0.75), spokes = 4) {
  c.save(); c.translate(x, y);
  cast(c, r * 0.12, r * 0.16, r * 1.06, r * 1.06, 0.28);
  c.rotate(turns * TAU);
  c.fillStyle = shade(col, -0.4); c.beginPath();
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * 0.86;
    c.lineTo(q * Math.cos(a), q * Math.sin(a));
  }
  c.closePath();
  if (spokes) for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU, b = ((i + 1) / spokes) * TAU, g = 0.2;
    c.moveTo(r * 0.64 * Math.cos(a + g), r * 0.64 * Math.sin(a + g));
    c.arc(0, 0, r * 0.64, a + g, b - g); c.lineTo(r * 0.27 * Math.cos((a + b) / 2), r * 0.27 * Math.sin((a + b) / 2)); c.closePath();
  }
  c.fill('evenodd');
  c.lineWidth = r * 0.17; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, r * 0.76, 0, TAU); c.stroke();
  c.rotate(-turns * TAU);
  c.lineWidth = r * 0.05; c.strokeStyle = shade(col, 0.5); c.beginPath(); c.arc(0, 0, r * 0.8, Math.PI * 0.95, Math.PI * 1.65); c.stroke();
  ball(c, 0, 0, r * 0.22, BRASS);
  c.restore();
}
function drops(c, list, col, r = 2) {
  c.fillStyle = col;
  for (const d of list) { c.beginPath(); c.arc(d.x, d.y, r, 0, TAU); c.fill(); }
}
/** Things let go: they fall, and are gone under the foot of the picture or when their time is out. */
function fall(list, dt, g = 420, foot = H + 8) {
  for (const d of list) { d.vy += g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.age = (d.age ?? 0) + dt; }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].y > foot || list[i].age > 4) list.splice(i, 1);
}
/** Up slowly and down quickly, so that it is another thing backwards. */
const lift = (p, up = 0.68) => { p = mod(p, 1); return p < up ? smooth(p / up) : 1 - smooth((p - up) / (1 - up)); };
/** A cam cut to a lift, with its shaft here: what rides on it stands straight over the shaft. */
function cam(c, x, y, low, high, turns, col, of = lift) {
  c.save(); c.translate(x, y); cast(c, 3, 4, low + 4, low + 4, 0.25);
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const p = i / 60, r = low + (high - low) * of(p), a = -Math.PI / 2 + (turns - p) * TAU;
    c.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  c.closePath(); c.fillStyle = shade(col, -0.35); c.fill(); c.lineWidth = 2.4; c.strokeStyle = shade(col, 0.12); c.stroke();
  for (let i = 0; i < 3; i++) { const a = (i / 3 + turns) * TAU; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(low * 0.62 * Math.cos(a), low * 0.62 * Math.sin(a), low * 0.17, 0, TAU); c.fill(); }
  ball(c, 0, 0, low * 0.28, BRASS); c.restore();
}
