// The pictures in the opening film (src/film.js): the blue-hour sky, the village, the trees, Santa and his reindeer.
// All drawn here, once, onto canvases of their own; the film then only moves them about.

const TAU = Math.PI * 2;
export const NIGHT = {
  ink: '#0a1530', dusk: '#22386d', mauve: '#75609a', rose: '#dd918c', ember: '#f8cb98',
  snow: '#e9f0fb', shade: '#8ea6d3', gold: '#ffd27a', red: '#c3303a',
};

export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return (a = 0, b = 1) => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return a + (s / 4294967296) * (b - a);
  };
}

/** A canvas w × h (CSS px) at R device px each, already scaled, so everything draws in CSS px. */
export function sheet(w, h, R) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * R));
  cv.height = Math.max(1, Math.ceil(h * R));
  const c = cv.getContext('2d');
  c.scale(R, R);
  return [cv, c];
}
const ramp = (g, stops) => { for (const [at, col] of stops) g.addColorStop(at, col); return g; };

/** A soft round light. */
export function glow(rgb, size = 128, core = 0.12) {
  const [cv, c] = sheet(size, size, 1);
  c.fillStyle = ramp(c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2), [
    [0, `rgba(${rgb},1)`], [core, `rgba(${rgb},.62)`], [0.38, `rgba(${rgb},.17)`], [0.7, `rgba(${rgb},.04)`], [1, `rgba(${rgb},0)`],
  ]);
  c.fillRect(0, 0, size, size);
  return cv;
}

// ---- the sky -----------------------------------------------------------------------------

export function drawSky(c, W, H, hy, moon, seed = 5) {
  const r = seeded(seed);
  c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, hy), [
    [0, NIGHT.ink], [0.3, '#142650'], [0.56, NIGHT.dusk], [0.76, NIGHT.mauve], [0.91, NIGHT.rose], [1, NIGHT.ember],
  ]);
  c.fillRect(0, 0, W, H);
  // the last light, low on the left
  c.fillStyle = ramp(c.createRadialGradient(W * 0.2, hy, 0, W * 0.2, hy, Math.max(W, hy) * 0.6), [[0, 'rgba(255,214,150,.5)'], [0.5, 'rgba(245,160,130,.16)'], [1, 'rgba(240,150,130,0)']]);
  c.fillRect(0, 0, W, H);
  const n = Math.round((W * hy) / 2400);
  for (let i = 0; i < n; i++) {
    const y = r(0, 1) ** 1.5 * hy * 0.8, s = r(0, 1) ** 3 * 1.1 + 0.35;
    c.fillStyle = `rgba(235,240,255,${(r(0.25, 0.95) * (1 - y / hy)).toFixed(3)})`;
    c.beginPath(); c.arc(r(0, W), y, s, 0, TAU); c.fill();
  }
  // long thin clouds, lit from below
  for (let i = 0; i < 9; i++) {
    const y = hy * r(0.6, 0.93), x = r(-0.1, 1.1) * W, w = r(0.25, 0.7) * Math.max(W, hy * 0.6), h = r(3, 9);
    c.save();
    c.translate(x, y); c.scale(w / 2, h);
    c.fillStyle = ramp(c.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, i % 2 ? 'rgba(255,196,170,.34)' : 'rgba(70,72,128,.36)'], [1, 'rgba(255,190,170,0)']]);
    c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
    c.restore();
  }
  // the moon
  const { x, y, r: R } = moon;
  c.fillStyle = ramp(c.createRadialGradient(x, y, R * 0.8, x, y, R * 4.4), [[0, 'rgba(255,240,208,.42)'], [0.25, 'rgba(240,216,206,.16)'], [1, 'rgba(200,190,230,0)']]);
  c.fillRect(0, 0, W, H);
  c.save();
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
  c.fillStyle = ramp(c.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R * 1.05), [[0, '#fffdf2'], [0.6, '#fdeecb'], [1, '#efcf9f']]);
  c.fillRect(x - R, y - R, R * 2, R * 2);
  for (const [dx, dy, s, a] of [[-0.35, -0.2, 0.3, 0.13], [0.1, -0.42, 0.2, 0.1], [0.28, 0.08, 0.34, 0.12], [-0.2, 0.36, 0.26, 0.11], [0.45, -0.3, 0.13, 0.1], [0.12, 0.55, 0.16, 0.09]]) {
    const mx = x + dx * R, my = y + dy * R;
    c.fillStyle = ramp(c.createRadialGradient(mx, my, 0, mx, my, s * R), [[0, `rgba(190,150,120,${a * 1.35})`], [0.45, `rgba(190,150,120,${a * 0.9})`], [1, 'rgba(180,140,110,0)']]);
    c.beginPath(); c.arc(mx, my, s * R, 0, TAU); c.fill();
  }
  c.restore();
}

