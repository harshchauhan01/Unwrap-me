// The opening film, before the start page. Down through the clouds, under northern lights, to a village in the snow; a
// falling star writes "Merry Christmas"; Santa crosses the moon, comes past and lets a present go (in slow motion);
// where it lands the wood lights up; and the camera pushes in until its wrapping paper IS the start page (the front of
// the box is the real stage canvas, so there's no cut to see).
//
// Every frame is worked out from the time alone, so it can be stopped anywhere: window.__film.seek(7.2) (dev).
// ?nofilm skips it. Loaded on its own in index.html, before app.js, so it starts while the rest still downloads.
import { me } from './session.js';
import { F } from './fonts.js';
import { NIGHT, seeded, sheet, glow, drawSky, ridge, hill, spruce, house, church, deerSprite, deerLegs, sleighSprite, arm, cloud, auroraRay, beams, bokeh, defocus } from './film-art.js';

export const FILM = {
  title: ['Merry', 'Christmas'],
  begin: 'tap to begin',
  skip: 'skip',
  soundOn: 'sound on',
  soundOff: 'sound off',
};
// the story, in seconds
const T = { crane: 2.9, star: 2.15, lights: 2.6, title: 2.95, titleEnd: 4.9, moon: 4.8, moonEnd: 6.7, santa: 6.3, santaEnd: 11.5, drop: 8.75, land: 10.9, push: 12.5, end: 15.1 };
// how fast time runs: slowly while the present leaves his hand
const pace = (t) => 1 - 0.62 * smooth(part(t, T.drop - 0.3, T.drop)) * (1 - smooth(part(t, T.drop + 0.35, T.drop + 0.8)));
const BULBS = ['255,214,140', '255,92,84', '120,214,150', '255,176,80', '255,238,206'];

const TAU = Math.PI * 2, root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const part = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const outBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const film = {
  on: root.classList.contains('film'), // (set in index.html, so nothing else flashes up first)
  holding: false, // the stage behind it is drawn: no need to draw it again until the film's done
  stage: null, view: null, sound: null,
  /** app.js: the start page is drawn. view() → where the stage sits in the window; sound() → the app's Sound. */
  ready(o) { Object.assign(film, o); film.holding = film.on; },
  onEnd: null,
};

let el, cv, ctx, W = 0, H = 0, R = 1, tall = false, set = null, gift = null;
let t = 0, amb = 0, last = 0, raf = 0, over = false, frozen = false, slow = 0;

// ---- the set -------------------------------------------------------------------------------

function build() {
  W = innerWidth; H = innerHeight; tall = H > W * 1.05;
  R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (W * H)));
  cv.width = Math.round(W * R); cv.height = Math.round(H * R);
  const u = Math.min(W, H * 0.62), s = {};
  s.u = u;
  s.tilt = H * 0.56; // how far the camera tilts down after the present
  s.moon = tall ? { x: W * 0.69, y: H * 0.535, r: u * 0.155 } : { x: W * 0.875, y: H * 0.29, r: H * 0.11 };
  s.lamp = glow('255,190,96'); s.warm = glow('255,206,130', 256, 0.05); s.spark = glow('255,226,160', 64); s.white = glow('255,250,240', 64, 0.2); s.nose = glow('255,70,60', 64, 0.2);
  s.bulbs = BULBS.map((b) => glow(b, 96, 0.1));
  s.flake = glow('246,250,255', 48, 0.34); s.smoke = glow('196,186,220', 64, 0.3);
  s.gold = glow('255,184,72', 64, 0.3); s.beams = beams('255,214,140'); s.discs = BULBS.map(bokeh);
  s.clouds = [1, 2, 3].map((i) => cloud(i));
  s.rays = [auroraRay('96,240,184', '120,110,240'), auroraRay('90,214,226', '196,110,226')];
  s.aurora = sheet(W, H * 0.62, 0.22); // (drawn small: it's all soft anyway)
  s.bar = Math.round(H * (tall ? 0.05 : 0.075)); // the black bars of a film
  s.bloom = sheet(W, H, 1 / 7);
  s.up = H * 0.11; // the sky goes on above the window: the film starts looking up

  // three depths behind, and the snow in front. p: how much each moves with the camera
  const layer = (p, h, draw) => { const [c, x] = sheet(W, h, R); draw(x, h); return { cv: c, p, h }; };
  const hy = H * 0.86;
  s.sky = layer(0.1, H * 1.1 + s.up, (c, h) => {
    c.fillStyle = NIGHT.ink; c.fillRect(0, 0, W, h);
    c.translate(0, s.up); drawSky(c, W, h - s.up, hy, s.moon);
    const r = seeded(71); for (let i = 0, n = W * s.up / 1500; i < n; i++) { c.fillStyle = `rgba(235,240,255,${r(0.3, 0.9).toFixed(2)})`; c.beginPath(); c.arc(r(0, W), -r(0, s.up), r(0.35, 1.2), 0, TAU); c.fill(); }
  });
  s.sky.y = -s.up;
  s.far = layer(0.32, H * 1.3, (c, h) => {
    const r = seeded(21), a = ridge(W, H * 0.775, H * 0.05, 3), b = ridge(W, H * 0.83, H * 0.03, 8);
    hill(c, W, h, a, [[0, '#8f82b8'], [0.3, '#7d78b2'], [1, '#6a74b0']], H * 0.72);
    for (let i = 0, n = W / 7; i < n; i++) { const x = r(0, W); spruce(c, x, a(x) + 3, r(10, 20) * (H / 850), { dark: '#4a4a7c', mid: '#5b598e', snow: 0.4, snowCol: '#a9a6d4', seed: i + 1 }); }
    hill(c, W, h, b, [[0, '#b9b6e0'], [0.25, '#8d9bd0'], [1, '#6d83bd']], H * 0.79);
  });
  s.near = layer(0.58, H * 1.5, (c, h) => {
    const r = seeded(tall ? 77 : 40), g = ridge(W, H * 0.905, H * 0.022, 12), k = H / 850 * (tall ? 1.02 : 1.5);
    const trees = [];
    for (let i = 0, n = W / 13; i < n; i++) { const x = r(-10, W + 10); trees.push([x, g(x) - r(0, 8) * k, r(24, 58) * k * (Math.abs(x / W - 0.45) > 0.3 ? 1.25 : 0.7)]); }
    trees.sort((p, q) => p[1] - q[1]).forEach(([x, y, th], i) => spruce(c, x, y + 4, th, { dark: '#1c2f52', mid: '#36527c', snow: 0.8, snowCol: '#c9d6f2', seed: i + 60 }));
    hill(c, W, h, g, [[0, '#dfe6fa'], [0.16, '#a9b9e4'], [1, '#7590cb']], H * 0.875);
    // the village, with its light on the snow
    const cx = W * (tall ? 0.36 : 0.4), wide = Math.min(W * 0.4, 300 * k);
    church(c, cx + 4 * k, g(cx) + 6 * k, 0.86 * k, s.lamp);
    const walls = ['#7b4a5b', '#8a5a4e', '#6a5480', '#96654e', '#6b4a63'];
    s.chimneys = [];
    for (const [i, v] of [-0.95, -0.55, 0.42, 0.78, 1.12].entries()) { const x = cx + v * wide * 0.62, sz = r(0.82, 1.08) * k, y = g(x) + (9 + (i % 2) * 7) * k; house(c, x, y, sz, walls[i], s.lamp, r); s.chimneys.push([x + 7.6 * sz, y - 33 * sz, sz]); }
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2;
    c.drawImage(s.warm, cx - wide * 1.1, H * 0.9 - 24 * k, wide * 2.2, 84 * k);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) { const x = (i < 5 ? r(-0.02, 0.1) : r(0.8, 1.02)) * W; spruce(c, x, g(x) + r(16, 40) * k, r(46, 84) * k, { seed: i + 200, dark: '#14294a', mid: '#2e4f72', snowCol: '#dbe6fb' }); }
  });
  // the clearing where the present lands
  s.ground = H * 1.3;
  s.front = layer(1, H * 1.66, (c, h) => {
    const g = ridge(W, H * 1.135, H * 0.02, 5), r = seeded(9), k = u / 390;
    const pines = tall ? [[-0.03, 1.2, 230], [0.15, 1.165, 150], [0.86, 1.175, 170], [1.04, 1.215, 250]] : [[0.0, 1.22, 300], [0.12, 1.175, 210], [0.215, 1.155, 140], [0.79, 1.155, 150], [0.88, 1.175, 220], [1.0, 1.225, 310]];
    s.tinsel = []; s.stars = [];
    pines.map((p, i) => [...p, i]).sort((a, b) => a[1] - b[1]).forEach(([x, y, th, i]) => {
      const hh = th * k * 0.92;
      spruce(c, x * W, y * H, hh, { seed: i + 31, dark: '#102743', mid: '#2c5570', snowCol: '#eaf2ff' });
      if (x > 0.05 && x < 0.95 && th > 145) s.stars.push([x * W, y * H - hh * 1.0, hh / 13]);
      for (let j = 0, n = Math.round(hh / 9); j < n; j++) { const v = r(0.3, 0.88), half = hh * 0.25 * (1 - v * 0.96); s.tinsel.push([x * W + r(-0.86, 0.86) * half, y * H - v * hh - hh * 0.03, Math.floor(r(0, BULBS.length)), r(0, TAU), hh / 34]); }
    });
    hill(c, W, h, g, [[0, '#dfe7fb'], [0.05, '#bccbf0'], [0.24, '#8ea5dc'], [0.6, '#5f78bb'], [1, '#43599d']], H * 1.115);
    // soft drifts, and glitter in the snow
    for (let i = 0; i < 26; i++) {
      const y = r(1.17, 1.62) * H, x = r(-0.1, 1.1) * W, w = r(0.2, 0.5) * Math.min(W, H), hh = r(6, 18) * k;
      c.save(); c.translate(x, y); c.scale(w / 2, hh);
      c.fillStyle = i % 2 ? 'rgba(225,234,255,.26)' : 'rgba(48,70,146,.2)';
      const f = c.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, c.fillStyle); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f;
      c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
    }
    for (let i = 0; i < 170; i++) { c.fillStyle = `rgba(255,255,255,${r(0.35, 1).toFixed(2)})`; c.beginPath(); c.arc(r(0, W), r(1.17, 1.6) * H, r(0.4, 1.15), 0, TAU); c.fill(); }
  });
  // two pines right in front of the camera, out of focus, with their lights
  {
    const h = H * 0.62, m = u * 0.3, [a, c] = sheet(W + m * 2, h, 0.5), th = tall ? H * 0.5 : H * 0.58, sides = tall ? [[-0.07, 1], [1.09, 0.92]] : [[0.015, 1], [0.99, 0.9]];
    c.translate(m, 0); // (a margin, so the blur doesn't thin out at the window's edge)
    for (const [i, [x, z]] of sides.entries()) spruce(c, x * W, h * 1.04, th * z, { seed: i + 90, snow: 0 });
    s.close = { cv: defocus(a, W + m * 2, h, u * 0.022, '#0b1838'), p: 1.7, h, m, y: H * 0.42 + 1.7 * s.tilt };
    const r = seeded(63); s.blobs = [];
    for (const [i, [x, z]] of sides.entries()) for (let j = 0; j < 11; j++) { const v = r(0.05, 0.86), half = th * z * 0.25 * (1 - v); s.blobs.push([x * W + (i ? -1 : 1) * r(tall ? 0.35 : -0.2, 1) * half, s.close.y + h * 1.04 - v * th * z, u * r(0.026, 0.05), [0, 1, 3, 4, 0, 2][Math.floor(r(0, 6))], r(0, TAU), i]); }
  }
  s.glints = Array.from({ length: 16 }, (_, i) => { const r = seeded(i * 97 + 5); r(); return [r(0, W), r(1.17, 1.5) * H, r(0, TAU), r(0.7, 1.5)]; });

  // fairy lights, strung across the top
  const r = seeded(4), top = s.bar * 0.9, span = tall ? [[-0.04, 0.62, 0.085, 0.02], [0.52, 1.05, 0.075, 0.012], [-0.06, 1.06, 0.082, 0.04]] : [[-0.02, 0.36, 0.14, 0.02], [0.32, 0.7, 0.12, 0.01], [0.66, 1.03, 0.15, 0.02]];
  s.wires = span.map(([a, b, sag, y0]) => ({ a: a * W, b: b * W, sag: sag * H, y0: y0 * H + top, n: Math.max(6, Math.round((b - a) * W / (tall ? 30 : 46))), sw: r(0, TAU) }));
  // Santa's way: slowly in from the left, past the moon, up and away
  s.deer = [deerSprite(R * 1.5), deerSprite(R * 1.5, true)];
  s.sleigh = sleighSprite(R * 1.6);
  s.pairs = tall ? 3 : 4;
  // and tiny, dark, against the moon: six steps of the gallop
  s.shadows = Array.from({ length: 6 }, (_, i) => {
    const w = 190 + s.pairs * 66, [a, c] = sheet(w, 130, Math.min(1.5, R * 0.8));
    c.translate(72, 96); team(c, s, i / 6 / 1.75, true);
    c.drawImage(s.sleigh.cv, -s.sleigh.ox, -s.sleigh.oy, s.sleigh.w, s.sleigh.h);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1b1a3c'; c.fillRect(-100, -120, w + 100, 260);
    return { cv: a, w, h: 130 };
  });
  lettering(s);
  flakes(s);
  set = s;
  gift = null;
}

