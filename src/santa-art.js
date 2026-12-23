// The pictures for the nap before the bill (src/santa.js): Santa's office, his door, and Santa himself.
// The office: 0,0 is the middle of the picture, the desk's top is at about y 100. The door: 0,0 is the middle of its glass.
import { seeded, sheet, glow, spruce } from './film-art.js';
import { F } from './fonts.js';

const TAU = Math.PI * 2;
export const OFFICE = { w: 1800, h: 1750, ox: 900, oy: 800 };
export const DOOR = { w: 2300, h: 1700, ox: 1150, oy: 640 };
export const GLASS = { x: -128, y: -142, w: 256, h: 284 }; // (round at the top)
const ramp = (g, stops) => { for (const [at, col] of stops) g.addColorStop(at, col); return g; };
const mix = (a, b, t) => a + (b - a) * t;
const BULB = ['#ffd68c', '#ff6a5e', '#7fe0a0', '#ffb050', '#9fc8ff'];

export function glassPath(c, grow = 0) {
  const { x, y, w, h } = GLASS, g = grow, r = w / 2 + g;
  c.beginPath(); c.moveTo(x - g, y + h + g); c.lineTo(x - g, y + w / 2); c.arc(x + w / 2, y + w / 2, r, Math.PI, 0); c.lineTo(x + w + g, y + h + g); c.closePath();
}
const quad = (c, pts, fill) => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };

export function gift(c, x, y, w, h, col, rib, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn);
  c.fillStyle = 'rgba(20,10,20,.32)'; c.beginPath(); c.ellipse(0, 1, w * 0.62, w * 0.09, 0, 0, TAU); c.fill();
  c.fillStyle = ramp(c.createLinearGradient(-w / 2, 0, w / 2, 0), [[0, col], [0.6, col], [1, 'rgba(0,0,0,.35)']]);
  c.fillStyle = col; c.fillRect(-w / 2, -h, w, h);
  c.fillStyle = ramp(c.createLinearGradient(-w / 2, 0, w / 2, 0), [[0, 'rgba(255,235,200,.16)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(24,8,30,.42)']]); c.fillRect(-w / 2, -h, w, h);
  c.fillStyle = rib; c.fillRect(-w * 0.08, -h, w * 0.16, h);
  c.fillStyle = col; c.fillRect(-w * 0.54, -h - 3, w * 1.08, h * 0.2); c.fillStyle = 'rgba(255,240,215,.2)'; c.fillRect(-w * 0.54, -h - 3, w * 1.08, 3); c.fillStyle = 'rgba(20,8,26,.2)'; c.fillRect(-w * 0.54, -h - 3 + h * 0.2, w * 1.08, 3);
  c.fillStyle = rib; c.fillRect(-w * 0.09, -h - 3, w * 0.18, h * 0.2);
  for (const d of [-1, 1]) { c.save(); c.translate(0, -h - 4); c.rotate(d * 0.5); c.beginPath(); c.ellipse(d * w * 0.13, -w * 0.05, w * 0.16, w * 0.085, d * -0.25, 0, TAU); c.fill(); c.fillStyle = 'rgba(40,8,20,.28)'; c.beginPath(); c.ellipse(d * w * 0.13, -w * 0.04, w * 0.08, w * 0.035, d * -0.25, 0, TAU); c.fill(); c.fillStyle = rib; c.restore(); }
  c.beginPath(); c.arc(0, -h - 6, w * 0.055, 0, TAU); c.fill();
  c.restore();
}

/** A sagging line of greenery with lights in it. Returns where the lights are, so they can blink. */
function garland(c, x0, y0, x1, y1, sag, r, step = 7, size = 1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step), at = (u) => [mix(x0, x1, u), mix(y0, y1, u) + sag * 4 * u * (1 - u)], lights = [];
  c.lineCap = 'round';
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); for (let j = 0; j < 9; j++) { const a = r(0, TAU), l = r(8, 19) * size; c.strokeStyle = ['#1f4a34', '#2c6644', '#173a2b', '#3b7a52'][j % 4]; c.lineWidth = r(1.6, 3) * size; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.8); c.stroke(); } }
  for (let i = 1, m = Math.max(3, Math.round(n / 5)); i < m; i++) { const [x, y] = at(i / m); lights.push([x + r(-5, 5), y + r(-5, 6), i % BULB.length, r(0, TAU)]); }
  for (const [x, y, b] of lights) { c.fillStyle = BULB[b]; c.beginPath(); c.arc(x, y, 4.4 * size, 0, TAU); c.fill(); }
  return lights;
}

// ---- the office ---------------------------------------------------------------------------------