// ---- snow, trees, houses -------------------------------------------------------------------

/** A line of soft hills: y(x). */
export function ridge(W, base, amp, seed) {
  const r = seeded(seed), w = [r(0, TAU), r(0, TAU), r(0, TAU)], f = [r(1.1, 1.6), r(2.4, 3.2), r(5, 6.5)];
  return (x) => base - amp * (0.55 * Math.sin(w[0] + (x / W) * TAU * f[0] * 0.5) + 0.3 * Math.sin(w[1] + (x / W) * TAU * f[1] * 0.5) + 0.1 * Math.sin(w[2] + (x / W) * TAU * f[2] * 0.5));
}
export function hill(c, W, H, y, stops, top) {
  c.beginPath();
  c.moveTo(-4, H + 4);
  for (let x = -4; x <= W + 8; x += 6) c.lineTo(x, y(x));
  c.lineTo(W + 8, H + 4);
  c.closePath();
  c.fillStyle = ramp(c.createLinearGradient(0, top, 0, H), stops);
  c.fill();
}

/** A spruce: x, y is the foot of its trunk. dark/mid: its colours. snow: how much lies on it (0–1). */
export function spruce(c, x, y, h, { dark = '#142a40', mid = '#2c4d5e', snow = 0.8, seed = 1, snowCol = '#dfe9fa' } = {}) {
  const r = seeded(seed * 7919 + 13), tiers = h > 90 ? 8 : h > 40 ? 6 : 5, w = h * 0.27;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#2a1e2c';
  c.fillRect(-h * 0.02, -h * 0.1, h * 0.04, h * 0.11);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, tw = w * (1 - t * 0.86) * r(0.92, 1.07), y0 = -h * (0.07 + t * 0.8), top = y0 - h * (0.3 - t * 0.12);
    const n = Math.max(5, Math.round(11 - t * 5)), edge = [];
    for (let k = 0; k <= n * 2; k++) {
      const u = k / (n * 2) * 2 - 1;
      edge.push([u * tw * (k % 2 ? 0.985 : 1), y0 + (1 - u * u) * h * 0.035 * -0.2 + (k % 2 ? -h * 0.018 : h * r(0.004, 0.022)) + Math.abs(u) * h * 0.018]);
    }
    c.beginPath();
    c.moveTo(0, top);
    c.quadraticCurveTo(-tw * 0.3, y0 - h * 0.075, edge[0][0], edge[0][1]);
    for (const [ex, ey] of edge) c.lineTo(ex, ey);
    c.quadraticCurveTo(tw * 0.3, y0 - h * 0.075, 0, top);
    c.fillStyle = ramp(c.createLinearGradient(-tw, 0, tw, 0), [[0, mid], [0.45, dark], [1, dark]]);
    c.fill();
    if (snow > 0) { // it lies along the top of each tier, in lobes
      c.beginPath();
      c.moveTo(0, top);
      c.quadraticCurveTo(-tw * 0.3, y0 - h * 0.075, -tw * 0.97, edge[1][1] - h * 0.004);
      const m = 6;
      for (let k = 1; k <= m; k++) {
        const u = -0.97 + (k / m) * 1.94, px = -0.97 + ((k - 0.5) / m) * 1.94;
        const lift = (v) => y0 - h * 0.034 - (1 - Math.abs(v)) * h * (0.05 + 0.02 * r(-1, 1));
        c.quadraticCurveTo(px * tw, lift(px) + h * 0.052 * snow * r(0.7, 1.2), u * tw, k === m ? edge.at(-2)[1] - h * 0.004 : lift(u));
      }
      c.quadraticCurveTo(tw * 0.3, y0 - h * 0.075, 0, top);
      c.fillStyle = ramp(c.createLinearGradient(-tw, 0, tw, 0), [[0, snowCol], [0.55, '#a9bfe4'], [1, '#6f8bbf']]);
      c.globalAlpha = 0.92;
      c.fill();
      c.globalAlpha = 1;
    }
  }
  c.restore();
}