function flakes(s) {
  const n = Math.round(clamp((W * H) / 3600, 90, 230)), r = seeded(33);
  s.snow = Array.from({ length: n }, () => { const z = r(0, 1) ** 2.2; return { x: r(0, 1), y: r(0, 1), z, r: mix(0.9, z > 0.93 ? 9 : 3.6, z), v: mix(16, 86, z), dx: r(-7, 9), sw: r(4, 16), f: r(0.3, 0.9), ph: r(0, TAU), a: z > 0.93 ? 0.3 : mix(0.45, 0.9, z) }; });
}

// the title, drawn once; the film then uncovers it from left to right, behind a spark
function lettering(s) {
  const lines = tall ? FILM.title : [FILM.title.join(' ')];
  const [m, mc] = sheet(4, 4, 1); void m;
  mc.font = F.brush(100);
  const wide = Math.max(...lines.map((l) => mc.measureText(l).width));
  const px = 100 * Math.min((tall ? W * 0.8 : W * 0.56) / wide, H * (tall ? 0.15 : 0.27)), pad = px * 0.45;
  s.title = lines.map((text, i) => {
    mc.font = F.brush(px);
    const w = mc.measureText(text).width, [a, c] = sheet(w + pad * 2, px * 1.75, R);
    c.font = F.brush(px); c.textBaseline = 'alphabetic';
    const by = px * 1.12, g = c.createLinearGradient(0, by - px * 0.8, 0, by + px * 0.25);
    g.addColorStop(0, '#fffdf4'); g.addColorStop(0.55, '#ffeec4'); g.addColorStop(1, '#ffc873');
    c.fillStyle = '#ffeec4'; // (the glow from plain letters: Safari puts a gradient's shadow in the wrong place, and the words came twice)
    c.shadowColor = 'rgba(255,170,70,.85)'; c.shadowBlur = px * 0.2 * R; c.fillText(text, pad, by);
    c.shadowColor = 'rgba(255,214,140,.7)'; c.shadowBlur = px * 0.06 * R; c.fillText(text, pad, by);
    c.shadowColor = 'transparent'; c.shadowBlur = 0; c.fillStyle = g; c.fillText(text, pad, by);
    // where the ink is, column by column: the spark follows it
    const [k, kc] = sheet(w + pad * 2, px * 1.75, 0.5);
    kc.font = F.brush(px); kc.fillText(text, pad, by);
    const d = kc.getImageData(0, 0, k.width, k.height).data, path = [];
    let y = by - px * 0.3;
    for (let x = 0; x < k.width; x++) {
      let sum = 0, cnt = 0;
      for (let q = 0; q < k.height; q++) if (d[(q * k.width + x) * 4 + 3] > 90) { sum += q; cnt++; }
      if (cnt) y = mix(y, (sum / cnt) * 2, 0.3);
      path.push(y);
    }
    const [tmp] = sheet(w + pad * 2, px * 1.75, R);
    return { cv: a, tmp, w: w + pad * 2, h: px * 1.75, pad, path, x: (W - w) / 2 - pad + (tall ? (i ? px * 0.06 : -px * 0.3) : 0), y: (tall ? H * 0.198 + i * px * 0.98 : H * 0.225) - px * 0.2, px };
  });
  const total = s.title.reduce((n, l) => n + l.w, 0);
  let at = T.title;
  for (const l of s.title) { l.t0 = at; l.t1 = at += (l.w / total) * (T.titleEnd - T.title); }
}