export function officeSheet(R) {
  const [cv, c] = sheet(OFFICE.w, OFFICE.h, R), r = seeded(12), lights = [];
  c.translate(OFFICE.ox, OFFICE.oy);
  // the wall: green paper with a small star on it, panels below, lit from the lamp
  c.fillStyle = '#2f5148'; c.fillRect(-900, -800, 1800, 1000);
  c.fillStyle = 'rgba(255,226,170,.13)';
  for (let y = -780, k = 0; y < 90; y += 46, k++) for (let x = -900 + (k % 2) * 32; x < 900; x += 64) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, d = i % 2 ? 2.2 : 6; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.fill(); }
  c.fillStyle = '#5b3428'; c.fillRect(-900, 20, 1800, 190); c.fillStyle = '#7a4936'; c.fillRect(-900, 14, 1800, 12);
  for (let x = -900; x < 900; x += 84) { c.fillStyle = 'rgba(30,12,14,.35)'; c.fillRect(x, 28, 4, 180); c.fillStyle = 'rgba(255,210,160,.08)'; c.fillRect(x + 4, 28, 3, 180); }
  // the roof beams, for a tall screen
  c.fillStyle = '#3d251f'; c.fillRect(-900, -800, 1800, 300);
  for (let y = -800; y < -500; y += 50) { c.fillStyle = 'rgba(20,8,10,.4)'; c.fillRect(-900, y, 1800, 3); c.fillStyle = 'rgba(255,190,130,.05)'; c.fillRect(-900, y + 3, 1800, 4); }
  for (const x of [-640, -215, 215, 640]) { c.fillStyle = '#5a372a'; c.fillRect(x - 21, -800, 42, 300); c.fillStyle = 'rgba(20,8,10,.35)'; c.fillRect(x + 10, -800, 11, 300); }
  c.fillStyle = '#6b4231'; c.fillRect(-900, -520, 1800, 34); c.fillStyle = 'rgba(20,8,10,.4)'; c.fillRect(-900, -490, 1800, 9);
  for (const [a, b] of [[-860, -430], [-430, 0], [0, 430], [430, 860]]) lights.push(...garland(c, a, -478, b, -478, 34, r));
  // the floor and its rug
  c.fillStyle = ramp(c.createLinearGradient(0, 205, 0, 700), [[0, '#6d412f'], [1, '#3a2023']]); c.fillRect(-900, 205, 1800, 750);
  for (let i = 0, y = 205; y < 950; i++, y += 22 + i * 7) { c.fillStyle = 'rgba(24,8,12,.34)'; c.fillRect(-900, y, 1800, 3); for (let x = -900 + (i % 2) * 140; x < 900; x += 290) c.fillRect(x, y, 3, 22 + i * 7); }
  c.fillStyle = '#8e2632'; c.beginPath(); c.ellipse(0, 385, 430, 105, 0, 0, TAU); c.fill();
  c.strokeStyle = '#f0d9a8'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 385, 400, 92, 0, 0, TAU); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 385, 372, 82, 0, 0, TAU); c.stroke();
  // night in the window
  const frame = (x, y, w, h, t, col) => { c.fillStyle = 'rgba(14,8,14,.35)'; c.fillRect(x - t + 7, y - t + 9, w + t * 2, h + t * 2); c.fillStyle = col; c.fillRect(x - t, y - t, w + t * 2, h + t * 2); c.fillStyle = 'rgba(255,230,190,.2)'; c.fillRect(x - t, y - t, w + t * 2, 3); };
  frame(-468, -312, 190, 232, 13, '#7a4936');
  c.fillStyle = ramp(c.createLinearGradient(0, -312, 0, -80), [[0, '#0f1d40'], [0.7, '#3b4a86'], [1, '#76699f']]); c.fillRect(-468, -312, 190, 232);
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(240,244,255,${r(0.3, 1).toFixed(2)})`; c.beginPath(); c.arc(r(-464, -282), r(-308, -130), r(0.6, 1.8), 0, TAU); c.fill(); }
  c.fillStyle = '#fff1cc'; c.beginPath(); c.arc(-330, -262, 21, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.rect(-468, -312, 190, 232); c.clip(); c.fillStyle = '#c4d2f0'; c.beginPath(); c.ellipse(-400, -66, 150, 40, 0.06, 0, TAU); c.fill(); spruce(c, -430, -84, 78, { seed: 5 }); spruce(c, -310, -78, 58, { seed: 8 }); c.restore();
  c.fillStyle = '#7a4936'; c.fillRect(-377, -312, 8, 232); c.fillRect(-468, -200, 190, 8); c.fillStyle = '#eef4ff'; c.beginPath(); c.ellipse(-373, -80, 104, 9, 0, Math.PI, 0); c.fill();
  // the clock (it's late)
  c.fillStyle = 'rgba(14,8,14,.3)'; c.beginPath(); c.arc(-139, -296, 49, 0, TAU); c.fill();
  c.fillStyle = '#c08a3e'; c.beginPath(); c.arc(-144, -302, 49, 0, TAU); c.fill(); c.fillStyle = '#fbf1dc'; c.beginPath(); c.arc(-144, -302, 40, 0, TAU); c.fill();
  c.strokeStyle = '#4a2b2a'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.lineWidth = i % 3 ? 2 : 4; c.beginPath(); c.moveTo(-144 + Math.cos(a) * 33, -302 + Math.sin(a) * 33); c.lineTo(-144 + Math.cos(a) * 36, -302 + Math.sin(a) * 36); c.stroke(); }
  c.lineWidth = 5; c.beginPath(); c.moveTo(-144, -302); c.lineTo(-139, -323); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(-144, -302); c.lineTo(-170, -309); c.stroke();
  // the shelf of toys
  c.fillStyle = 'rgba(14,8,14,.3)'; c.fillRect(66, -236, 330, 14); c.fillStyle = '#8a563d'; c.fillRect(60, -248, 330, 15); c.fillStyle = 'rgba(255,225,180,.25)'; c.fillRect(60, -248, 330, 3);
  gift(c, 100, -248, 46, 36, '#d8a03c', '#fff4dc'); gift(c, 104, -290, 30, 22, '#3f7d5b', '#ffe1a0', 0.05);
  { // a bear
    const bx = 172, by = -248; c.fillStyle = '#a8703f'; for (const [x, y, a, b] of [[0, -22, 20, 22], [0, -54, 17, 15], [-14, -67, 6.5, 6.5], [14, -67, 6.5, 6.5], [-15, -5, 9, 7], [15, -5, 9, 7], [-20, -26, 6, 11], [20, -26, 6, 11]]) { c.beginPath(); c.ellipse(bx + x, by + y, a, b, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#e3bd8b'; c.beginPath(); c.ellipse(bx, by - 49, 8, 6, 0, 0, TAU); c.ellipse(bx, by - 20, 11, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#2a171c'; for (const x of [-6, 6]) { c.beginPath(); c.arc(bx + x, by - 58, 2, 0, TAU); c.fill(); } c.beginPath(); c.arc(bx, by - 52, 2.6, 0, TAU); c.fill(); c.fillStyle = '#c3303a'; c.fillRect(bx - 12, by - 41, 24, 5);
  }
  { // a little train
    const x = 226, y = -248; c.fillStyle = '#c3303a'; c.fillRect(x, y - 27, 38, 18); c.fillRect(x + 24, y - 42, 20, 33); c.fillStyle = '#2f6b4a'; c.fillRect(x + 50, y - 26, 32, 17); c.fillStyle = '#ffd98a'; c.fillRect(x + 6, y - 39, 8, 12); c.fillRect(x + 29, y - 37, 10, 10);
    c.fillStyle = '#2b1a22'; for (const q of [8, 24, 38, 58, 74]) { c.beginPath(); c.arc(x + q, y - 6, 6, 0, TAU); c.fill(); }
  }
  gift(c, 352, -248, 40, 48, '#a3324a', '#ffe1a0');
  // the nice list, longer than the wall
  c.save(); c.translate(296, -196); c.rotate(0.02);
  c.fillStyle = 'rgba(14,8,14,.3)'; c.fillRect(-46, 6, 104, 208); c.fillStyle = '#f7ead0'; c.fillRect(-52, 0, 104, 206); c.fillStyle = '#e3cfa6'; c.beginPath(); c.ellipse(0, 206, 56, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#c9a975'; c.fillRect(-58, -7, 116, 12);
  c.fillStyle = '#a3222e'; c.font = F.brush(31); c.textAlign = 'center'; c.fillText('nice list', 0, 36);
  c.strokeStyle = '#8a7358'; c.lineWidth = 2.4; for (let i = 0; i < 9; i++) { const y = 58 + i * 16; c.beginPath(); c.moveTo(-28, y); c.lineTo(-28 + r(38, 66), y + r(-1, 1)); c.stroke(); c.strokeStyle = '#2f7a4d'; c.beginPath(); c.moveTo(-43, y - 2); c.lineTo(-40, y + 2); c.lineTo(-34, y - 6); c.stroke(); c.strokeStyle = '#8a7358'; }
  c.restore();
  // the tree in the corner, and what's piled under it
  spruce(c, -585, 262, 520, { seed: 14, dark: '#15382c', mid: '#2c6247', snow: 0 });
  for (let i = 0; i < 46; i++) { const v = r(0.1, 0.86), half = 520 * 0.24 * (1 - v * 0.95), x = -585 + r(-0.9, 0.9) * half, y = 262 - v * 520; lights.push([x, y, i % BULB.length, r(0, TAU)]); c.fillStyle = BULB[i % BULB.length]; c.beginPath(); c.arc(x, y, i % 4 ? 4.5 : 8, 0, TAU); c.fill(); }
  c.fillStyle = '#ffdf8e'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, d = i % 2 ? 11 : 26; c.lineTo(-585 + Math.cos(a) * d, -262 + Math.sin(a) * d); } c.fill();
  gift(c, -665, 290, 92, 74, '#c3303a', '#ffe9c4'); gift(c, -545, 296, 74, 58, '#e8dcc4', '#c3303a'); gift(c, -470, 286, 56, 80, '#2f6b4a', '#ffd98a');
  gift(c, 560, 290, 120, 96, '#2f6b4a', '#f3e2c0'); gift(c, 640, 298, 80, 132, '#d8a03c', '#a3222e'); gift(c, 545, 194, 74, 50, '#c3303a', '#fff4dc', 0.03); gift(c, 760, 300, 130, 90, '#8c2f55', '#ffe1a0');
  // his chair
  c.fillStyle = 'rgba(14,8,14,.34)'; c.beginPath(); c.roundRect(-104, -178, 224, 300, 70); c.fill();
  c.fillStyle = '#7b4a24'; c.beginPath(); c.roundRect(-116, -190, 224, 310, [84, 84, 20, 20]); c.fill(); c.fillStyle = '#e0ab55'; c.beginPath(); c.roundRect(-110, -184, 212, 300, [80, 80, 16, 16]); c.fill();
  c.fillStyle = ramp(c.createRadialGradient(-20, -110, 20, -4, -60, 200), [[0, '#8c2436'], [1, '#4d1226']]); c.beginPath(); c.roundRect(-98, -172, 188, 288, [70, 70, 12, 12]); c.fill();
  c.fillStyle = '#e0ab55'; for (const [x, y] of [[-52, -112], [-4, -132], [44, -112], [-28, -68], [20, -68]]) { c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); }
  // evening: dark at the edges, warm round the lamp
  c.fillStyle = 'rgba(28,14,48,.36)'; c.fillRect(-900, -800, 1800, 1750);
  c.globalCompositeOperation = 'soft-light'; c.fillStyle = ramp(c.createRadialGradient(-150, -60, 20, -90, 0, 620), [[0, 'rgba(255,214,130,1)'], [0.45, 'rgba(255,180,96,.55)'], [1, 'rgba(40,16,60,.5)']]); c.fillRect(-900, -800, 1800, 1750); c.globalCompositeOperation = 'source-over';
  return { cv, lights };
}

/** The desk, and what stands on it (all but Santa's arms and head, which lie on top). */
export function deskSheet(R) {
  const w = 760, h = 600, [cv, c] = sheet(w, h, R);
  c.translate(w / 2, 130);
  c.fillStyle = 'rgba(16,6,14,.36)'; c.beginPath(); c.ellipse(0, 304, 340, 26, 0, 0, TAU); c.fill();
  quad(c, [[-292, 74], [292, 74], [330, 152], [-330, 152]], ramp(c.createLinearGradient(-330, 0, 330, 0), [[0, '#a5683f'], [0.35, '#d39355'], [1, '#7a4631']]));
  c.save(); c.clip(); c.strokeStyle = 'rgba(80,36,24,.3)'; c.lineWidth = 1.6; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-330, 82 + i * 11); c.bezierCurveTo(-120, 78 + i * 11.5, 100, 88 + i * 10.5, 330, 81 + i * 11); c.stroke(); } c.restore();
  c.fillStyle = '#8c5236'; c.fillRect(-330, 152, 660, 16); c.fillStyle = 'rgba(255,222,170,.35)'; c.fillRect(-330, 152, 660, 3);
  c.fillStyle = ramp(c.createLinearGradient(0, 168, 0, 300), [[0, '#5d3226'], [1, '#40211f']]); c.fillRect(-312, 168, 624, 132);
  for (const x of [-296, 124]) for (const y of [180, 238]) { c.fillStyle = '#74432f'; c.fillRect(x, y, 172, 48); c.strokeStyle = 'rgba(24,8,12,.4)'; c.lineWidth = 3; c.strokeRect(x + 6, y + 6, 160, 36); c.fillStyle = '#e8b660'; c.beginPath(); c.arc(x + 86, y + 24, 6, 0, TAU); c.fill(); }
  c.fillStyle = '#4b281f'; c.fillRect(-112, 180, 224, 120); // (where his knees go)
  // the printer
  c.fillStyle = 'rgba(40,14,18,.3)'; c.beginPath(); c.ellipse(-222, 128, 74, 12, 0, 0, TAU); c.fill();
  c.fillStyle = '#d9d2c4'; c.beginPath(); c.roundRect(-284, 58, 124, 68, 10); c.fill(); c.fillStyle = '#f3eddf'; c.beginPath(); c.roundRect(-290, 48, 136, 26, 9); c.fill();
  c.fillStyle = '#463a44'; c.beginPath(); c.roundRect(-272, 55, 100, 8, 4); c.fill(); c.fillStyle = 'rgba(40,20,50,.18)'; c.fillRect(-184, 78, 24, 46);
  c.fillStyle = '#8f8796'; c.beginPath(); c.roundRect(-268, 92, 66, 20, 5); c.fill(); c.fillStyle = '#c3303a'; c.beginPath(); c.arc(-184, 92, 5, 0, TAU); c.fill();
  // cocoa and a bitten cookie
  c.fillStyle = 'rgba(40,14,18,.3)'; c.beginPath(); c.ellipse(-122, 138, 32, 7, 0, 0, TAU); c.fill();
  c.strokeStyle = '#c3303a'; c.lineWidth = 6; c.beginPath(); c.arc(-104, 118, 10, -1.2, 1.4); c.stroke(); c.fillStyle = '#c3303a'; c.beginPath(); c.roundRect(-142, 100, 38, 38, [3, 3, 10, 10]); c.fill(); c.fillStyle = '#fff4e0'; c.fillRect(-142, 112, 38, 7); c.fillStyle = '#5a2e22'; c.beginPath(); c.ellipse(-123, 101, 18, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-128, 100, 6, 3, 0, 0, TAU); c.ellipse(-117, 101, 5, 2.6, 0, 0, TAU); c.fill();
  // a present he was still wrapping
  gift(c, 284, 118, 54, 40, '#2f6b4a', '#ffe1a0', 0.02);
  // the ones he got done, on the rug
  gift(c, -246, 372, 96, 84, '#2f6b4a', '#f3e2c0'); gift(c, -160, 396, 78, 56, '#d8a03c', '#a3222e', -0.02); gift(c, 236, 376, 84, 100, '#e8dcc4', '#c3303a'); gift(c, 158, 400, 70, 50, '#8c2f55', '#ffe1a0', 0.03); gift(c, -250, 285, 54, 40, '#c3303a', '#fff4dc', -0.05);
  return { cv, w, h, ox: w / 2, oy: 130 };
}

/** The laptop, turned half towards him. done: 0–1, how far the bill has got. */
export function laptop(c, t, done, hush) {
  const A = [160, 78], B = [224, 122], A1 = [180, -14], B1 = [250, 20], A2 = [88, 100], B2 = [150, 148];
  quad(c, [[A[0] - 4, A[1] + 8], [B[0] + 14, B[1] + 6], [B2[0] + 8, B2[1] + 7], [A2[0] - 6, A2[1] + 6]], 'rgba(40,14,18,.34)');
  quad(c, [A, B, B2, A2], '#aeb4c6'); quad(c, [B, B2, [B2[0], B2[1] + 6], [B[0], B[1] + 6]], '#767d95'); quad(c, [A2, B2, [B2[0], B2[1] + 6], [A2[0], A2[1] + 5]], '#8c93aa');
  const on = (u, v) => [mix(mix(A2[0], A[0], u), mix(B2[0], B[0], u), v), mix(mix(A2[1], A[1], u), mix(B2[1], B[1], u), v)];
  c.fillStyle = '#4a5068'; for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const [x, y] = on(0.42 + i * 0.13, 0.1 + j * 0.125); c.beginPath(); c.ellipse(x, y, 3.6, 2.4, 0.5, 0, TAU); c.fill(); }
  quad(c, [[A[0] - 2, A[1]], [B[0] + 2, B[1] + 2], [B1[0] + 6, B1[1] - 4], [A1[0] - 2, A1[1] - 7]], '#7d849c');
  quad(c, [[A[0] + 3, A[1] - 7], [B[0] + 1, B[1] - 8], [B1[0], B1[1] + 2], [A1[0] + 2, A1[1]]], done >= 1 ? '#d8ffe6' : '#e4efff');
  // what's on it, in the screen's own slant
  c.save(); c.transform((B1[0] - A1[0]) / 100, (B1[1] - A1[1]) / 100, (A[0] - A1[0]) / 100, (A[1] - A1[1]) / 100, A1[0] + 2, A1[1]);
  c.fillStyle = '#a3222e'; c.font = F.brush(27); c.textAlign = 'center'; c.fillText('the bill', 50, 27);
  c.fillStyle = '#c3cfe6'; c.fillRect(12, 38, 76, 13); c.fillStyle = done >= 1 ? '#2f9a5c' : '#c3303a'; c.fillRect(12, 38, 76 * mix(0.03, 1, done), 13);
  c.fillStyle = '#4b5675'; c.font = F.hand(21); c.fillText(done >= 1 ? 'done!' : `${Math.round(mix(2, 100, done))}%`, 50, 72);
  if (!done && Math.sin(t * 3) > 0) { c.fillStyle = '#8a97b8'; c.fillRect(44, 80, 12, 3); }
  c.restore(); void hush;
}

// ---- Santa, from the front ---------------------------------------------------------------------

export function santaBody(c, m) {
  const y = mix(42, -16, m.up) - m.jump * 24 + m.breath * -3.5, w = 104 + m.breath * 2.5;
  c.fillStyle = ramp(c.createLinearGradient(-110, 0, 110, 0), [[0, '#b02632'], [0.45, '#d5353f'], [1, '#7e1526']]);
  c.beginPath(); c.moveTo(-w - 10, 130); c.bezierCurveTo(-w - 8, y + 40, -84, y + 4, -34, y - 4); c.lineTo(34, y - 4); c.bezierCurveTo(84, y + 4, w + 8, y + 40, w + 10, 130); c.fill();
  c.fillStyle = '#fff7ea'; c.beginPath(); c.roundRect(-12, y, 24, 140, 8); c.fill();
}

const sleeve = (c, s, e, h, back) => {
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = 'rgba(60,8,20,.35)'; c.lineWidth = 47; c.beginPath(); c.moveTo(s[0], s[1] + 3); c.quadraticCurveTo(e[0], e[1] + 4, h[0], h[1] + 3); c.stroke();
  c.strokeStyle = back ? '#b22733' : '#d23540'; c.lineWidth = 42; c.beginPath(); c.moveTo(...s); c.quadraticCurveTo(...e, ...h); c.stroke();
  c.strokeStyle = 'rgba(255,170,150,.28)'; c.lineWidth = 9; c.beginPath(); c.moveTo(s[0], s[1] - 11); c.quadraticCurveTo(e[0], e[1] - 12, h[0], h[1] - 11); c.stroke();
  const a = Math.atan2(h[1] - e[1], h[0] - e[0]);
  c.save(); c.translate(...h); c.rotate(a);
  c.fillStyle = '#2f6b4a'; c.beginPath(); c.ellipse(27, 0, 22, 18, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(20, a > 1.7 || a < -1.7 ? 15 : -15, 8, 11, 0.5, 0, TAU); c.fill();
  c.fillStyle = 'rgba(190,240,200,.2)'; c.beginPath(); c.ellipse(27, -6, 14, 6, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff9ee'; c.beginPath(); c.roundRect(-6, -25, 20, 50, 10); c.fill(); c.fillStyle = 'rgba(120,130,170,.22)'; c.beginPath(); c.roundRect(-6, 6, 20, 19, 10); c.fill();
  c.restore();
};
/** arms: [[elbow, hand] left, [elbow, hand] right] */
export function santaArms(c, m) {
  const y = mix(80, 32, m.up) - m.jump * 20;
  sleeve(c, [84, y], m.right[0], m.right[1], true);
  sleeve(c, [-84, y], m.left[0], m.left[1], false);
}

export function santaHead(c, m) {
  c.save();
  c.translate(mix(-4, 0, m.up) + m.dx, mix(46, -62, m.up) - m.jump * 36 + m.breath * -2); c.rotate(m.tilt); c.scale(1.08, 1.08);
  const o = m.eye, soft = mix(0.74, 1, m.up), wide = m.wide;
  // the hat, and its tail, which has a life of its own
  const tx = mix(96, 84, m.up) + m.tail[0], ty = mix(26, 6, m.up) + m.tail[1];
  c.fillStyle = ramp(c.createLinearGradient(-50, -90, 70, -20), [[0, '#e2434b'], [0.6, '#c22a36'], [1, '#84182a']]);
  c.beginPath(); c.moveTo(-54, -26); c.bezierCurveTo(-58, -82, -20, -112, 22, -102); c.bezierCurveTo(60, -94, tx + 6, ty - 62, tx + 8, ty - 6); c.lineTo(tx - 12, ty - 2); c.bezierCurveTo(tx - 14, ty - 34, 62, -52, 54, -26); c.closePath(); c.fill();
  c.fillStyle = '#fff9ee'; c.beginPath(); c.arc(tx, ty + 6, 15, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,130,170,.2)'; c.beginPath(); c.arc(tx + 3, ty + 10, 10, 0, TAU); c.fill();
  // face
  c.fillStyle = ramp(c.createRadialGradient(-14, -14, 6, 0, 4, 58), [[0, '#fbd3b2'], [0.7, '#f0b48f'], [1, '#d68f72']]); c.beginPath(); c.ellipse(0, 2, 51, 46, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(232,92,84,.42)'; for (const x of [-32, 32]) { c.beginPath(); c.ellipse(x, 14, 12, 9, 0, 0, TAU); c.fill(); }
  // eyes
  c.lineCap = 'round';
  for (const x of [-20, 20]) {
    const e = x < 0 ? Math.max(o, m.peek) : o;
    if (e < 0.12) { c.strokeStyle = '#4a2629'; c.lineWidth = 3.4; c.beginPath(); if (m.smile > 0.5) c.arc(x, 0, 8, Math.PI * 1.12, Math.PI * 1.88); else c.arc(x, -9, 9, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); } else {
      c.fillStyle = '#fffdf6'; c.beginPath(); c.ellipse(x, -5, 9.5 + wide * 2, (10 + wide * 3.5) * e, 0, 0, TAU); c.fill(); c.save(); c.clip(); c.fillStyle = '#3a4f8c'; c.beginPath(); c.arc(x + m.look[0], -4 + m.look[1], 5.6 - wide * 1.6, 0, TAU); c.fill(); c.fillStyle = '#1b1420'; c.beginPath(); c.arc(x + m.look[0], -4 + m.look[1], 3 - wide * 0.6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + m.look[0] - 2, -7 + m.look[1], 1.7, 0, TAU); c.fill(); c.restore();
      if (e < 0.75) { c.strokeStyle = '#8a4a3e'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 10, -5 - 9 * e); c.quadraticCurveTo(x, -8 - 11 * e, x + 10, -5 - 9 * e); c.stroke(); }
    }
  }
  // beard, with the mouth in it
  c.save(); c.translate(0, 14); c.scale(1, soft);
  c.fillStyle = ramp(c.createLinearGradient(0, -10, 0, 84), [[0, '#ffffff'], [0.6, '#f0f1f8'], [1, '#c4cce4']]);
  c.beginPath(); c.moveTo(-52, -20); c.bezierCurveTo(-64, 12, -58, 44, -40, 54); c.bezierCurveTo(-36, 70, -20, 74, -13, 70); c.bezierCurveTo(-6, 84, 10, 84, 15, 70); c.bezierCurveTo(24, 74, 38, 68, 41, 53); c.bezierCurveTo(58, 42, 64, 12, 52, -20); c.bezierCurveTo(46, 2, 26, 6, 0, 6); c.bezierCurveTo(-26, 6, -46, 2, -52, -20); c.fill();
  c.strokeStyle = 'rgba(130,142,184,.34)'; c.lineWidth = 2.4; for (const [x0, y0, x1, y1] of [[-34, 22, -28, 48], [-14, 34, -10, 60], [12, 34, 14, 58], [33, 22, 28, 46]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 - 3, (y0 + y1) / 2, x1, y1); c.stroke(); }
  c.fillStyle = '#6d1f2b';
  if (m.smile > 0.5) { c.beginPath(); c.moveTo(-13, 15); c.quadraticCurveTo(0, 35, 13, 15); c.closePath(); c.fill(); } else { c.beginPath(); c.ellipse(0, 20, 6 + wide * 4, 2 + m.mouth * 11, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-10, -9, -34, -6, -44, 10); c.bezierCurveTo(-32, 20, -10, 20, 0, 10); c.bezierCurveTo(10, 20, 32, 20, 44, 10); c.bezierCurveTo(34, -6, 10, -9, 0, 2); c.fill(); c.strokeStyle = 'rgba(130,142,184,.4)'; c.lineWidth = 1.8; c.stroke();
  c.restore();
  c.fillStyle = ramp(c.createRadialGradient(-4, 5, 1, 0, 9, 13), [[0, '#ffc0a4'], [1, '#e0806c']]); c.beginPath(); c.ellipse(0, 9, 12, 9.5, 0, 0, TAU); c.fill();
  // glasses: crooked until he's up
  c.save(); c.translate(mix(5, 0, m.up), mix(7, -1, m.up)); c.rotate(mix(0.17, 0, m.up)); c.strokeStyle = '#d99a38'; c.lineWidth = 3; c.fillStyle = `rgba(200,225,255,${0.14 + m.glow * 0.16})`;
  for (const x of [-20, 20]) { c.beginPath(); c.arc(x, -4, 16.5, 0, TAU); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-4, -6); c.quadraticCurveTo(0, -10, 4, -6); c.stroke(); c.restore();
  // brows and the fur of the hat
  c.strokeStyle = '#ffffff'; c.lineWidth = 7.5; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 11, -25 - wide * 7 - m.smile * 2); c.quadraticCurveTo(d * 21, -31 - wide * 9, d * 32, -23 - wide * 4); c.stroke(); }
  c.fillStyle = '#fff9ee'; c.beginPath(); c.moveTo(-60, -28); c.bezierCurveTo(-64, -46, -48, -52, -38, -50); c.bezierCurveTo(-14, -60, 16, -60, 38, -50); c.bezierCurveTo(52, -52, 64, -44, 60, -28); c.bezierCurveTo(56, -18, 44, -22, 36, -26); c.bezierCurveTo(14, -36, -14, -36, -36, -26); c.bezierCurveTo(-46, -21, -57, -18, -60, -28); c.fill();
  c.fillStyle = 'rgba(120,130,170,.18)'; c.beginPath(); c.moveTo(-58, -26); c.bezierCurveTo(-20, -46, 20, -46, 58, -26); c.bezierCurveTo(54, -18, 44, -22, 36, -26); c.bezierCurveTo(14, -36, -14, -36, -36, -26); c.bezierCurveTo(-46, -21, -55, -18, -58, -26); c.fill();
  // the bubble at his nose
  if (m.bubble > 0) { const b = m.bubble; c.save(); c.translate(-9 - b * 0.7, 14 + b * 0.62); c.fillStyle = 'rgba(190,226,255,.36)'; c.strokeStyle = 'rgba(235,248,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, b, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-b * 0.36, -b * 0.4, b * 0.2, b * 0.12, -0.7, 0, TAU); c.fill(); c.restore(); }
  c.restore();
}

// ---- the door -------------------------------------------------------------------------------------

export function wallSheet(R) {
  const [cv, c] = sheet(DOOR.w, DOOR.h, R), r = seeded(31), lights = [];
  c.translate(DOOR.ox, DOOR.oy);
  const X = -DOOR.ox, Y = -DOOR.oy, floor = 690;
  // logs, in the blue of the evening
  for (let y = Y - 10, i = 0; y < floor; y += 62, i++) {
    c.fillStyle = ramp(c.createLinearGradient(0, y, 0, y + 62), [[0, '#6b5a78'], [0.25, '#4d4365'], [0.8, '#2d2949'], [1, '#1b1a35']]); c.fillRect(X, y, DOOR.w, 62);
    c.strokeStyle = 'rgba(16,14,36,.3)'; c.lineWidth = 2; for (let k = 0; k < 14; k++) { const x = r(X, -X), w = r(60, 260), q = y + r(12, 52); c.beginPath(); c.moveTo(x, q); c.quadraticCurveTo(x + w / 2, q + r(-4, 4), x + w, q); c.stroke(); }
  }
  // light from the glass on the wall
  c.globalCompositeOperation = 'lighter'; c.fillStyle = ramp(c.createRadialGradient(0, 0, 60, 0, 40, 620), [[0, 'rgba(255,176,86,.4)'], [0.5, 'rgba(255,150,80,.12)'], [1, 'rgba(255,150,80,0)']]); c.fillRect(X, Y, DOOR.w, DOOR.h); c.globalCompositeOperation = 'source-over';
  // the snow, and the step
  c.fillStyle = ramp(c.createLinearGradient(0, floor - 40, 0, floor + 380), [[0, '#dfe7fb'], [0.2, '#a9bbe6'], [1, '#54699f']]);
  c.beginPath(); c.moveTo(X, floor - 8); c.bezierCurveTo(-700, floor - 46, -480, floor + 2, -270, floor - 14); c.lineTo(270, floor - 14); c.bezierCurveTo(470, floor + 6, 760, floor - 50, -X, floor - 12); c.lineTo(-X, floor + 400); c.lineTo(X, floor + 400); c.fill();
  c.fillStyle = '#3c3350'; c.fillRect(-268, 672, 536, 40); c.fillStyle = '#e8eefc'; c.beginPath(); c.roundRect(-280, 662, 560, 20, 10); c.fill();
  c.save(); c.translate(0, 742); c.fillStyle = '#7a3b34'; c.beginPath(); c.roundRect(-150, -24, 300, 60, 8); c.fill(); c.strokeStyle = '#e9c98c'; c.lineWidth = 3; c.strokeRect(-140, -15, 280, 42); c.fillStyle = '#f3dcae'; c.font = F.brush(36); c.textAlign = 'center'; c.fillText('ho ho ho', 0, 17); c.restore();
  c.fillStyle = ramp(c.createRadialGradient(0, 720, 20, 0, 740, 420), [[0, 'rgba(255,190,110,.34)'], [1, 'rgba(255,190,110,0)']]); c.fillRect(-460, 640, 920, 300);
  // the frame round the door, its greenery and its sign
  c.fillStyle = 'rgba(12,10,30,.4)'; c.fillRect(-248, -224, 510, 898); c.fillStyle = '#d9cdbb'; c.fillRect(-258, -236, 516, 908); c.fillStyle = '#f6eddc'; c.fillRect(-250, -228, 492, 900); c.fillStyle = '#b8a78f'; c.fillRect(-222, -200, 444, 872); c.fillStyle = '#1c1220'; c.fillRect(-216, -194, 432, 866);
  c.fillStyle = '#eef4ff'; c.beginPath(); c.moveTo(-286, -236); c.bezierCurveTo(-280, -268, -180, -262, -120, -266); c.bezierCurveTo(-40, -276, 60, -260, 130, -268); c.bezierCurveTo(220, -274, 282, -262, 286, -236); c.closePath(); c.fill();
  for (const [x, l] of [[-250, 34], [-206, 22], [-150, 40], [-98, 20], [96, 26], [152, 44], [212, 24], [256, 36]]) quad(c, [[x - 6, -238], [x + 6, -238], [x, -238 + l]], 'rgba(214,230,255,.85)');
  lights.push(...garland(c, -250, 660, -252, -210, 0, r, 9, 1.15), ...garland(c, 250, 660, 252, -210, 0, r, 9, 1.15), ...garland(c, -262, -214, 0, -222, 26, r, 8, 1.2), ...garland(c, 0, -222, 262, -214, 26, r, 8, 1.2));
  c.save(); c.translate(0, -330); c.strokeStyle = '#8a6a3a'; c.lineWidth = 4; for (const x of [-100, 100]) { c.beginPath(); c.moveTo(x, -36); c.lineTo(x * 0.6, -84); c.stroke(); } c.fillStyle = '#7b4a30'; c.beginPath(); c.roundRect(-158, -42, 316, 82, 12); c.fill(); c.strokeStyle = '#e0ab55'; c.lineWidth = 3; c.beginPath(); c.roundRect(-150, -34, 300, 66, 9); c.stroke(); c.fillStyle = '#ffe9bd'; c.font = F.brush(46); c.textAlign = 'center'; c.fillText('santa’s office', 0, 14); c.fillStyle = '#eef4ff'; c.beginPath(); c.moveTo(-162, -38); c.bezierCurveTo(-120, -62, 110, -58, 162, -38); c.bezierCurveTo(100, -30, -90, -32, -162, -38); c.fill(); c.restore();
  // a lantern and a small tree on each side
  for (const d of [-1, 1]) {
    const x = d * 356; spruce(c, x + d * 50, 700, 330, { seed: 40 + d, dark: '#12302f', mid: '#2b5a4c', snowCol: '#eaf2ff' });
    for (let i = 0; i < 22; i++) { const v = r(0.1, 0.86), half = 330 * 0.24 * (1 - v * 0.95), lx = x + d * 50 + r(-0.9, 0.9) * half, ly = 700 - v * 330; lights.push([lx, ly, i % BULB.length, r(0, TAU)]); }
    c.fillStyle = '#5b3a2c'; c.beginPath(); c.moveTo(x + d * 50 - 40, 690); c.lineTo(x + d * 50 + 40, 690); c.lineTo(x + d * 50 + 31, 748); c.lineTo(x + d * 50 - 31, 748); c.fill();
    c.fillStyle = '#2b2138'; c.fillRect(d * 318 - 4, 30, 8, 26); c.beginPath(); c.moveTo(d * 318 - 26, 82); c.lineTo(d * 318, 50); c.lineTo(d * 318 + 26, 82); c.fill(); c.fillRect(d * 318 - 22, 140, 44, 8); c.fillStyle = '#ffd98a'; c.fillRect(d * 318 - 18, 82, 36, 58); c.fillStyle = '#fff6d8'; c.beginPath(); c.ellipse(d * 318, 116, 7, 14, 0, 0, TAU); c.fill(); c.strokeStyle = '#2b2138'; c.lineWidth = 3; c.strokeRect(d * 318 - 18, 82, 36, 58); lights.push([d * 318, 112, 0, 1, 5]);
    c.fillStyle = '#eef4ff'; c.beginPath(); c.ellipse(d * 318, 60, 24, 7, 0, Math.PI, 0); c.fill();
  }
  c.fillStyle = ramp(c.createRadialGradient(0, 180, 300, 0, 180, 1150), [[0, 'rgba(10,12,40,0)'], [1, 'rgba(10,12,40,.62)']]); c.fillRect(X, Y, DOOR.w, DOOR.h);
  return { cv, lights };
}

/** The door itself, with a hole for its glass. */
export function doorSheet(R) {
  const w = 440, h = 880, ox = 220, oy = 198, [cv, c] = sheet(w, h, R), r = seeded(8);
  c.translate(ox, oy);
  c.fillStyle = ramp(c.createLinearGradient(-216, 0, 216, 0), [[0, '#a92834'], [0.5, '#bf3440'], [1, '#7d1827']]); c.fillRect(-212, -190, 424, 862);
  for (let x = -212; x < 212; x += 53) { c.fillStyle = 'rgba(50,6,18,.3)'; c.fillRect(x, -190, 3, 862); c.fillStyle = 'rgba(255,190,170,.09)'; c.fillRect(x + 3, -190, 3, 862); }
  c.strokeStyle = 'rgba(60,8,20,.22)'; c.lineWidth = 1.6; for (let i = 0; i < 46; i++) { const x = r(-206, 206), y = r(-180, 560), l = r(30, 130); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r(-3, 3), y + l / 2, x, y + l); c.stroke(); }
  // panels under the glass
  for (const x of [-176, 16]) { c.fillStyle = 'rgba(60,6,20,.34)'; c.beginPath(); c.roundRect(x, 452, 160, 176, 8); c.fill(); c.fillStyle = '#ab2a37'; c.beginPath(); c.roundRect(x + 9, 463, 142, 157, 6); c.fill(); c.fillStyle = 'rgba(255,200,180,.14)'; c.fillRect(x + 9, 614, 142, 5); }
  c.fillStyle = 'rgba(40,4,16,.34)'; c.fillRect(-212, 640, 424, 32);
  // the glass's own frame
  glassPath(c, 25); c.fillStyle = 'rgba(50,6,18,.42)'; c.fill(); glassPath(c, 20); c.fillStyle = '#8f5a2e'; c.fill(); glassPath(c, 15); c.fillStyle = '#e3b05c'; c.fill(); glassPath(c, 6); c.fillStyle = '#7a4a26'; c.fill();
  c.globalCompositeOperation = 'destination-out'; glassPath(c); c.fill(); c.globalCompositeOperation = 'source-over';
  // the wreath
  c.save(); c.translate(0, 316); c.lineCap = 'round';
  c.fillStyle = 'rgba(40,4,16,.3)'; c.beginPath(); c.arc(4, 9, 92, 0, TAU); c.arc(4, 9, 40, 0, TAU, true); c.fill();
  for (let i = 0; i < 620; i++) { const a = r(0, TAU), d = r(48, 80), b = a + r(-1.1, 1.1), l = r(12, 24); c.strokeStyle = ['#1f4a34', '#2c6644', '#173a2b', '#3f8259'][i % 4]; c.lineWidth = r(2, 3.6); c.beginPath(); c.moveTo(Math.cos(a) * d, Math.sin(a) * d); c.lineTo(Math.cos(a) * d + Math.cos(b) * l, Math.sin(a) * d + Math.sin(b) * l); c.stroke(); }
  for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + 0.2, d = r(56, 78); c.fillStyle = i % 3 ? '#d5303b' : '#f0c063'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, i % 3 ? 6.5 : 8.5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(Math.cos(a) * d - 2, Math.sin(a) * d - 2.4, 1.8, 0, TAU); c.fill(); }
  c.translate(0, 72); c.fillStyle = '#c3303a'; for (const d of [-1, 1]) { quad(c, [[d * 3, 0], [d * 32, 50], [d * 17, 48], [d * 10, 58]], '#a3222e'); c.fillStyle = '#d5404a'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * 18, -32, d * 54, -26, d * 48, 0); c.bezierCurveTo(d * 54, 22, d * 18, 18, 0, 0); c.fill(); c.fillStyle = 'rgba(80,6,20,.4)'; c.beginPath(); c.ellipse(d * 30, -3, 11, 8, 0, 0, TAU); c.fill(); } c.fillStyle = '#e2535c'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.restore();
  // the knob
  c.fillStyle = '#a8742c'; c.beginPath(); c.roundRect(158, 236, 30, 88, 12); c.fill(); c.fillStyle = ramp(c.createRadialGradient(167, 262, 2, 173, 270, 21), [[0, '#fff0c0'], [0.4, '#eab957'], [1, '#8a5a1e']]); c.beginPath(); c.arc(173, 270, 20, 0, TAU); c.fill(); c.fillStyle = '#3a2418'; c.beginPath(); c.arc(173, 305, 4.6, 0, TAU); c.fill(); c.fillRect(171, 305, 4, 11);
  return { cv, w, h, ox, oy };
}

/** Frost in its corners, and the shine of the glass. */
export function frostSheet(R) {
  const { x, y, w, h } = GLASS, [cv, c] = sheet(w, h, R), r = seeded(55);
  c.translate(-x, -y); glassPath(c); c.clip();
  for (const [fx, fy, s] of [[x, y + h, 120], [x + w, y + h, 104], [x + 14, y + 40, 78], [x + w - 14, y + 34, 84]]) { c.fillStyle = ramp(c.createRadialGradient(fx, fy, 0, fx, fy, s), [[0, 'rgba(236,244,255,.85)'], [0.45, 'rgba(226,238,255,.36)'], [1, 'rgba(226,238,255,0)']]); c.fillRect(x, y, w, h); }
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1;
  for (const [fx, fy, a0] of [[x + 6, y + h - 5, -0.8], [x + w - 6, y + h - 5, -2.3]]) for (let i = 0; i < 9; i++) { const a = a0 + r(-0.7, 0.7), l = r(28, 74); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l); for (let k = 1; k < 5; k++) { const q = (k / 5) * l, px = fx + Math.cos(a) * q, py = fy + Math.sin(a) * q; for (const d of [-0.9, 0.9]) { c.moveTo(px, py); c.lineTo(px + Math.cos(a + d) * (l - q) * 0.28, py + Math.sin(a + d) * (l - q) * 0.28); } } c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.09)'; quad(c, [[x + 40, y], [x + 96, y], [x - 20, y + h], [x - 76, y + h]]); c.fill(); quad(c, [[x + 118, y], [x + 138, y], [x + 22, y + h], [x + 2, y + h]]); c.fill();
  return cv;
}

/** Your own hand, in a mitten, knuckles at 0,0. */
export function mitten(c) {
  c.save(); c.rotate(-0.42);
  c.lineCap = 'round'; c.strokeStyle = '#243a6e'; c.lineWidth = 78; c.beginPath(); c.moveTo(24, 150); c.lineTo(40, 460); c.stroke(); c.strokeStyle = 'rgba(150,180,240,.2)'; c.lineWidth = 14; c.beginPath(); c.moveTo(2, 150); c.lineTo(16, 460); c.stroke();
  c.fillStyle = ramp(c.createLinearGradient(-44, 0, 60, 90), [[0, '#6f9be0'], [0.5, '#4673c0'], [1, '#294a8c']]); c.beginPath(); c.moveTo(-46, 24); c.bezierCurveTo(-50, -8, -20, -12, 6, -8); c.bezierCurveTo(46, -10, 66, 14, 62, 52); c.bezierCurveTo(60, 92, 48, 108, 48, 122); c.lineTo(-12, 122); c.bezierCurveTo(-14, 96, -42, 74, -46, 24); c.fill();
  c.strokeStyle = 'rgba(20,34,80,.4)'; c.lineWidth = 3; for (const x of [-20, 6, 32]) { c.beginPath(); c.moveTo(x, -4); c.quadraticCurveTo(x + 3, 16, x + 1, 34); c.stroke(); }
  c.fillStyle = '#5a88d2'; c.beginPath(); c.ellipse(-16, 60, 17, 35, 0.5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(20,34,80,.35)'; c.beginPath(); c.ellipse(-16, 60, 17, 35, 0.5, -1.2, 1.6); c.stroke();
  c.fillStyle = '#f4f7ff'; c.beginPath(); c.roundRect(-24, 112, 86, 40, 18); c.fill(); c.fillStyle = 'rgba(90,110,170,.2)'; c.beginPath(); c.roundRect(-24, 132, 86, 20, 10); c.fill();
  c.restore();
}

export const lamps = () => ({ warm: glow('255,196,112', 128, 0.1), cool: glow('170,205,255', 128, 0.1), flake: glow('246,250,255', 48, 0.34), bulbs: ['255,214,140', '255,106,94', '127,224,160', '255,176,80', '159,200,255'].map((b) => glow(b, 64, 0.12)) });