function lit(c, x, y, w, h, lamp) { // a window with someone home
  c.drawImage(lamp, x + w / 2 - h * 2.6, y + h / 2 - h * 2.6, h * 5.2, h * 5.2);
  c.fillStyle = ramp(c.createLinearGradient(0, y, 0, y + h), [[0, '#fff0b8'], [1, '#ffb649']]);
  c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(80,36,30,.75)';
  c.fillRect(x + w / 2 - 0.4, y, 0.8, h);
  c.fillRect(x, y + h * 0.45, w, 0.8);
}
function roof(c, pts, thick) { // snow on it, a little too much
  c.beginPath();
  c.moveTo(...pts[0]);
  for (const p of pts.slice(1)) c.lineTo(...p);
  c.lineJoin = c.lineCap = 'round';
  c.lineWidth = thick;
  c.strokeStyle = '#b9cbea';
  c.stroke();
  c.translate(-thick * 0.08, -thick * 0.2);
  c.lineWidth = thick * 0.62;
  c.strokeStyle = '#eef4ff';
  c.stroke();
  c.translate(thick * 0.08, thick * 0.2);
}
export function house(c, x, y, s, wall, lamp, r) {
  const w = 30 * s, h = 17 * s, p = 15 * s;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#4b3148';
  c.fillRect(w * 0.18, -h - p * 0.95, 4.4 * s, 10 * s);
  c.fillStyle = '#eef4ff';
  c.fillRect(w * 0.18 - 0.7 * s, -h - p * 0.95 - 1.6 * s, 5.8 * s, 2.6 * s);
  c.beginPath();
  c.moveTo(-w / 2, 2 * s); c.lineTo(-w / 2, -h); c.lineTo(0, -h - p); c.lineTo(w / 2, -h); c.lineTo(w / 2, 2 * s);
  c.fillStyle = ramp(c.createLinearGradient(-w / 2, 0, w / 2, 0), [[0, wall], [1, '#33243f']]);
  c.fill();
  for (const wx of [-0.33, 0.13]) lit(c, w * wx, -h * 0.74, 6 * s, 7 * s, lamp);
  if (r() > 0.35) lit(c, -2.1 * s, -h - p * 0.42, 4.2 * s, 4.6 * s, lamp);
  roof(c, [[-w * 0.6, -h + 2 * s], [0, -h - p - 1.4 * s], [w * 0.6, -h + 2 * s]], 5.2 * s);
  c.restore();
}
export function church(c, x, y, s, lamp) {
  c.save();
  c.translate(x, y);
  c.fillStyle = ramp(c.createLinearGradient(-24 * s, 0, 24 * s, 0), [[0, '#6a4c6b'], [1, '#33243f']]);
  c.beginPath(); c.moveTo(-4 * s, 2); c.lineTo(-4 * s, -20 * s); c.lineTo(12 * s, -35 * s); c.lineTo(28 * s, -20 * s); c.lineTo(28 * s, 2); c.fill();
  c.fillRect(-15 * s, -46 * s, 14 * s, 48 * s);
  c.beginPath(); c.moveTo(-17 * s, -45 * s); c.lineTo(-8 * s, -80 * s); c.lineTo(1 * s, -45 * s); c.fillStyle = '#41476f'; c.fill();
  c.beginPath(); c.moveTo(-17 * s, -45 * s); c.lineTo(-8 * s, -80 * s); c.lineTo(-8.6 * s, -60 * s); c.lineTo(-11 * s, -45 * s); c.fillStyle = '#e6eefc'; c.fill();
  c.strokeStyle = '#ffd98e'; c.lineWidth = 1.1 * s;
  c.beginPath(); c.moveTo(-8 * s, -80 * s); c.lineTo(-8 * s, -89 * s); c.moveTo(-10.6 * s, -86 * s); c.lineTo(-5.4 * s, -86 * s); c.stroke();
  lit(c, -10.5 * s, -40 * s, 5 * s, 7 * s, lamp);
  lit(c, 3 * s, -15 * s, 4 * s, 9 * s, lamp);
  lit(c, 11 * s, -15 * s, 4 * s, 9 * s, lamp);
  lit(c, 19 * s, -15 * s, 4 * s, 9 * s, lamp);
  roof(c, [[-6 * s, -19 * s], [12 * s, -37 * s], [31 * s, -18 * s]], 5 * s);
  c.restore();
}