// the present: its front is the part of the start page round the bow, its top and side the same paper
function wrapGift() {
  const st = film.stage, v = film.view(), s = set;
  // what the window shows of the stage, in window px
  const x0 = Math.max(0, v.ox), y0 = Math.max(0, v.oy), x1 = Math.min(W, v.ox + st.width * v.s), y1 = Math.min(H, v.oy + st.height * v.s);
  const knot = { x: v.ox + st.width * 0.7 * v.s, y: v.oy + st.height * (st.height > st.width ? 0.24 : 0.3) * v.s };
  const fw = tall ? x1 - x0 : Math.min(x1 - x0, (y1 - y0) * 1.12), fh = tall ? Math.min(y1 - y0, fw * 1.02) : y1 - y0;
  const fx = clamp(knot.x - fw * (tall ? 0.7 : 0.6), x0, x1 - fw);
  const bw = tall ? s.u * 0.42 : H * 0.4, k = bw / fw, dx = bw * 0.13, dy = bw * 0.15;
  const g = { face: { x: fx, y: y0, w: fw, h: fh }, all: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, k, w: bw, h: fh * k, dx, dy, knot: (knot.x - fx) * k };
  const src = (x, y, w, h) => [(x - v.ox) / v.s, (y - v.oy) / v.s, w / v.s, h / v.s];
  // top and side, flat; box() folds them round the front, whatever size it is
  const [top, a] = sheet(bw, dy, R * 2), [side, b] = sheet(dx, g.h, R * 1.5);
  a.drawImage(st, ...src(fx, y0 + fh * 0.72, fw * 0.5, fh * 0.26), 0, 0, bw, dy); // (paper with no ribbon on it)
  a.drawImage(st, ...src(knot.x - fw * 0.045, y0, fw * 0.09, Math.max(8, knot.y - y0 - fw * 0.2)), g.knot - bw * 0.045, 0, bw * 0.09, dy);
  a.fillStyle = 'rgba(255,255,255,.34)'; a.fillRect(0, 0, bw, dy);
  const y2 = knot.y + fw * 0.09, sh = Math.min(y0 + fh - y2, fh / 2); // (two pieces, so its pictures aren't stretched)
  for (const i of [0, 1]) b.drawImage(st, ...src(fx + fw * (0.02 + i * 0.3), y2, (dx / g.h) * 2 * sh, sh), 0, i * g.h / 2, dx, g.h / 2 + 0.5);
  b.drawImage(st, ...src(knot.x + fw * 0.12, knot.y - fw * 0.045, fw * 0.09, fw * 0.09), 0, (knot.y - y0) * k - bw * 0.045, dx, bw * 0.09);
  b.fillStyle = 'rgba(44,38,98,.46)'; b.fillRect(0, 0, dx, g.h);
  const pad = 6, [cv2, c] = sheet(bw + dx + pad * 2, g.h + dy + pad * 2, R * 1.25);
  Object.assign(g, { cv: cv2, pad, src, top, side });
  c.translate(pad, pad + dy);
  box(c, g, 0, 0, bw, g.h, 1);
  c.drawImage(st, ...src(g.face.x, g.face.y, fw, fh), 0, 0, bw, g.h);
  // where it stands once the camera is there, and the one point the push-in heads for
  g.x = W * 0.5 - bw / 2 - dx * 0.4;
  g.y = s.ground - g.h;
  const ax = g.x - k * fx, ay = g.y - s.tilt - k * y0;
  g.F = { x: ax / (1 - k), y: ay / (1 - k) };
  return g;
}

// its top and side, round a front at x, y, w × h (z: how much bigger than when it stands there)
function box(c, g, x, y, w, h, z) {
  const dx = g.dx * z, dy = g.dy * z;
  c.save(); c.translate(x, y); c.transform(1, 0, -dx / dy, 1, 0, 0); c.drawImage(g.top, 0, -dy, w, dy + 0.5); c.restore();
  c.save(); c.translate(x + w, y); c.transform(1, -dy / dx, 0, 1, 0, 0); c.drawImage(g.side, -0.5, 0, dx + 0.5, h); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w + dx, y - dy); c.stroke();
}

// ---- drawing ---------------------------------------------------------------------------------

const spot = (img, x, y, r, a) => { if (a <= 0.004) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img, x - r, y - r, r * 2, r * 2); };

function santaAt(time) { // where the sleigh is, how big, and which way it leans
  const s = set, v = part(time, T.santa, T.santaEnd), k0 = s.u / 390;
  const pt = (q) => (tall
    ? [mix(-0.95, 1.75, q ** 0.94) * W, (0.7 - 0.15 * Math.sin(q * 1.9) - 0.3 * q ** 3.4) * H]
    : [mix(-0.42, 1.32, q ** 0.96) * W, (0.82 - 0.22 * Math.sin(q * 1.75) - 0.3 * q ** 3) * H]);
  const [x, y] = pt(v), [x2, y2] = pt(v + 0.004);
  return { x, y: y + Math.sin(time * 3.1) * 2.5 * k0, k: mix(0.5, tall ? 1.02 : 1.28, smooth(v)) * k0 * (tall ? 1 : 1.1), rot: Math.atan2(y2 - y, x2 - x) * 0.8, v };
}

function fallAt(time) { // the present, from the sleigh to the snow: { x, y } of its middle at the bottom, turn, size, squash
  const g = gift, from = santaAt(T.drop), u = part(time, T.drop, T.land), after = time - T.land;
  const sx = from.x - 34 * from.k, sy = from.y - 58 * from.k, x1 = g.x + g.w / 2, y1 = set.ground;
  let y = mix(sy, y1, 0.16 * u + 0.84 * u ** 2.1) - Math.sin(Math.min(1, u * 2.6) * Math.PI) * 26 * from.k * (u < 0.385 ? 1 : 0), squash = 0, turn = 0;
  if (after > 0) { y -= Math.abs(Math.sin(after * 8.2)) * g.h * 0.16 * Math.exp(-after * 5.2); squash = Math.exp(-after * 8) * Math.cos(after * 21) * 0.11; turn = Math.sin(after * 13) * 0.05 * Math.exp(-after * 5); }
  else turn = -((1 - u) ** 1.25) * (TAU + 0.35);
  return { x: mix(sx, x1, 1 - (1 - u) ** 1.7), y, turn, size: mix(0.2, 1, smooth(u) ** 1.25), squash, u };
}

