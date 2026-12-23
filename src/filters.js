// Christmas face filters, drawn onto the stage (so they're in photos and videos too): a santa hat, the full
// santa (hat and beard), a reindeer, an elf. They follow the face; a nod swaps to the next one.
// Measurements are in face widths, from the landmark each piece hangs on.

export const FILTERS = [
  { id: 'santa', name: 'santa hat' },
  { id: 'beard', name: 'full santa' },
  { id: 'reindeer', name: 'reindeer' },
  { id: 'elf', name: 'elf' },
];

const U = 300, TAU = Math.PI * 2; // the pieces are painted once, U pixels per face width
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// a piece: its picture, and where its anchor is on it
function piece(w, h, ax, ay, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * U);
  canvas.height = Math.ceil(h * U);
  const c = canvas.getContext('2d');
  c.scale(U, U);
  c.translate(ax, ay);
  c.lineCap = c.lineJoin = 'round';
  let seed = 7;
  paint(c, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  return { canvas, ax, ay, w, h };
}
// fluffy white fur over some points
function fur(c, rnd, pts, r, jitter = 0.03) {
  const all = pts.map((p) => ({ x: p.x + (rnd() - 0.5) * jitter * 2, y: p.y + (rnd() - 0.5) * jitter * 2, r: r * (0.75 + rnd() * 0.5) }));
  // a soft shaded base, then tufts of short curved hairs, darker below and brighter on top
  const puff = (p, k, color) => { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * k); g.addColorStop(0, color); g.addColorStop(0.65, color); g.addColorStop(1, `${color}00`); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r * k, 0, TAU); c.fill(); };
  for (const p of all) puff({ ...p, y: p.y + 0.02 }, 1.12, '#cbbfb2');
  for (const p of all) puff(p, 1, '#f3eee7');
  c.lineWidth = 0.009;
  for (const [n, colors] of [[7, ['#d9cfc4', '#e9e2d9']], [11, ['#ffffff', '#fbf8f4']]]) for (const p of all) for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * p.r * 0.8, l = p.r * (0.5 + rnd() * 0.5), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, b = a + (rnd() - 0.5) * 1.2;
    c.strokeStyle = colors[i % 2]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(b) * l * 0.6, y + Math.sin(b) * l * 0.6, x + Math.cos(b + 0.7) * l, y + Math.sin(b + 0.7) * l); c.stroke();
  }
}
const along = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : 0));