// ---- the reindeer (facing right, about 80 long; 0,0 is the middle of the body) ---------------

const DEER_BODY = new Path2D('M-30-3C-31-12-22-17-10-14.500C0-12.500 9-13 15-19C20-25 23-32 27-37.500C29-41 34-42.500 38-40C42-37.500 47-33.500 50.500-31C52.500-29 51.500-26 48.500-25.600C44-25 39.500-25.500 36.500-24C33-20 31.500-11 27-3.500C24 3 15 6.500 5 5.500C-5 4-12 2.500-18 5.500C-26 8.500-31 4-30-3Z');
const DEER_BELLY = new Path2D('M36-24C33-20 31.500-11 27-3.500C24 3 15 6.500 5 5.500C-5 4-12 2.500-18 5.500C-12-1-2-1 8-1C18-2 25-9 29-22C31-25 34-25 36-24Z');
const DEER_TAIL = new Path2D('M-29-7C-35-13-39-12-38.500-7.500C-37-3-33-1-29.500-2Z');
const DEER_EAR = new Path2D('M29.500-37C24-41 20-41.500 18-39.500C20-36 25-34.500 29-34.500Z');
const ANTLERS = new Path2D('M32-40C31-48 26-54 18-57M29.600-47.500C24-47 21-48.500 18.500-51M26-53C25-57 25.500-60 27-63M22-55.500C19-59 18.500-62 19-65M33-41C35-48 39-51 38.500-59M35.600-47.500C39-48 41.500-50 43-53.500M38.500-54C36.500-57 36-60 36.500-63.500');