function render() {
  const s = set, c = ctx;
  if (!gift && film.stage) gift = wrapGift();
  c.setTransform(R, 0, 0, R, 0, 0);
  const tilt = s.tilt * inOut(part(t, T.drop + 0.15, T.land + 0.25)) - H * 0.9 * (1 - inOut(part(t, 0.1, T.crane)) * 0.7 - smooth(part(t, 0.1, T.crane)) * 0.3), e = part(t, T.push, T.end);
  // the push in: k0 → 1, evenly in the eye's terms, so it neither lurches nor crawls
  const go = e ? smooth(e) * 0.55 + inOut(e) * 0.45 : 0, k0 = gift?.k ?? 1, k = Math.exp(mix(Math.log(k0), 0, go)), Z = gift ? k / k0 : 1, Fp = gift?.F ?? { x: W / 2, y: H / 2 };
  // the camera leans in on Santa as he lets go; and jumps when it lands
  const lean = smooth(part(t, T.drop - 1.1, T.drop)) * (1 - inOut(part(t, T.drop + 0.35, T.land - 0.35))), hit = t - T.land, jolt = hit > 0 && hit < 0.7 ? Math.exp(-hit * 6.5) * (1 - hit / 0.7) : 0;
  const cz = 1 + lean * (tall ? 0.2 : 0.26) + jolt * 0.045, eye = lean > 0 ? santaAt(T.drop) : { x: W / 2, y: H / 2 }, cx = clamp(eye.x, W * 0.3, W * 0.7), cy = clamp(eye.y, H * 0.3, H * 0.7);
  const sx = Math.sin(hit * 61) * jolt * W * 0.012, sy = Math.cos(hit * 53) * jolt * H * 0.012;
  const open = 1 + 0.07 * (1 - smooth(part(t, 0, 5))); // (and a slow drift back at the start)
  const depth = (p) => { const z = Z ** p * (1 + (open - 1) * p), q = cz ** p; c.setTransform(R * z * q, 0, 0, R * z * q, R * (cx * (1 - q) + q * Fp.x * (1 - z) + sx), R * (cy * (1 - q) + q * (Fp.y * (1 - z) - tilt * p * z) + sy)); };
  const lay = (l) => { depth(l.p); c.globalAlpha = 1; c.drawImage(l.cv, 0, l.y ?? 0, W, l.h); };

  lay(s.sky);
  // a few stars that twinkle
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const a = 0.35 + 0.65 * Math.sin(amb * (0.7 + (i % 5) * 0.23) + i * 2.4) ** 2; spot(s.white, W * ((i * 0.618 + 0.07) % 1), H * (0.03 + ((i * 0.377) % 0.46)), 2.6 + (i % 3), a * 0.8); }
  c.globalCompositeOperation = 'source-over';
  if (tilt < s.tilt * 0.9) northern(1 - 0.5 * smooth(part(t, T.title, T.titleEnd)));
  if (t > T.moon && t < T.moonEnd) moonRide();
  lay(s.far);
  lay(s.near);
  if (go < 0.5) smoke();
  if (t > T.santa && t < T.santaEnd) { depth(1); sleighRide(); }
  if (t < T.crane + 0.4) clouds(tilt);
  if (gift && hit > 0 && go < 0.4) { depth(1); shafts(wonder(go)); }
  lay(s.front);

  // the lit trees round the clearing
  depth(1);
  c.globalCompositeOperation = 'lighter';
  if (tilt > 1) {
    // the present lands, and the wood lights up, outwards from it
    const mid = W / 2, on = (x, late = 0) => { const q = hit - 0.12 - late - Math.abs(x - mid) / W * 1.1; return q < 0 ? 0 : Math.min(1, q * 5) + 1.3 * Math.exp(-q * 5); };
    for (const [x, y, b, ph, z] of s.tinsel) { const l = on(x, (ph % 1) * 0.2); if (l) spot(s.bulbs[b], x, y, (5.6 * z ** 0.5 + 2.4) * (0.8 + l * 0.35), l * (0.62 + 0.38 * Math.sin(amb * 1.6 + ph))); }
    for (const [x, y, z] of s.stars) { const l = on(x, 0.35); if (l) { spot(s.lamp, x, y, z * 5.5, l * 0.75); spot(s.white, x, y, z * 1.5, l); flare(s.spark, x, y, z * 4.4 * l, z * 0.4, 0.75); flare(s.spark, x, y, z * 0.4, z * 2.8 * l, 0.75); } }
    // the ring of light that runs over the snow
    c.globalCompositeOperation = 'source-over';
    if (hit > 0 && hit < 1.1 && gift) { const q = hit / 1.1, w = mix(gift.w * 0.4, Math.max(W, H) * 0.75, 1 - (1 - q) ** 2.2); for (const [lw, a] of [[0.34, 0.07], [0.22, 0.08], [0.11, 0.1]]) { c.globalAlpha = a * (1 - q) ** 1.2; c.strokeStyle = '#ffd089'; c.lineWidth = w * lw * 0.6; c.beginPath(); c.ellipse(mid, s.ground, w, w * 0.2, 0, 0, TAU); c.stroke(); }
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 120; i++) { const r = seeded(i * 47 + 13); r(); const a = r(0, TAU), d = w * r(0.72, 1.06), up = Math.sin(Math.min(1, q * r(1.1, 1.8)) * Math.PI) * gift.w * r(0.02, 0.3); spot(i % 3 ? s.spark : s.white, mid + Math.cos(a) * d, s.ground + Math.sin(a) * d * 0.2 - up, gift.w * r(0.012, 0.04), (1 - q) * r(0.5, 1)); } }
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, ph, v] of s.glints) spot(s.white, x, y, 3.4, Math.max(0, Math.sin(amb * v * 2 + ph)) ** 6);
  }
  c.globalCompositeOperation = 'source-over';
  depth(1);
  if (gift && t > T.drop) present(k, go, tilt, Fp);
  if (tilt > s.tilt * 0.2 && go < 0.6) nearby(lay, depth, 1 - smooth(part(go, 0.1, 0.55)));
  c.setTransform(R, 0, 0, R, 0, 0);

  if (go < 0.6) { strings(tilt, 1 - go / 0.6); title(tilt, 1 + (cz - 1) * (tall ? 0.12 : 0.4), cx, cy); snowfall(tilt, Z, 1 - go / 0.6); }
  if (go < 0.4) bloom(0.34 * (1 - go / 0.4));
  // the edges, a little darker; and out of the dark at the start
  if (go < 1) { c.globalAlpha = 1 - go; c.fillStyle = edge(); c.fillRect(0, 0, W, H); }
  const bar = s.bar * (1 - inOut(part(e, 0.12, 0.6)));
  if (bar > 0.3) { c.globalAlpha = 1; c.fillStyle = '#04070f'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar); }
  const dark = 1 - smooth(part(t, 0, 0.9));
  if (dark > 0) { c.globalAlpha = dark; c.fillStyle = NIGHT.ink; c.fillRect(0, 0, W, H); }
  c.globalAlpha = 1;
}

// northern lights: two curtains that fold and drift
function northern(a) {
  const s = set, [cv, c] = s.aurora, h = H * 0.62;
  c.clearRect(0, 0, W, h); c.globalCompositeOperation = 'lighter';
  const n = 46;
  for (const [j, base, amp, spd, len] of [[0, 0.5, 0.11, 0.21, 0.46], [1, 0.36, 0.09, -0.16, 0.36]]) for (let i = 0; i <= n; i++) {
    const u = i / n, w = amb * spd, x = u * W * 1.1 - W * 0.05 + Math.sin(u * 9 + w * 2.2 + j) * W * 0.035;
    const y = h * (base + amp * Math.sin(u * 4.4 + w * 2 + j * 2) + amp * 0.45 * Math.sin(u * 11 - w * 3.1)), l = h * len * (0.72 + 0.28 * Math.sin(u * 17 + w * 5 + j));
    c.globalAlpha = Math.max(0, 0.3 + 0.26 * Math.sin(u * 6.5 - w * 4 + j * 1.7) + 0.16 * Math.sin(u * 31 + w * 7)) * Math.sin(clamp(u * 1.02) * Math.PI) ** 0.5;
    c.drawImage(s.rays[j], x - W * 0.045, y - l, W * 0.09, l * 1.12);
  }
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.62 * a;
  ctx.drawImage(cv, 0, -H * 0.06, W, h);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function smoke() { // someone's home
  const s = set;
  for (const [i, [x, y, z]] of s.chimneys.entries()) for (let j = 0; j < 7; j++) { const u = (amb * 0.13 + j / 7 + i * 0.23) % 1; spot(s.smoke, x + Math.sin(u * 5 + i + amb * 0.3) * 4 * z * u + u * u * 16 * z, y - u * 46 * z, (3 + u * 11) * z, 0.34 * Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u)); }
  ctx.globalAlpha = 1;
}

// the banks of cloud the camera comes down through
const BANKS = [[0.2, 0.62, 1.05, 1.9, 0], [0.86, 0.7, 1.15, 1.7, 1], [0.5, 0.82, 1.3, 2.3, 2], [0.05, 0.96, 1.5, 2.1, 1], [0.95, 1.02, 1.6, 2.4, 0], [0.45, 1.16, 1.85, 2.9, 2], [0.1, 1.34, 2.1, 3, 0], [0.9, 1.44, 2.2, 3, 1]];
function clouds(tilt) {
  const c = ctx, s = set, z = Math.max(W, H * 0.62);
  c.setTransform(R, 0, 0, R, 0, 0);
  for (const [x, y, p, w, i] of BANKS) {
    const cw = z * w * 0.62, ch = cw * 0.5, sy = y * H - (tilt + H * 0.9) * p, near = 1 + (1 + tilt / (H * 0.9)) * 0.35 * p;
    if (sy < -ch) continue;
    c.globalAlpha = 0.96 * (1 - smooth(part(t, T.crane - 1.1, T.crane - 0.1))); c.drawImage(s.clouds[i], x * W + (x - 0.5) * W * 0.5 * (near - 1) + Math.sin(amb * 0.2 + i) * 6 - cw * near / 2, sy - ch / 2, cw * near, ch * near);
  }
  c.globalAlpha = 1;
}