function santaHat() {
  return piece(2.3, 1.55, 1.05, 1.3, (c, rnd) => {
    const body = () => { c.beginPath(); c.moveTo(-0.57, -0.1); c.bezierCurveTo(-0.54, -0.75, -0.22, -1.14, 0.2, -1.14); c.bezierCurveTo(0.66, -1.14, 0.86, -0.82, 0.93, -0.46); c.bezierCurveTo(0.8, -0.66, 0.66, -0.72, 0.56, -0.62); c.bezierCurveTo(0.6, -0.42, 0.59, -0.25, 0.57, -0.1); c.closePath(); };
    const g = c.createLinearGradient(-0.6, -0.6, 0.7, -0.2);
    g.addColorStop(0, '#8f141d'); g.addColorStop(0.35, '#d2323c'); g.addColorStop(0.65, '#bd222d'); g.addColorStop(1, '#7d0f18');
    body(); c.fillStyle = g; c.fill();
    c.save(); body(); c.clip();
    c.strokeStyle = 'rgba(80, 5, 12, .28)'; c.lineWidth = 0.05; c.filter = 'blur(5px)';
    for (const [x, y, u, v, m, n] of [[-0.2, -0.2, -0.1, -0.7, 0.24, -1.0], [0.18, -0.2, 0.22, -0.6, 0.5, -0.92], [0.5, -0.64, 0.6, -0.82, 0.78, -0.76]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(u, v, m, n); c.stroke(); }
    c.strokeStyle = 'rgba(255, 170, 165, .35)'; c.lineWidth = 0.06;
    c.beginPath(); c.moveTo(-0.36, -0.3); c.quadraticCurveTo(-0.32, -0.8, 0.12, -1.04); c.stroke();
    c.restore();
    fur(c, rnd, along(26, () => { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.09; return { x: 0.94 + Math.cos(a) * d, y: -0.4 + Math.sin(a) * d }; }), 0.062, 0.01);
    fur(c, rnd, along(110, (t) => ({ x: -0.62 + t * 1.24, y: -0.04 - 0.14 * Math.sin(t * Math.PI) + (rnd() - 0.5) * 0.12 })), 0.068, 0.02);
  });
}

function santaBeard() {
  return piece(1.5, 1.75, 0.75, 0.65, (c, rnd) => {
    const outer = (y) => (y < -0.1 ? 0.54 : 0.54 * Math.sqrt(Math.max(0, 1 - ((y + 0.1) / 1.0) ** 2))); // how wide the beard is, going down
    const pts = [];
    for (let y = -0.46; y < 0.86; y += 0.045) for (let x = -0.54; x <= 0.54; x += 0.045) {
      const ax = Math.abs(x), top = ax > 0.42 ? -0.5 : ax > 0.27 ? -0.5 + ((0.42 - ax) / 0.15) * 0.46 : 0.03;
      if (ax < outer(y) && y > top && (x / 0.24) ** 2 + ((y - 0.01) / 0.125) ** 2 > 1) pts.push({ x, y });
    }
    fur(c, rnd, pts, 0.052, 0.018);
    // long soft waves, following the beard down
    c.lineWidth = 0.011;
    for (let i = 0; i < 260; i++) {
      const x = (rnd() - 0.5) * 0.9, y = 0.14 + rnd() * 0.5, e = y + 0.16;
      if (Math.abs(x) > outer(e) - 0.03) continue;
      c.strokeStyle = i % 3 ? 'rgba(255, 255, 255, .8)' : 'rgba(186, 174, 162, .38)';
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 0.03, y + 0.05, x * 0.9 - 0.03, y + 0.1, x * 0.88, e); c.stroke();
    }
    // the moustache, over the top lip
    const lip = [];
    for (const d of [-1, 1]) for (let i = 0; i < 26; i++) { const t = i / 25, fat = Math.sin((0.25 + t * 0.7) * Math.PI) * 0.04; lip.push({ x: d * (0.03 + t * 0.35), y: -0.12 - Math.sin(t * Math.PI) * 0.035 + (rnd() - 0.5) * fat * 1.6 + (t > 0.85 ? -0.02 : 0) }); }
    fur(c, rnd, lip, 0.05, 0.004);
  });
}