/** One reindeer without its legs, lit a little by the moon. far: the one behind, darker. */
export function deerSprite(R, far = false) {
  const [cv, c] = sheet(110, 100, R);
  c.translate(48, 76);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = far ? '#6e5a5c' : '#e8c896';
  c.lineWidth = 2.5; c.stroke(ANTLERS);
  if (!far) { c.strokeStyle = '#fff1d0'; c.lineWidth = 0.8; c.save(); c.translate(-0.5, -0.5); c.stroke(ANTLERS); c.restore(); }
  c.fillStyle = far ? '#7a6a72' : '#fff6e8'; c.fill(DEER_TAIL);
  c.fillStyle = ramp(c.createLinearGradient(0, -42, 0, 9), far ? [[0, '#6d4a40'], [1, '#3a2734']] : [[0, '#c98d5c'], [0.5, '#a0663f'], [1, '#5f3a35']]);
  c.fill(DEER_BODY);
  if (!far) {
    c.fillStyle = 'rgba(255,226,186,.42)'; c.fill(DEER_BELLY);
    c.save(); c.clip(DEER_BODY); c.strokeStyle = 'rgba(255,232,196,.6)'; c.lineWidth = 2; c.translate(0, 0.4); c.stroke(DEER_BODY); c.restore();
  }
  c.fillStyle = far ? '#553a38' : '#8a5538'; c.fill(DEER_EAR);
  c.fillStyle = '#23151a'; c.beginPath(); c.arc(38.6, -34.6, 1.55, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(39.1, -35.2, 0.5, 0, TAU); c.fill();
  // the red collar with its bells, and the strap round the middle
  c.strokeStyle = far ? '#7a1f2c' : '#d23a43'; c.lineWidth = 4.2;
  c.beginPath(); c.moveTo(16, -20.500); c.quadraticCurveTo(25, -13, 32.500, -14.500); c.stroke();
  c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, -13.200); c.quadraticCurveTo(3.500, -4, 1, 5.400); c.stroke();
  c.fillStyle = far ? '#b98d4a' : '#ffd675';
  for (const [x, y] of [[18, -17], [22.500, -14.300], [27.300, -12.800], [32, -12.600]]) { c.beginPath(); c.arc(x, y, 1.7, 0, TAU); c.fill(); }
  return { cv, w: 110, h: 100, ox: 48, oy: 76 };
}

/** Its legs at this point of the gallop (phase in turns). */
export function deerLegs(c, phase, far) {
  const leg = (x, y, ph, back) => {
    const s = Math.sin((phase + ph) * TAU), k = Math.cos((phase + ph) * TAU);
    const a = (back ? -0.25 : 0.2) + s * 0.85, bend = back ? 0.35 + 0.75 * Math.max(0, k) : -0.15 - 0.95 * Math.max(0, k);
    const kx = x + Math.sin(a) * 13.5, ky = y + Math.cos(a) * 13.5, b = a + (back ? -bend : bend);
    const hx = kx + Math.sin(b) * 14.5, hy = ky + Math.cos(b) * 14.5;
    c.strokeStyle = far ? '#472f38' : '#8d5739'; c.lineWidth = 6.4;
    c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke();
    c.lineWidth = 3.4; c.beginPath(); c.moveTo(kx, ky); c.lineTo(hx, hy); c.stroke();
    c.strokeStyle = '#2b1a22'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.sin(b + 0.6) * 2.6, hy + Math.cos(b + 0.6) * 2.6); c.stroke();
  };
  c.lineCap = 'round';
  if (far) { leg(20, 0, 0.58, false); leg(-22, 0, 0.08, true); } else { leg(22, -1, 0.5, false); leg(-20, 0, 0, true); }
}

// ---- the sleigh and Santa (facing right, about 120 long; 0,0 is the middle of its floor) -------

const BODY = new Path2D('M-56-43C-42-39-37-25-24-22C-6-19 11-21 25-27C35-32 45-35 52-30C58-25 52-17 46.500-21C46-11 37 1 22 3L-31 3C-47 3-55-18-56-43Z');
const RAIL = new Path2D('M-56-43C-42-39-37-25-24-22C-6-19 11-21 25-27C35-32 45-35 52-30C58-25 52-17 46.500-21');
const RUNNER = new Path2D('M-54 15C-38 19 22 19 42 15C59 11 66-3 57-8C51-11 47-4 52-2');
const SCROLL = new Path2D('M-38-7C-32-19-18-16-18-8C-18-2-27-2-26-8M-18-8C-12-18 4-17 4-8C4-2-5-2-4-8M4-8C10-18 27-19 30-11C31-5 23-4 23-9');
const COAT = new Path2D('M-14-16C-18-32-14-47-3-49C10-50 17-40 18-27C18-22 17-18 15-16Z');
const HAT = new Path2D('M-9-63C-9-75 0-81 7-77C-3-83-16-84-23-74C-25-71-26-69-26-66C-21-70-15-69-9-61Z');