// what's too close to be sharp
function nearby(lay, depth, a) {
  const s = set;
  depth(s.close.p); ctx.globalAlpha = a; ctx.drawImage(s.close.cv, -s.close.m, s.close.y, W + s.close.m * 2, s.close.h);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, b, ph] of s.blobs) { const q = t - T.land - 0.55 - (ph % 1) * 0.25; if (q > 0) spot(s.discs[b], x, y, r, a * Math.min(1, q * 4) * (0.5 + 0.22 * Math.sin(amb * 1.3 + ph))); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

// everything bright spills a little light, as it does through a lens
function bloom(a) {
  const [b, q] = set.bloom;
  q.globalCompositeOperation = 'copy'; q.globalAlpha = 1; q.drawImage(cv, 0, 0, W, H);
  q.globalCompositeOperation = 'multiply'; q.drawImage(b, 0, 0, W, H); q.drawImage(b, 0, 0, W, H);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a; ctx.drawImage(b, 0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

let edgeFill = null, edgeFor = '';
function edge() {
  const key = `${W}x${H}`;
  if (edgeFor !== key) { edgeFor = key; edgeFill = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.56); edgeFill.addColorStop(0, 'rgba(8,12,38,0)'); edgeFill.addColorStop(1, 'rgba(8,12,38,.5)'); }
  return edgeFill;
}

function strings(tilt, fade) {
  const c = ctx, s = set;
  c.save();
  const down = part(t, T.lights - 0.6, T.lights + 0.35);
  if (down <= 0) { c.restore(); return; }
  c.translate(0, -Math.max(0, tilt) * 0.9 - H * 0.26 * (1 - outBack(down)));
  let i = 0;
  for (const w of s.wires) {
    const sway = Math.sin(amb * 0.7 + w.sw) * 2.4, at = (u) => [mix(w.a, w.b, u) + sway * Math.sin(u * Math.PI), w.y0 + w.sag * 4 * u * (1 - u)];
    c.globalAlpha = fade; c.strokeStyle = '#101a36'; c.lineWidth = 1.7;
    c.beginPath(); for (let q = 0; q <= 30; q++) c.lineTo(...at(q / 30)); c.stroke();
    for (let q = 0; q < w.n; q++, i++) {
      const u = (q + 0.5) / w.n, [x, y] = at(u), b = (i * 2 + (i % 3)) % BULBS.length, z = tall ? 1 : 1.25;
      // each comes on in turn, flickers once, then breathes
      const on = t - T.lights - clamp(x / W) * 1.5 - (i % 4) * 0.05;
      const lit = on < 0 ? 0 : on < 0.09 ? 1 : on < 0.17 ? 0.25 : Math.min(1, 0.6 + (on - 0.17) * 2) * (0.84 + 0.16 * Math.sin(amb * 1.3 + i * 1.9)) + 0.5 * Math.exp(-(on - 0.17) * 4);
      c.save(); c.translate(x, y); c.rotate(Math.sin(amb * 0.9 + i) * 0.12);
      c.globalAlpha = fade; c.fillStyle = '#1c2a4c'; c.fillRect(-1.7 * z, -0.5, 3.4 * z, 4 * z);
      c.fillStyle = `rgb(${BULBS[b].split(',').map((v) => Math.round(mix(+v * 0.32 + 18, Math.min(255, +v * 1.05), clamp(lit)))).join(',')})`;
      c.beginPath(); c.moveTo(-2.6 * z, 3.4 * z); c.bezierCurveTo(-4.6 * z, 8 * z, -1.4 * z, 12 * z, 0, 13.4 * z); c.bezierCurveTo(1.4 * z, 12 * z, 4.6 * z, 8 * z, 2.6 * z, 3.4 * z); c.fill();
      if (lit) { c.globalCompositeOperation = 'lighter'; spot(s.bulbs[b], 0, 8 * z, 30 * z, lit * 0.85 * fade); spot(s.white, 0, 8 * z, 5 * z, lit * 0.6 * fade); }
      c.restore();
    }
  }
  c.restore();
}

// out of the top corner, round, and on to where the first letter begins
function fallingStar() {
  const s = set, l = s.title[0], x1 = l.x + l.pad * 0.5, y1 = l.y + l.path[clamp(Math.round(l.pad / 4), 0, l.path.length - 1)];
  const a = [W * 1.08, -H * 0.02], b = [W * (tall ? 0.75 : 0.62), H * (tall ? 0.42 : 0.4)], d = [x1 - W * 0.16, y1 + H * 0.1];
  const at = (u) => { const q = 1 - u, f = [q ** 3, 3 * q * q * u, 3 * q * u * u, u ** 3]; return [0, 1].map((i) => a[i] * f[0] + b[i] * f[1] + d[i] * f[2] + [x1, y1][i] * f[3]); };
  const v = (time) => { const u = part(time, T.star, T.title); return u * 0.7 + smooth(u) * 0.3; }, now = v(t);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt'; ctx.strokeStyle = '#ffe6b0';
  for (let i = 0; i < 44; i++) { const u = v(t - i * 0.011), u2 = v(t - (i + 1) * 0.011), q = 1 - i / 44; if (u <= 0 || u === u2) continue; const p = at(u), p2 = at(u2); ctx.globalAlpha = q * q * 0.8; ctx.lineWidth = l.px * 0.075 * q; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...p2); ctx.stroke(); }
  for (let i = 0; i < 60; i++) { const born = T.star + (i / 60) * (T.title - T.star), age = t - born, r = seeded(i * 71 + 9), life = (r(), r(0.25, 0.7)); if (age < 0 || age > life) continue; const [x, y] = at(v(born)); spot(s.spark, x + r(-18, 18) * age * 2, y + r(-8, 30) * age * 2, r(2, 5), 1 - age / life); }
  if (now < 1) { const [x, y] = at(now); spot(s.spark, x, y, l.px * 0.55, 1); spot(s.white, x, y, l.px * 0.18, 1); flare(s.spark, x, y, l.px * 1.5, l.px * 0.04, 0.8); }
  const f = Math.exp(-Math.max(0, t - T.title) * 7) * (t >= T.title ? 1 : 0); // it arrives
  spot(s.spark, x1, y1, l.px * 1.3, f); flare(s.spark, x1, y1, W * 0.6 * (0.6 + f * 0.4), l.px * 0.06, f);
  ctx.restore(); ctx.globalAlpha = 1;
}

function title(tilt, zoom, zx, zy) {
  if (t < T.star) return;
  const c = ctx, s = set, out = smooth(part(t, T.drop + 0.1, T.drop + 1.1));
  if (out >= 1) return;
  c.save();
  const creep = zoom * (1 + 0.035 * part(t, T.title, T.drop + 1)); // (it comes very slowly nearer)
  c.translate(mix(W / 2, zx, 0.5), mix(H * 0.3, zy, 0.3)); c.scale(creep, creep); c.translate(-mix(W / 2, zx, 0.5), -mix(H * 0.3, zy, 0.3) - Math.max(0, tilt) * 0.8);
  if (t < T.title + 0.7) fallingStar();
  for (const l of s.title) {
    const u = part(t, l.t0, l.t1), v = u < 1 ? smooth(u) * 0.35 + u * 0.65 : 1, x = l.pad * 0.5 + v * (l.w - l.pad);
    if (!u) continue;
    c.globalAlpha = (1 - out) * (0.96 + 0.04 * Math.sin(amb * 2.1));
    if (u < 1) { // uncovered as far as the spark has got
      const q = l.tmp.getContext('2d');
      q.globalCompositeOperation = 'copy'; q.drawImage(l.cv, 0, 0, l.w, l.h);
      q.globalCompositeOperation = 'destination-in';
      const g = q.createLinearGradient(x - l.px * 0.16, 0, x + 1, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent');
      q.fillStyle = g; q.fillRect(0, 0, l.w, l.h);
    }
    c.drawImage(u < 1 ? l.tmp : l.cv, l.x, l.y, l.w, l.h);
    // the spark, and the dust it leaves
    c.globalCompositeOperation = 'lighter';
    const inkY = (px) => l.path[clamp(Math.round(px / 2), 0, l.path.length - 1)];
    if (u < 1) { spot(s.spark, l.x + x, l.y + inkY(x), l.px * (0.42 + 0.06 * Math.sin(amb * 40)), 0.95); spot(s.white, l.x + x, l.y + inkY(x), l.px * 0.13, 1); flare(s.spark, l.x + x, l.y + inkY(x), l.px * 1.3, l.px * 0.035, 0.6); }
    const r = seeded(Math.round(l.w)), n = 70;
    for (let i = 0; i < n; i++) {
      const at = i / n, born = l.t0 + at * (l.t1 - l.t0), life = r(0.5, 1.5), age = t - born, a = r(0, TAU), sp = r(8, 46) * (l.px / 90);
      const px0 = l.pad * 0.5 + (smooth(at) * 0.35 + at * 0.65) * (l.w - l.pad);
      if (age < 0 || age > life) continue;
      spot(s.spark, l.x + px0 + Math.cos(a) * sp * age, l.y + inkY(px0) + Math.sin(a) * sp * age + 26 * age * age, r(2, 5) * (l.px / 90), (1 - age / life) * 0.95);
    }
    // now and then a letter catches the light
    if (u >= 1) for (let i = 0; i < 4; i++) { const p = (amb * 0.33 + i * 0.27) % 1, gx = l.pad + ((i * 0.31 + Math.floor(amb * 0.33 + i * 0.27) * 0.37) % 1) * (l.w - l.pad * 2); spot(s.white, l.x + gx, l.y + inkY(gx) - l.px * 0.08, l.px * 0.15, Math.sin(p * Math.PI) ** 8 * (1 - out)); }
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}

// the reindeer and their reins, on c; returns where the first of them is
function team(c, s, t, flat = false) {
  const gap = 66, pos = (i) => { const x = 112 + i * gap; return [x, -8 - Math.sin(t * 7.4 - i * 0.9) * (flat ? 0 : 2.6) - x * 0.02]; };
  c.strokeStyle = '#d9a45a'; c.lineWidth = 1.2; c.lineCap = 'round';
  for (const dy of [0, 4]) { c.beginPath(); c.moveTo(29, -35 + dy); for (let i = 0; i < s.pairs; i++) { const [x, y] = pos(i); c.quadraticCurveTo(x - 38, y - 10 + dy, x + 20, y - 17 + dy * 0.6); } c.stroke(); }
  c.strokeStyle = '#8d5c22'; c.lineWidth = 2; c.beginPath(); c.moveTo(48, -6); c.lineTo(pos(0)[0] - 4, pos(0)[1] + 2); c.stroke();
  for (let i = 0; i < s.pairs; i++) {
    const [x, y] = pos(i), ph = t * 1.75 - i * 0.17;
    for (const far of [true, false]) {
      const d = s.deer[far ? 1 : 0];
      c.save(); c.translate(x + (far ? 11 : 0), y + (far ? -6 : 0)); c.rotate(Math.sin(ph * TAU) * 0.045 - 0.05);
      deerLegs(c, ph + 0.5, true); if (!far) deerLegs(c, ph, false);
      c.drawImage(d.cv, -d.ox, -d.oy, d.w, d.h);
      c.restore();
    }
  }
  return pos(s.pairs - 1);
}

// far off, right to left across the moon, then down towards the village
function moonRide() {
  const s = set, u = part(t, T.moon, T.moonEnd), m = s.moon;
  if (u <= 0 || u >= 1) return;
  const at = (q) => [mix(m.x + m.r * 4.6, m.x - m.r * 5.6, q), m.y + m.r * (tall ? 0.1 - 0.7 * Math.sin(q * 3.1) + 3.4 * Math.max(0, q - 0.42) ** 1.6 : mix(-0.5, 3.2, q ** 1.25))];
  const [x, y] = at(u), [x2, y2] = at(u + 0.01), f = s.shadows[Math.floor(t * 1.75 * 6) % 6], k = (m.r * 1.75 / f.w) * mix(1.12, 0.8, u);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) { const q = u - i * 0.007, r = seeded(Math.floor((t - i * 0.013) * 76) * 13 + 5); r(); if (q < 0) break; const [px, py] = at(q); spot(s.spark, px + f.w * k * 0.32 + r(-3, 3), py + r(-2, 5), r(1.2, 3), (1 - i / 34) * 0.8); }
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y2 - y, x2 - x) + Math.PI); ctx.scale(-k, k);
  ctx.globalAlpha = 1 - smooth(part(u, 0.84, 1)); ctx.drawImage(f.cv, -f.w / 2, -78, f.w, f.h);
  ctx.restore(); ctx.globalAlpha = 1;
}