function antlers() {
  return piece(1.9, 1.35, 0.95, 1.2, (c, rnd) => {
    const branch = (w, color, dx = 0) => {
      c.strokeStyle = color;
      for (const d of [-1, 1]) {
        const l = (k, ...p) => { c.lineWidth = w * k; c.beginPath(); c.moveTo(d * p[0] + dx, p[1]); c.quadraticCurveTo(d * p[2] + dx, p[3], d * p[4] + dx, p[5]); c.stroke(); };
        l(1, 0.26, -0.14, 0.24, -0.5, 0.5, -0.7); l(0.8, 0.49, -0.69, 0.64, -0.82, 0.66, -1.02);
        l(0.72, 0.28, -0.42, 0.44, -0.4, 0.56, -0.5); l(0.72, 0.38, -0.62, 0.32, -0.8, 0.36, -0.96); l(0.62, 0.56, -0.76, 0.74, -0.74, 0.82, -0.84);
      }
    };
    // ears, behind the band
    for (const d of [-1, 1]) for (const [k, col] of [[1, '#6d4426'], [0.9, '#9a6a42'], [0.55, '#e6b9a0']]) { c.save(); c.translate(d * 0.62, -0.12); c.rotate(d * 1.15); c.beginPath(); c.ellipse(0, -0.04, 0.095 * k, 0.21 * k, 0, 0, TAU); c.fillStyle = col; c.fill(); c.restore(); }
    branch(0.105, '#4e2f19'); branch(0.082, '#8a5a34'); branch(0.026, 'rgba(226, 178, 130, .75)', -0.014);
    // the band, with holly in the middle
    for (const [w, col] of [[0.1, '#5e0d14'], [0.078, '#b8222d'], [0.018, 'rgba(255, 190, 185, .5)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-0.57, 0.02); c.quadraticCurveTo(0, -0.3, 0.57, 0.02); c.stroke(); }
    holly(c, 0, -0.15, 0.17);
  });
}
// two leaves and three berries (also on the card frames)
export function holly(c, x, y, r, turn = 0) {
  c.save();
  c.translate(x, y); c.rotate(turn); c.scale(r, r);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1); c.rotate(-0.25);
    const g = c.createLinearGradient(0, -0.4, 1, 0.4); g.addColorStop(0, '#4f9a5b'); g.addColorStop(1, '#1f5a34');
    c.beginPath(); c.moveTo(0.05, 0);
    c.quadraticCurveTo(0.22, -0.16, 0.3, -0.42); c.quadraticCurveTo(0.48, -0.24, 0.68, -0.4); c.quadraticCurveTo(0.8, -0.18, 1.25, 0);
    c.quadraticCurveTo(0.8, 0.18, 0.68, 0.4); c.quadraticCurveTo(0.48, 0.24, 0.3, 0.42); c.quadraticCurveTo(0.22, 0.16, 0.05, 0);
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(210, 240, 205, .55)'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(0.12, 0); c.lineTo(1.05, 0); c.stroke();
    c.restore();
  }
  for (const [u, v] of [[-0.17, 0.06], [0.17, 0.06], [0, -0.2]]) {
    const g = c.createRadialGradient(u - 0.07, v - 0.08, 0, u, v, 0.2); g.addColorStop(0, '#ff8f8a'); g.addColorStop(0.4, '#cf2733'); g.addColorStop(1, '#84101a');
    c.beginPath(); c.arc(u, v, 0.19, 0, TAU); c.fillStyle = g; c.fill();
  }
  c.restore();
}

function elfHat() {
  return piece(1.8, 1.75, 0.8, 1.55, (c) => {
    const body = () => { c.beginPath(); c.moveTo(-0.56, -0.06); c.bezierCurveTo(-0.42, -0.6, -0.2, -1.1, 0.14, -1.28); c.bezierCurveTo(0.44, -1.42, 0.7, -1.3, 0.8, -1.08); c.bezierCurveTo(0.62, -1.16, 0.46, -1.1, 0.4, -0.94); c.bezierCurveTo(0.46, -0.6, 0.54, -0.3, 0.56, -0.06); c.quadraticCurveTo(0, -0.34, -0.56, -0.06); };
    const g = c.createLinearGradient(-0.6, 0, 0.6, 0); g.addColorStop(0, '#174f2c'); g.addColorStop(0.4, '#3a8f50'); g.addColorStop(1, '#154a29');
    body(); c.fillStyle = g; c.fill();
    c.save(); body(); c.clip();
    c.strokeStyle = 'rgba(195, 48, 58, .85)'; c.lineWidth = 0.075;
    for (const y of [-0.42, -0.7, -0.98]) { c.beginPath(); c.moveTo(-0.7, y + 0.1); c.quadraticCurveTo(0, y - 0.2, 0.8, y + 0.1); c.stroke(); }
    c.restore();
    // a red zigzag collar
    c.beginPath(); c.moveTo(-0.62, -0.13);
    c.quadraticCurveTo(0, -0.43, 0.62, -0.13);
    for (let i = 0; i <= 12; i++) { const t = 1 - i / 12, x = -0.62 + 1.24 * t, y = 0.01 - 0.3 * 2 * t * (1 - t) + (i % 2 ? 0.1 : -0.03); c.lineTo(x, y); }
    c.closePath();
    const r = c.createLinearGradient(-0.6, 0, 0.6, 0); r.addColorStop(0, '#8f141d'); r.addColorStop(0.45, '#d8404a'); r.addColorStop(1, '#8f141d');
    c.fillStyle = r; c.fill(); c.strokeStyle = 'rgba(80, 5, 12, .4)'; c.lineWidth = 0.012; c.stroke();
    // the bell
    const b = c.createRadialGradient(0.78, -1.02, 0, 0.82, -0.98, 0.11); b.addColorStop(0, '#fff3c0'); b.addColorStop(0.5, '#e4b23e'); b.addColorStop(1, '#94661a');
    c.beginPath(); c.arc(0.82, -0.98, 0.1, 0, TAU); c.fillStyle = b; c.fill();
    c.strokeStyle = '#6d4a12'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(0.82, -0.97); c.lineTo(0.82, -0.9); c.stroke();
  });
}

const PAINT = { santa: [santaHat], beard: [santaHat, santaBeard], reindeer: [antlers], elf: [elfHat] };
const made = new Map();
const get = (f) => { if (!made.has(f)) made.set(f, f()); return made.get(f); };

/** How far through a nod: looking down brings the nose towards the chin (more than talking ever does). */
export class NodWatcher {
  constructor() { this.reset(); }
  reset() { this.at = 0; this.level = this.base = null; this.downAt = 0; this.last = 0; }
  /** call with each new face; true at the end of a nod */
  read(f) {
    if (!f?.nose || f.at === this.at) return false;
    const dt = Math.min(0.2, (f.at - this.at) / 1000);
    this.at = f.at;
    const ex = (f.eyeA.x + f.eyeB.x) / 2, ey = (f.eyeA.y + f.eyeB.y) / 2, dx = -Math.sin(f.roll), dy = Math.cos(f.roll);
    const down = (p) => (p.x - ex) * dx + (p.y - ey) * dy;
    const v = down(f.nose) / Math.max(1, down(f.spots.chin));
    if (this.level == null) { this.level = this.base = v; return false; }
    this.level += (v - this.level) * Math.min(1, dt * 14);
    const d = this.level - this.base;
    if (this.downAt) {
      if (f.at - this.downAt > 1000) { this.downAt = 0; this.base = this.level; return false; } // just looking down
      if (d < 0.03) { const ok = f.at - this.downAt > 90 && f.at - this.last > 1200; this.downAt = 0; if (ok) this.last = f.at; return ok; }
    } else if (d > 0.07) this.downAt = f.at;
    else this.base += (this.level - this.base) * Math.min(1, dt * 1.2);
    return false;
  }
}

export class Filters {
  constructor() { this.id = ''; this.at = -1e9; this.f = null; this.nod = new NodWatcher(); this.skin = null; this.px = null; this.skinAt = 0; }
  pick(id, now) { this.id = FILTERS.some((f) => f.id === id) ? id : ''; this.at = now; this.nod.reset(); }
  next(now) { const last = this.nod.last; this.pick(FILTERS[(FILTERS.findIndex((f) => f.id === this.id) + 1) % FILTERS.length].id, now); this.nod.last = last; }
  /** true if they just nodded (only while wearing one) */
  nodded(face) { return !!this.id && this.nod.read(face); }

  // the elf's ears take the colour of your own cheek
  sample(source, p, now) {
    if (this.skin && now - this.skinAt < 700) return;
    this.skinAt = now;
    this.px ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    try {
      this.px.drawImage(source, clamp(p.x - 5, 0, source.width - 10), clamp(p.y - 5, 0, source.height - 10), 10, 10, 0, 0, 1, 1);
      const [r, g, b] = this.px.getImageData(0, 0, 1, 1).data;
      const s = this.skin ||= [r, g, b];
      [r, g, b].forEach((v, i) => { s[i] += (v - s[i]) * 0.4; });
    } catch { this.skin ||= [226, 178, 148]; }
  }

  /** draws it on the face; false when there's none to draw. source: the picture under it (for the ears' colour) */
  draw(c, face, now, source) {
    if (!this.id) return false;
    if (!face?.nose || now - face.at > 700) { this.f = null; return true; }
    const flat = (p) => ({ x: p.x, y: p.y });
    const to = { top: flat(face.top), nose: flat(face.nose), mouth: flat(face.mouth), earA: flat(face.earA), earB: flat(face.earB) };
    if (!this.f) this.f = { ...to, w: face.w, roll: face.roll };
    else {
      for (const k of Object.keys(to)) { this.f[k].x += (to[k].x - this.f[k].x) * 0.5; this.f[k].y += (to[k].y - this.f[k].y) * 0.5; }
      this.f.w += (face.w - this.f.w) * 0.3;
      this.f.roll += (face.roll - this.f.roll) * 0.4;
    }
    const f = this.f, t = clamp((now - this.at) / 380);
    const pop = t >= 1 ? 1 : 1 - (1 - t) ** 3 + Math.sin(t * Math.PI) * 0.14; // it pops on
    if (pop <= 0.02) return true;
    const put = (p, at, lift = 0) => {
      c.save(); c.translate(at.x, at.y); c.rotate(f.roll); c.scale(f.w * pop, f.w * pop); c.translate(0, lift);
      c.drawImage(p.canvas, -p.ax, -p.ay, p.canvas.width / U, p.canvas.height / U); c.restore();
    };
    const [hat, more] = PAINT[this.id];
    if (this.id === 'elf') { this.sample(source, face.spots.cheekA, now); this.ears(c, f, pop); }
    if (more) put(get(more), f.mouth);
    put(get(hat), f.top, this.id === 'reindeer' ? -0.02 : -0.04);
    if (this.id === 'reindeer') this.redNose(c, f, pop, now);
    return true;
  }
  ears(c, f, pop) {
    const [r, g, b] = this.skin, tone = (k) => `rgb(${[r, g, b].map((v) => Math.round(clamp(v * k, 0, 255))).join(',')})`;
    for (const p of [f.earA, f.earB]) {
      const side = (p.x - f.nose.x) * Math.cos(f.roll) + (p.y - f.nose.y) * Math.sin(f.roll) < 0 ? -1 : 1;
      c.save(); c.translate(p.x, p.y); c.rotate(f.roll); c.scale(f.w * pop * side, f.w * pop);
      const ear = (k) => { c.beginPath(); c.moveTo(-0.03, 0.17 * k); c.bezierCurveTo(0.12 * k, 0.2 * k, 0.2 * k, 0.02, 0.4 * k, -0.34 * k); c.bezierCurveTo(0.2 * k, -0.26 * k, 0.04, -0.22 * k, -0.03, -0.13 * k); c.closePath(); };
      ear(1); c.fillStyle = tone(0.96); c.fill(); c.strokeStyle = tone(0.68); c.lineWidth = 0.013; c.lineJoin = 'round'; c.stroke();
      c.translate(0.035, 0); ear(0.6); c.fillStyle = tone(0.8); c.fill();
      c.restore();
    }
  }
  redNose(c, f, pop, now) {
    const r = f.w * 0.115 * pop, { x, y } = f.nose, glow = 0.55 + Math.sin(now / 420) * 0.2;
    let g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.7); g.addColorStop(0, `rgba(255, 70, 60, ${0.5 * glow})`); g.addColorStop(1, 'rgba(255, 70, 60, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.7, 0, TAU); c.fill();
    g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); g.addColorStop(0, '#ff9c92'); g.addColorStop(0.35, '#e2303a'); g.addColorStop(1, '#8e0f1a');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255, 255, 255, .85)'; c.beginPath(); c.ellipse(x - r * 0.34, y - r * 0.42, r * 0.22, r * 0.14, -0.6, 0, TAU); c.fill();
  }

  /** a small picture of one, for its button */
  static thumb(id, size = 60) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
    const c = cv.getContext('2d'), s = size * (id === 'beard' ? 0.72 : 0.82), x = size, y = size * (id === 'beard' ? 1.0 : 1.32);
    const f = { top: { x, y: y - s * 0.42 }, nose: { x, y: y + s * 0.12 }, mouth: { x, y: y + s * 0.36 }, earA: { x: x - s * 0.5, y: y + s * 0.05 }, earB: { x: x + s * 0.5, y: y + s * 0.05 }, eyeA: { x: x - s * 0.2, y }, eyeB: { x: x + s * 0.2, y }, w: s, roll: 0, at: 1000, spots: { cheekA: { x: x - s * 0.24, y: y + s * 0.2 } } };
    c.fillStyle = '#f3c9a2'; c.beginPath(); c.ellipse(x, y + s * 0.08, s * 0.5, s * 0.6, 0, 0, TAU); c.fill();
    c.fillStyle = '#3a2620'; for (const e of [f.eyeA, f.eyeB]) { c.beginPath(); c.arc(e.x, e.y, s * 0.05, 0, TAU); c.fill(); }
    c.strokeStyle = '#a0524a'; c.lineWidth = s * 0.03; c.lineCap = 'round'; c.beginPath(); c.arc(x, f.mouth.y - s * 0.06, s * 0.1, 0.3, Math.PI - 0.3); c.stroke();
    const one = new Filters(); one.pick(id, 0); one.skin = [243, 201, 162]; one.skinAt = 1000; one.draw(c, f, 1000, cv);
    return cv;
  }
}