export function sleighSprite(R) {
  const [cv, c] = sheet(150, 130, R);
  c.translate(74, 102);
  c.lineCap = c.lineJoin = 'round';
  // struts and runner
  c.strokeStyle = '#a8752f'; c.lineWidth = 2.6;
  c.beginPath(); for (const x of [-32, -4, 22]) { c.moveTo(x, 2); c.lineTo(x - 3, 17); } c.stroke();
  c.strokeStyle = '#8d5c22'; c.lineWidth = 4.6; c.stroke(RUNNER);
  c.strokeStyle = '#ffd98a'; c.lineWidth = 2.2; c.save(); c.translate(-0.2, -0.8); c.stroke(RUNNER); c.restore();
  // the sack, with presents looking out
  const box = (x, y, w, h, a, col, rib) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = col; c.fillRect(-w / 2, -h, w, h);
    c.fillStyle = 'rgba(20,16,50,.22)'; c.fillRect(w * 0.18, -h, w * 0.32, h);
    c.fillStyle = rib; c.fillRect(-w * 0.09, -h, w * 0.18, h); c.fillRect(-w / 2, -h * 0.62, w, h * 0.16);
    c.beginPath(); c.ellipse(-w * 0.16, -h - 2, 3.6, 2.2, 0.5, 0, TAU); c.ellipse(w * 0.16, -h - 2, 3.6, 2.2, -0.5, 0, TAU); c.fill();
    c.restore();
  };
  box(-43, -54, 13, 13, -0.3, '#f6ead2', '#c3303a');
  box(-20, -56, 12, 14, 0.24, '#3f7d5b', '#ffe1a0');
  box(-32, -58, 14, 13, -0.04, '#d8a03c', '#fff4dc');
  c.beginPath();
  c.moveTo(-52, -26); c.bezierCurveTo(-56, -44, -50, -56, -45, -61); c.quadraticCurveTo(-32, -56, -18, -61); c.bezierCurveTo(-10, -50, -10, -34, -14, -20); c.closePath();
  c.fillStyle = ramp(c.createRadialGradient(-38, -46, 2, -32, -38, 28), [[0, '#a9764c'], [0.6, '#7b4b35'], [1, '#432a33']]); c.fill();
  c.strokeStyle = 'rgba(50,24,30,.5)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-40, -57); c.quadraticCurveTo(-41, -46, -45, -38); c.moveTo(-31, -57); c.quadraticCurveTo(-30, -46, -32, -38); c.moveTo(-23, -58); c.quadraticCurveTo(-19, -46, -21, -36); c.stroke();
  c.strokeStyle = '#ffd98a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-46, -58.500); c.quadraticCurveTo(-32, -53, -17, -58.500); c.stroke();
  // Santa: coat, belt, beard, face, hat
  c.fillStyle = ramp(c.createLinearGradient(-14, -40, 18, -30), [[0, '#8f1a26'], [0.55, '#cf2f3a'], [1, '#e9565a']]); c.fill(COAT);
  c.fillStyle = '#2a1a22'; c.fillRect(-15.500, -27, 33, 4.600);
  c.fillStyle = '#ffd675'; c.fillRect(6, -28, 6.600, 6.600); c.fillStyle = '#2a1a22'; c.fillRect(7.800, -26.200, 3, 3);
  c.fillStyle = '#fffaf0';
  c.beginPath(); c.ellipse(6, -37, 2.600, 9, -0.08, 0, TAU); c.fill();
  c.fillStyle = '#f3bd9b'; c.beginPath(); c.ellipse(3, -58, 8.400, 8.600, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(11.600, -57, 2.900, 2.500, 0, 0, TAU); c.fillStyle = '#ee9c86'; c.fill();
  c.fillStyle = 'rgba(226,96,84,.45)'; c.beginPath(); c.ellipse(6.400, -54.600, 3, 2.200, 0, 0, TAU); c.fill();
  c.strokeStyle = '#35202a'; c.lineWidth = 1.2; c.beginPath(); c.arc(7.200, -58.400, 1.700, Math.PI * 1.1, Math.PI * 1.95); c.stroke();
  c.fillStyle = ramp(c.createLinearGradient(0, -56, 0, -34), [[0, '#ffffff'], [1, '#cfdaf0']]);
  c.beginPath();
  c.moveTo(-5.600, -61); c.bezierCurveTo(-9, -52, -7, -41, 1, -37); c.bezierCurveTo(5, -34, 9, -35, 10, -38); c.bezierCurveTo(15, -42, 15, -49, 12.500, -53.500);
  c.bezierCurveTo(9, -51.500, 4, -52, 1.500, -55); c.bezierCurveTo(-1, -57, -3, -59, -5.600, -61); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(9.200, -52.800, 5.200, 2.200, 0.16, 0, TAU); c.fill();
  c.fillStyle = ramp(c.createLinearGradient(-20, -80, 8, -64), [[0, '#9c1d29'], [1, '#df4048']]); c.fill(HAT);
  c.fillStyle = '#c92c38'; c.beginPath(); c.moveTo(-7, -63); c.bezierCurveTo(-7, -76, 7, -80, 11, -65); c.closePath(); c.fill();
  c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.beginPath(); c.moveTo(-6.500, -63.500); c.quadraticCurveTo(3, -67.500, 11, -64); c.stroke();
  c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(-26, -64, 4, 0, TAU); c.fill();
  // the sleigh
  c.fillStyle = ramp(c.createLinearGradient(0, -40, 0, 4), [[0, '#e24a50'], [0.45, '#b82833'], [1, '#66111f']]); c.fill(BODY);
  c.save(); c.clip(BODY);
  c.fillStyle = ramp(c.createLinearGradient(-50, 0, 54, 0), [[0, 'rgba(24,14,50,.42)'], [0.4, 'rgba(24,14,50,0)'], [0.85, 'rgba(255,190,150,.24)'], [1, 'rgba(255,220,180,.1)']]); c.fillRect(-60, -46, 120, 52);
  c.restore();
  c.strokeStyle = '#ffd98a'; c.lineWidth = 1.5; c.globalAlpha = 0.9; c.stroke(SCROLL); c.globalAlpha = 1;
  c.strokeStyle = '#8d5c22'; c.lineWidth = 4.600; c.stroke(RAIL);
  c.strokeStyle = '#ffe3a0'; c.lineWidth = 2.300; c.save(); c.translate(0, -0.7); c.stroke(RAIL); c.restore();
  return { cv, w: 150, h: 130, ox: 74, oy: 102 };
}