function sleighRide() {
  const c = ctx, s = set, at = santaAt(t), k = at.k;
  // the gold dust behind them, over two ribbons of light from the runners
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt';
  for (const [dy, col, wd] of [[13, '255,206,120', 5], [6, '255,150,120', 2.6]]) for (let i = 0; i < 26; i++) {
    const a = santaAt(t - i * 0.03), b = santaAt(t - (i + 1) * 0.03), q = 1 - i / 26;
    c.globalAlpha = q * q * 0.34; c.strokeStyle = `rgb(${col})`; c.lineWidth = wd * k * (0.3 + q);
    c.beginPath(); c.moveTo(a.x - 48 * a.k, a.y + dy * a.k + Math.sin((t - i * 0.03) * 5) * i * 0.12); c.lineTo(b.x - 48 * b.k, b.y + dy * b.k + Math.sin((t - (i + 1) * 0.03) * 5) * (i + 1) * 0.12); c.stroke();
  }
  const step = 1 / 46, first = Math.max(0, Math.ceil((t - 2 - T.santa) / step));
  for (let i = first; T.santa + i * step < t; i++) {
    const born = T.santa + i * step, age = t - born, r = seeded(i * 131 + 7), life = (r(), r(0.7, 2)), p = santaAt(born);
    if (age > life) continue;
    const q = 1 - age / life, tw = 0.55 + 0.45 * Math.sin(amb * 14 + i);
    spot(i % 3 ? s.spark : s.white, p.x - (50 + r(-20, 30)) * p.k + r(-9, 9) * age, p.y + (14 + r(-13, 13)) * p.k + r(4, 24) * age, r(1.6, 5.4) * k * (0.5 + q * 0.7), q * tw);
  }
  c.restore();
  c.save();
  c.translate(at.x, at.y); c.rotate(at.rot); c.scale(k, k);
  spotAt(s.warm, 10, -20, 120, 0.2);
  const lead = team(c, s, t);
  // Rudolph
  c.globalCompositeOperation = 'lighter'; spotAt(s.nose, lead[0] + 48.5, lead[1] - 31, 17, 0.95); spotAt(s.nose, lead[0] + 48.5, lead[1] - 31, 6, 1); spotAt(s.white, lead[0] + 48, lead[1] - 32, 2.6, 0.8); flare(s.nose, lead[0] + 48, lead[1] - 31, 62, 2.4, 0.55 + 0.25 * Math.sin(amb * 5)); c.globalCompositeOperation = 'source-over';
  // Santa: one hand on the reins, the other lets the present go, then waves
  const w = part(t, T.drop - 0.75, T.drop), v = part(t, T.drop, T.drop + 0.55), wave = v >= 1 ? Math.sin((t - T.drop) * 9) * 5 : 0;
  c.save(); c.rotate(Math.sin(t * 3.1) * 0.02);
  const hand = [mix(mix(-13, -35, smooth(w)), -33 + wave, smooth(v)), mix(mix(-34, -80, smooth(w)), -82, smooth(v))];
  if (gift && w > 0 && t < T.drop) { const z = 0.2 * gift.w / k * 1.0; c.save(); c.translate(hand[0] - 12, hand[1] + 2); c.rotate(-0.35 * smooth(w)); c.drawImage(gift.cv, -z / 2, -z * gift.h / gift.w, z * (gift.w + gift.dx) / gift.w, z * (gift.h + gift.dy) / gift.w); c.restore(); }
  arm(c, -10, -43, ...hand);
  c.drawImage(s.sleigh.cv, -s.sleigh.ox, -s.sleigh.oy, s.sleigh.w, s.sleigh.h);
  arm(c, 11, -42, 27, -35 + Math.sin(t * 7.4) * 1.2);
  c.restore();
  c.restore();
  c.globalAlpha = 1;
}
// a wide lens catches a bright light as a streak
function flare(img, x, y, w, h, a) { if (a <= 0.004) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img, x - w, y - h, w * 2, h * 2); ctx.globalAlpha = 1; }
function spotAt(img, x, y, r, a) { ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }

// how much is going on round the present: from a moment after it lands until the camera is nearly there
const wonder = (go) => smooth(part(t, T.land + 0.45, T.land + 1.2)) * (1 - smooth(part(go, 0.02, 0.4)));
function shafts(a) { // beams of light standing up behind it, over the hill
  const c = ctx, s = set, g = gift;
  c.globalCompositeOperation = 'lighter';
  for (const [d, q] of [[0.09, 0.5], [-0.06, 0.36]]) { c.save(); c.translate(g.x + g.w * 0.54, s.ground - g.h * 0.55); c.rotate(amb * d + d * 20); spotAt(s.beams, 0, 0, g.w * (2.5 + d * 3), a * q); c.restore(); }
  c.globalCompositeOperation = 'source-over';
}

function present(k, go, tilt, Fp) {
  const c = ctx, s = set, g = gift, f = fallAt(t), landed = t >= T.land, after = t - T.land;
  // its shadow, drawing in as it comes down
  const near = clamp((f.u - 0.45) / 0.55), sw = g.w * mix(1.6, 0.74, near);
  c.save(); c.translate(g.x + g.w / 2 + g.dx * 0.5, s.ground - 2); c.scale(sw, g.w * 0.085);
  const sh = c.createRadialGradient(0, 0, 0, 0, 0, 1); sh.addColorStop(0, `rgba(38,50,110,${0.55 * near})`); sh.addColorStop(0.6, `rgba(38,50,110,${0.26 * near})`); sh.addColorStop(1, 'rgba(38,50,110,0)');
  c.fillStyle = sh; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
  // a glow, as if something in there were awake
  if (landed) { const a = smooth(part(t, T.land + 0.25, T.push + 0.3)); spotAt(s.warm, g.x + g.w / 2, s.ground - g.h * 0.5, g.w * 1.75, a * (0.62 + 0.08 * Math.sin(amb * 3))); c.save(); c.translate(g.x + g.w * 0.55, s.ground + g.w * 0.05); c.scale(1, 0.32); spotAt(s.lamp, 0, 0, g.w * 2.7, a * 0.95 * (1 - smooth(part(go, 0.05, 0.4)))); c.restore(); }

  const magic = wonder(go);
  if (landed) {
    const f = Math.exp(-after * 5.5); if (f > 0.01) { spot(s.lamp, g.x + g.w / 2, s.ground - g.h * 0.2, g.w * 2.3, f); c.globalCompositeOperation = 'lighter'; flare(s.spark, W / 2, s.ground - g.w * 0.03, W * 0.8, g.w * 0.05, f); }
    c.globalCompositeOperation = 'source-over';
    swirl(magic, false);
  }

  if (go <= 0) {
    // sparks along its fall
    if (!landed || after < 0.8) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 46; i++) { const born = mix(T.drop, T.land, i / 46), age = t - born, r = seeded(i * 57 + 3); r(); if (age < 0 || age > 0.9) continue; const p = fallAt(born); spot(s.spark, p.x + r(-0.4, 0.4) * g.w * p.size, p.y - r(0.1, 0.9) * g.h * p.size, r(2, 6), (1 - age / 0.9) * 0.9); }
      c.globalCompositeOperation = 'source-over';
    }
    // where it just was: the eye's own blur
    if (!landed) for (let i = 4; i > 0; i--) { const q = fallAt(t - i * 0.022); if (t - i * 0.022 < T.drop + 0.5) continue; c.save(); c.translate(q.x, q.y - (g.h / 2) * q.size); c.rotate(q.turn); c.scale(q.size, q.size); c.globalAlpha = 0.13; c.drawImage(g.cv, -g.w / 2 - g.pad, -g.h / 2 - g.pad - g.dy, g.w + g.dx + g.pad * 2, g.h + g.dy + g.pad * 2); c.restore(); }
    c.save();
    c.translate(f.x, f.y - (g.h / 2) * f.size); c.rotate(f.turn); c.scale(f.size * (1 + f.squash), f.size * (1 - f.squash)); c.translate(0, f.squash * g.h * 0.5);
    c.globalAlpha = 1;
    c.drawImage(g.cv, -g.w / 2 - g.pad, -g.h / 2 - g.pad - g.dy, g.w + g.dx + g.pad * 2, g.h + g.dy + g.pad * 2);
    c.restore();
  } else {
    // the push in: the box itself for its sides, with the real page on its front, crisp at any size
    const m = (q) => Fp.x * (1 - k) + q * k, n = (q) => Fp.y * (1 - k) + q * k; // window px of the page → where they are now
    const grow = smooth(part(go, 0.3, 0.92)), a = g.face, b = g.all; // (its front widens to the whole page on the way)
    const r = [mix(a.x, b.x, grow), mix(a.y, b.y, grow), mix(a.x + a.w, b.x + b.w, grow), mix(a.y + a.h, b.y + b.h, grow)];
    c.setTransform(R, 0, 0, R, 0, 0);
    box(c, g, m(r[0]), n(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k, k / g.k);
    c.drawImage(film.stage, ...g.src(r[0], r[1], r[2] - r[0], r[3] - r[1]), m(r[0]), n(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k);
    dusk(m(r[0]), n(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k, 1 - smooth(part(go, 0.15, 0.95)));
    gloss(m(r[0]), n(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k, part(go, 0.12, 0.9));
    const z = k / g.k; c.setTransform(R * z, 0, 0, R * z, R * Fp.x * (1 - z), R * (Fp.y * (1 - z) - tilt * z));
  }
  if (go <= 0 && landed) dusk(g.x, g.y, g.w, g.h, smooth(part(after, 0.35, 0.6)));
  // the snow it sank into
  if (landed && go < 0.5) {
    c.globalAlpha = smooth(part(after, 0, 0.12)) * (1 - smooth(part(go, 0.02, 0.16)));
    const y = s.ground, w = g.w;
    c.beginPath(); c.moveTo(g.x - w * 0.34, y + w * 0.06);
    c.bezierCurveTo(g.x - w * 0.1, y - w * 0.07, g.x + w * 0.12, y - w * 0.035, g.x + w * 0.4, y - w * 0.012);
    c.bezierCurveTo(g.x + w * 0.7, y + w * 0.012, g.x + w * 0.95, y - w * 0.11, g.x + w * 1.16, y - w * 0.055);
    c.bezierCurveTo(g.x + w * 1.3, y - w * 0.01, g.x + w * 1.4, y + w * 0.03, g.x + w * 1.5, y + w * 0.06);
    c.bezierCurveTo(g.x + w * 1.1, y + w * 0.12, g.x, y + w * 0.12, g.x - w * 0.34, y + w * 0.06);
    const sn = c.createLinearGradient(0, y - w * 0.09, 0, y + w * 0.1); sn.addColorStop(0, '#f6f9ff'); sn.addColorStop(0.5, '#ccd9f5'); sn.addColorStop(1, 'rgba(172,193,233,0)');
    c.fillStyle = sn; c.fill(); c.globalAlpha = 1;
  }
  swirl(magic, true);
  // and the puff
  if (landed && after < 1.5) {
    for (let i = 0; i < 64; i++) {
      const r = seeded(i * 311 + 9); r();
      const side = i % 2 ? 1 : -1, vx = side * r(20, 170) * (g.w / 160), vy = -r(30, 210) * (g.w / 160), life = r(0.45, 1.05);
      if (after > life) continue;
      const drag = (1 - Math.exp(-after * 2.4)) / 2.4;
      spot(s.flake, g.x + g.w / 2 + side * r(0.1, 0.55) * g.w + vx * drag, s.ground + vy * drag + 150 * after * after, r(4, 15) * (g.w / 160) * (1 + after), (1 - after / life) * 0.85);
    }
  }
  c.globalAlpha = 1;
}
// two threads of light winding up round it: the far half first, then the near one
function swirl(a, front) {
  if (a <= 0.01) return;
  const c = ctx, s = set, g = gift, cx = g.x + g.w * 0.54, n = 84;
  c.globalCompositeOperation = front ? 'source-over' : 'lighter'; c.lineCap = 'butt';
  for (const side of [0, Math.PI]) for (let i = 0; i < n; i++) {
    const u = i / n, ang = u * TAU * 1.45 - amb * 2.3 + side, z = Math.sin(ang);
    if (z > 0 !== front) continue;
    const at = (v) => { const q = v * TAU * 1.45 - amb * 2.3 + side, d = g.w * (0.86 - 0.34 * v); return [cx + Math.cos(q) * d, s.ground - v * g.h * 1.42 + Math.sin(q) * d * 0.2]; };
    const [x, y] = at(u), tw = 0.5 + 0.5 * Math.sin(i * 1.7 + amb * 9), f = a * Math.sin(u * Math.PI) ** 0.7 * (front ? 0.25 + 0.75 * Math.min(1, z * 2.2) : 0.6);
    for (const [lw, q] of [[0.045, 0.16], [0.013, 0.85]]) { c.globalAlpha = f * q; c.strokeStyle = front ? '#ffc257' : '#ffd993'; c.lineWidth = g.w * lw * (1 + z * 0.35); c.beginPath(); c.moveTo(x, y); c.lineTo(...at(u + 1 / n)); c.stroke(); }
    if (i % 3 === 0) spot(front ? s.gold : s.spark, x + Math.sin(i * 5.1) * g.w * 0.05, y + Math.cos(i * 3.3) * g.w * 0.05, g.w * (0.012 + 0.03 * tw), f * tw);
    if (i % 9 === 0) spot(s.white, x, y, g.w * 0.05, a * tw * Math.sin(u * Math.PI) * 0.8);
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
function gloss(x, y, w, h, u) { // light sliding over the paper as we come close
  if (u <= 0 || u >= 1) return;
  const c = ctx, d = w + h, at = mix(-0.25, 1.25, u), g = c.createLinearGradient(x, y, x + d * 0.62, y + d * 0.36), a = 0.55 * Math.sin(u * Math.PI);
  for (const [o, q] of [[-0.16, 0], [-0.03, a * 0.4], [0, a], [0.03, a * 0.4], [0.16, 0]]) g.addColorStop(clamp(at + o), `rgba(255,250,232,${q})`);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function dusk(x, y, w, h, a) { // evening on its front, gone by the time it's the page
  if (a <= 0) return;
  const c = ctx, g = c.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, `rgba(255,206,140,${0.1 * a})`); g.addColorStop(0.5, `rgba(80,70,140,${0.12 * a})`); g.addColorStop(1, `rgba(44,44,112,${0.34 * a})`);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}

function snowfall(tilt, Z, fade) {
  const c = ctx, s = set, span = H + 40;
  for (const f of s.snow) {
    let x = f.x * W + f.dx * amb + Math.sin(amb * f.f + f.ph) * f.sw, y = f.y * span + f.v * amb - tilt * mix(0.3, 1.3, f.z);
    x = ((x % W) + W) % W; y = (((y % span) + span) % span) - 20;
    if (Z > 1) { const z = Z ** mix(0.5, 1.3, f.z); x = gift.F.x + (x - gift.F.x) * z; y = H * 0.55 + (y - H * 0.55) * z; }
    spot(s.flake, x, y, f.r * 1.5, f.a * fade);
  }
  c.globalAlpha = 1;
}

// ---- playing it ---------------------------------------------------------------------------------

function tick(now) {
  raf = requestAnimationFrame(tick);
  const gone = last ? (now - last) / 1000 : 0, dt = clamp(gone, 0, 0.05);
  last = now;
  if (frozen) return;
  try {
    if (W !== innerWidth || H !== innerHeight) build();
    const step = dt * pace(t);
    amb += step;
    // wait for the page behind it: at the very start (it's busy drawing), and before the present has to look like it
    if (film.stage && !asked) askForSound();
    const wait = (!film.stage && ((t > 0.35 && amb < 3) || t > T.santa - 0.1)) || (gate && t > 0.85);
    if (!wait) t += step;
    // draw the busy moments once while it's still dark, so nothing has to be made ready in the middle of them
    if (film.stage && !gift && t < 1) { const now = t; for (t of [T.land + 0.05, T.land + 1.3, T.push + 1]) render(); t = now; last = performance.now(); }
    if (amb > 55) return finish(true); // (it never came: show whatever there is)
    // a slow phone: fewer pixels rather than a jerky film
    slow = mix(slow, gone > 0.03 && gone < 0.3 ? 1 : 0, 0.04);
    if (slow > 0.6 && R > 0.8 && !wait) { R = Math.max(0.75, R * 0.75); cv.width = Math.round(W * R); cv.height = Math.round(H * R); slow = 0; }
    cues();
    render();
    if (t >= T.end) finish();
  } catch (err) {
    console.warn('the film stopped', err);
    finish(true);
  }
}

function finish(fade = false) {
  if (over) return;
  over = true;
  film.on = film.holding = false;
  cancelAnimationFrame(raf);
  root.classList.remove('film');
  if (el) { root.classList.add('film-done'); el.classList.add(fade ? 'fade' : 'cut'); setTimeout(() => el.remove(), fade ? 700 : 260); }
  if (el?.contains(document.activeElement)) document.getElementById('startBtn')?.focus({ preventScroll: true, focusVisible: false });
  film.onEnd?.();
}

// Its sound is on, unless they turn it off. But a browser keeps a page quiet until it's been tapped, so if this one
// does, the film waits above the clouds for that tap (not for long: then it goes on, and any tap after that brings the sound).
const PATIENCE = 8000;
let asked = false, gate = null, wanted = true;
async function askForSound() {
  asked = true;
  const button = document.createElement('button');
  gate = { until: performance.now() + PATIENCE }; // (hold on while we find out)
  const allowed = await (async () => {
    if (navigator.userActivation?.hasBeenActive) return true;
    const s = film.sound?.();
    if (!s) return true;
    await Promise.race([s.resume(), new Promise((r) => setTimeout(r, 250))]).catch(() => {});
    return s.ctx.state === 'running';
  })().catch(() => true);
  if (over) return;
  if (allowed) { gate = null; if (wanted) setSound(true); return; }
  button.className = 'film-begin';
  button.type = 'button';
  button.innerHTML = `<span>${FILM.begin}</span>`;
  el.append(button);
  button.focus({ preventScroll: true, focusVisible: false });
  const go = () => { if (!gate) return; gate = null; button.classList.add('gone'); setTimeout(() => button.remove(), 500); };
  gate = { go };
  setTimeout(go, PATIENCE);
  const first = (e) => {
    if (over) return stop();
    if (e.target.closest?.('.film-skip, .film-sound') || ['Escape', 'Tab', 'Shift'].includes(e.key)) return;
    stop();
    if (wanted && !film.playing) setSound(true);
    go();
  };
  const stop = () => { for (const k of ['click', 'keydown']) removeEventListener(k, first, true); };
  for (const k of ['click', 'keydown']) addEventListener(k, first, true);
}

// what you'd hear
const PLINK = [1047, 1319, 1568, 1760, 2093];
let heard = 0;
function cues() {
  const s = film.playing;
  if (!s) { heard = t; return; }
  const past = (at) => heard < at && t >= at, n = () => s.t;
  if (past(0.15)) s.burst(n(), { type: 'lowpass', freq: 300, freq1: 900, gain: 0.07, decay: 2.6 }); // wind
  if (past(T.star)) s.tone(n(), 2600, 1100, T.title - T.star, 0.03);
  for (let at = T.moon + 0.2; at < T.moonEnd - 0.2; at += 0.21) if (past(at)) s.burst(n(), { freq: 7200, q: 30, gain: 0.009, decay: 0.09 });
  for (let i = 0; i < 10; i++) if (past(T.land + 0.14 + i * 0.075)) s.tone(n(), PLINK[i % 5] * (i > 4 ? 2 : 1), PLINK[i % 5] * (i > 4 ? 2 : 1), 0.7, 0.03); // the wood lights up
  for (let i = 0; i < 9; i++) if (past(T.lights + 0.05 + i * 0.17)) s.tone(n(), PLINK[(i * 3) % 5], PLINK[(i * 3) % 5], 0.5, 0.035);
  for (let i = 0; i < 12; i++) if (past(T.title + i * 0.21)) s.tone(n(), PLINK[i % 5] * 2, PLINK[i % 5] * 2, 0.35, 0.016);
  for (let at = T.santa + 0.5; at < T.santaEnd; at += 0.19) if (past(at)) { const v = Math.sin(part(at, T.santa, T.santaEnd) * Math.PI) * 0.05; for (const f of [5200, 6900, 8300]) s.burst(n(), { freq: f, q: 26, gain: v + 0.002, decay: 0.11 }); }
  if (past(T.drop)) s.tone(n(), 1500, 420, T.land - T.drop, 0.035);
  if (past(T.land)) { s.tone(n(), 150, 52, 0.3, 0.3); s.burst(n(), { type: 'lowpass', freq: 900, freq1: 200, gain: 0.2, decay: 0.35 }); }
  if (past(T.push)) s.swish?.(1.4);
  heard = t;
}
const musicWanted = () => { try { return localStorage.getItem('uw-music') !== 'off'; } catch { return true; } }; // (their own choice, from the camera page)
function setSound(on) {
  const b = el.querySelector('.film-sound');
  try {
    if (on) { const s = film.sound?.(); if (!s) return; s.resume(); if (musicWanted()) s.music.start(); film.playing = s; } else { film.playing?.music.stop(); film.playing = null; }
    b.textContent = on ? FILM.soundOff : FILM.soundOn;
    b.setAttribute('aria-pressed', String(on));
  } catch (err) { console.warn('no sound', err); }
}

async function play() {
  const who = await me;
  if (!who || who.opensIn > 0) return finish(true); // (logged out, or not their day yet: src/lock.js has the page)
  await Promise.race([document.fonts.load(F.brush(80), FILM.title.join(' ')), new Promise((r) => setTimeout(r, 1800))]).catch(() => {});
  el = document.createElement('section');
  el.id = 'film';
  el.setAttribute('aria-label', FILM.title.join(' '));
  el.innerHTML = `<canvas aria-hidden="true"></canvas><button class="film-sound" type="button" aria-pressed="false">${FILM.soundOn}</button><button class="film-skip" type="button">${FILM.skip}</button>`;
  document.body.append(el);
  cv = el.querySelector('canvas');
  ctx = cv.getContext('2d', { alpha: false });
  el.querySelector('.film-skip').addEventListener('click', () => finish(true));
  el.querySelector('.film-sound').addEventListener('click', () => { wanted = !film.playing; setSound(wanted); gate?.go?.(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !over) finish(true); });
  build();
  if (calm) return still();
  raf = requestAnimationFrame(tick);
}

// for people who asked for less motion: the evening and the words, standing still, then the page
function still() {
  t = T.titleEnd + 0.05; amb = 1;
  render();
  setTimeout(() => finish(true), 3200);
}

window.__film = { T, film, get t() { return t; }, seek(at, a = at + 1) { frozen = true; t = at; amb = a; render(); return at; }, go(from = t) { t = from; frozen = false; } };
if (film.on) play().catch((err) => { console.warn('no film', err); finish(true); });