/** One of Santa's arms from the shoulder (sx, sy) to the hand. */
export function arm(c, sx, sy, hx, hy, front = true) {
  const mx = (sx + hx) / 2 + (hy - sy) * 0.12, my = (sy + hy) / 2 + 4;
  c.lineCap = 'round';
  c.strokeStyle = front ? '#c92c38' : '#8f1a26'; c.lineWidth = 8.500;
  c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, hx, hy); c.stroke();
  const a = Math.atan2(hy - my, hx - mx);
  c.save(); c.translate(hx, hy); c.rotate(a);
  c.fillStyle = '#2f5d48'; c.beginPath(); c.ellipse(4.500, 0, 4.800, 4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(2.500, -3.500, 1.700, 2.800, 0.5, 0, TAU); c.fill();
  c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(-0.500, 0, 2.700, 5.200, 0, 0, TAU); c.fill();
  c.restore();
}

// ---- weather and light -------------------------------------------------------------------------

/** A bank of cloud at night: layered noise for its billows, lit by the moon from above. */
export function cloud(seed, w = 360, h = 180) {
  const r = seeded(seed * 101 + 3), N = 64, grid = Float32Array.from({ length: N * N }, () => r());
  const ease = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi), a = (yi & 63) * N, b = ((yi + 1) & 63) * N, p = xi & 63, q = (xi + 1) & 63;
    return (grid[a + p] * (1 - u) + grid[a + q] * u) * (1 - v) + (grid[b + p] * (1 - u) + grid[b + q] * u) * v;
  };
  const thick = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w * 2 - 1, v = y / h, nx = x / 44 + seed * 9, ny = y / 34;
    let n = 0, amp = 0.5, f = 1;
    for (let o = 0; o < 5; o++) { const k = noise(nx * f, ny * f + o * 7); n += amp * (o < 3 ? 1 - Math.abs(k * 2 - 1) : k); amp *= 0.5; f *= 2.1; } // (folded over: that's what makes it billow)
    const body = (1 - u * u) * Math.min(1, v * 2.1) * Math.min(1, (1 - v) * 3.4);
    thick[y * w + x] = Math.max(0, n * 1.25 + body * 1.15 - 1.12);
  }
  const [cv, c] = sheet(w, h, 1), img = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = thick[y * w + x];
    if (!d) continue;
    let over = 0; // how much cloud lies between here and the moon
    for (let k = 1; k <= 5; k++) { const yy = y - k * 5, xx = Math.min(w - 1, x + k * 2); if (yy >= 0) over += thick[yy * w + xx]; }
    const lit = Math.exp(-over * 1.15), i = (y * w + x) * 4;
    img.data[i] = 50 + 178 * lit; img.data[i + 1] = 58 + 166 * lit; img.data[i + 2] = 112 + 134 * lit; img.data[i + 3] = 255 * ease(Math.min(1, d * 2.6)) * 0.97;
  }
  c.putImageData(img, 0, 0);
  return cv;
}

/** The colours of one ray of northern light, top to bottom, soft at its sides. */
export function auroraRay(low, high) {
  const [cv, c] = sheet(32, 128, 1);
  c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, 128), [[0, `rgba(${high},0)`], [0.35, `rgba(${high},.3)`], [0.72, `rgba(${low},.75)`], [0.88, `rgba(${low},1)`], [1, `rgba(${low},0)`]]);
  c.fillRect(0, 0, 32, 128);
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = ramp(c.createLinearGradient(0, 0, 32, 0), [[0, 'rgba(0,0,0,0)'], [0.5, '#000'], [1, 'rgba(0,0,0,0)']]);
  c.fillRect(0, 0, 32, 128);
  return cv;
}

/** Beams of light fanning out from one point. */
export function beams(rgb, seed = 3) {
  const [cv, c] = sheet(512, 512, 1), r = seeded(seed * 53 + 1); r();
  c.translate(256, 256);
  c.fillStyle = ramp(c.createRadialGradient(0, 0, 0, 0, 0, 256), [[0, `rgba(${rgb},.5)`], [0.35, `rgba(${rgb},.24)`], [1, `rgba(${rgb},0)`]]);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + r(-0.12, 0.12), w = r(0.05, 0.15);
    for (const k of [1, 0.7, 0.4]) { c.globalAlpha = 0.4; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 256, a - w * k, a + w * k); c.fill(); }
  }
  return cv;
}

/** An out-of-focus light: a flat disc, a little brighter at its rim. */
export function bokeh(rgb) {
  const [cv, c] = sheet(96, 96, 1);
  c.fillStyle = ramp(c.createRadialGradient(48, 48, 0, 48, 48, 47), [[0, `rgba(${rgb},.42)`], [0.78, `rgba(${rgb},.5)`], [0.9, `rgba(${rgb},.72)`], [1, `rgba(${rgb},0)`]]);
  c.fillRect(0, 0, 96, 96);
  return cv;
}

/** The same shapes, out of focus and in one colour: what stands too near the camera. (No ctx.filter: Safari lacks it.) */
export function defocus(src, w, h, blur, col) {
  const [cv, c] = sheet(w, h, 0.35), n = 28;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 1 / n;
  for (let i = 0; i < n; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / n) * blur; c.drawImage(src, Math.cos(a) * d, Math.sin(a) * d, w, h); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, w, h);
  return cv;
}
