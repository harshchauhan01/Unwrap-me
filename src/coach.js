// The little helper on the hint note: when nothing has happened for a while, a small character acts out the
// gesture (a fist to shake, a finger to point…), with a tip that answers what the camera sees your hand doing.
// The hands are the same shapes the hand tracking looks for (src/synth.js). Styles: coach.css.
import { makeHand } from './synth.js';

const CW = 240, CH = 128, TAU = Math.PI * 2;
const SKIN = '#f8d29a', LINE = '#7a4a24', RED = '#c3303a', PAPER = '#fbf2e4';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const span = (t, a, b) => ease((t - a) / (b - a)); // 0 before a, 1 after b

// Two of the shapes are drawn clearer than the tracker's own (its pinch looks like a fist from the front):
// thumb and first finger in a ring with the others up, and all the fingertips meeting in a point.
const CLEAR = {
  pinch: { 2: [-0.56, -0.4], 3: [-0.88, -0.56], 4: [-1.02, -0.84], 6: [-0.56, -1.36], 7: [-0.88, -1.3], 8: [-1.04, -1.0] },
  bunch: { 2: [-0.52, -0.6], 3: [-0.46, -1.02], 4: [-0.2, -1.5], 6: [-0.32, -1.28], 7: [-0.2, -1.54], 8: [-0.09, -1.74], 10: [0, -1.4], 11: [0, -1.62], 12: [0, -1.8], 14: [0.27, -1.28], 15: [0.18, -1.52], 16: [0.09, -1.74], 18: [0.46, -1.12], 19: [0.34, -1.4], 20: [0.17, -1.64] },
};
// the 21 points of a hand, from its wrist
function shape(pose, s, { flip = false, tilt = 0 } = {}) {
  const h = makeHand(0, 0, s, CLEAR[pose] ? 'open' : pose, { flip, tilt }), o = h[0], c = Math.cos(tilt), sn = Math.sin(tilt);
  return h.map((q, i) => {
    const m = CLEAR[pose]?.[i];
    if (!m) return { x: q.x - o.x, y: q.y - o.y };
    const x = flip ? -m[0] : m[0];
    return { x: (x * c - m[1] * sn) * s, y: (x * sn + m[1] * c) * s };
  });
}

// what to say: seen = the hand the camera has now ({ pose, pinching, grip }), hands = how many, face = in view
const TIPS = {
  shake: (h) => (h.pose === 'fist' ? 'that’s a fist! now shake it side to side' : h.pose === 'open' ? 'i see your hand! now close all your fingers' : 'curl all your fingers in, like holding a candy'),
  point: (h) => (h.pose === 'point' ? 'that’s it! now draw a line across the paper' : h.pose === 'fist' ? 'almost! now stick out your first finger' : 'only your first finger up, the others folded'),
  pinch: (h) => (h.pinching ? 'got it! now pull your hand away' : 'touch your thumb to your first finger, over the paper'),
  sticker: (h) => (h.pinching ? 'now pull it off, and let go' : 'touch your thumb to your first finger, on the sticker'),
  bunch: (h) => (h.grip === 'bunch' ? 'that’s it! now open your hand to toss it' : h.pinching ? 'almost! bring the other fingers in too' : 'touch all your fingertips to your thumb'),
  bow: (h) => (h.pinching ? 'got it! now pull down' : 'thumb and first finger together, on the bow’s tail'),
  pop: () => 'poke the bubbles, or wipe an open hand over them',
  rip: (h, n) => (n < 2 ? 'use both hands for this one' : 'pinch with both, close together, then pull apart'),
};

export function coachTip(demo, { hands = [], face = false, ready = true } = {}) {
  if (demo === 'blow') return face ? 'push your lips out like a kiss, and hold it' : 'let the camera see your face';
  if (!ready) return 'hand tracking is still waking up…';
  if (!hands.length) return 'lift your hand up so the camera can see it';
  return TIPS[demo](hands[0], hands.length);
}

export function initCoach(host) {
  host.innerHTML = `<canvas width="${CW * 2}" height="${CH * 2}" aria-hidden="true"></canvas><p class="coach-tip"></p>`;
  const c = host.querySelector('canvas').getContext('2d'), tip = host.querySelector('.coach-tip');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let from = 0, now = '';

  // ---- drawing bits ----
  const path = (pts, w, color) => {
    c.lineWidth = w; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke();
  };
  const dot = (x, y, r, fill, line = null, w = 1.6) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = w; c.strokeStyle = line; c.stroke(); } };

  // a hand between two poses (k: 0..1), its wrist at (x, y)
  function hand(x, y, s, a, b = a, k = 0, { flip = false, tilt = 0 } = {}) {
    const A = shape(a, s, { flip, tilt }), B = shape(b, s, { flip, tilt });
    const p = A.map((q, i) => ({ x: x + q.x * (1 - k) + B[i].x * k, y: y + q.y * (1 - k) + B[i].y * k }));
    const fw = s * 0.31, out = 3.2;
    const up = (i) => Math.hypot(p[i + 3].x - p[0].x, p[i + 3].y - p[0].y) > Math.hypot(p[i].x - p[0].x, p[i].y - p[0].y) * 1.22;
    const finger = (i) => { const f = [p[i], p[i + 1], p[i + 2], p[i + 3]]; path(f, fw + out, LINE); path(f, fw, SKIN); };
    const all = [17, 13, 9, 5];
    // the sleeve
    const sx = Math.sin(tilt), cy = Math.cos(tilt);
    path([p[0], { x: x - sx * s * 1.4, y: y + cy * s * 1.4 }], s * 0.82 + out, '#7a1219');
    path([p[0], { x: x - sx * s * 1.4, y: y + cy * s * 1.4 }], s * 0.82, RED);
    all.filter(up).forEach(finger);
    const palm = [0, 5, 9, 13, 17].map((i) => p[i]);
    for (const [w, col] of [[fw + out, LINE], [fw, SKIN]]) {
      c.beginPath(); palm.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath();
      c.lineWidth = w; c.strokeStyle = c.fillStyle = col; c.lineJoin = 'round'; c.stroke(); c.fill();
    }
    all.filter(up).forEach((i) => path([p[i], { x: p[i].x + (p[i + 1].x - p[i].x) * 0.4, y: p[i].y + (p[i + 1].y - p[i].y) * 0.4 }], fw, SKIN));
    all.filter((i) => !up(i)).forEach(finger);
    const th = [p[1], p[2], p[3], p[4]];
    path(th, fw + out, LINE); path(th, fw, SKIN); path([p[1], { x: (p[0].x + p[9].x) / 2, y: (p[0].y + p[9].y) / 2 }], fw, SKIN);
    path([{ x: p[0].x - cy * s * 0.42, y: p[0].y - sx * s * 0.42 + s * 0.1 }, { x: p[0].x + cy * s * 0.42, y: p[0].y + sx * s * 0.42 + s * 0.1 }], s * 0.34, '#fffaf0'); // the fluffy cuff
    const mid = (i, j) => ({ x: (p[i].x + p[j].x) / 2, y: (p[i].y + p[j].y) / 2 });
    return { tip: p[8], pen: mid(4, 8), palm: mid(0, 9) };
  }
  // the character: a round face with a bow on top
  function buddy(x, y, r, { mouth = 'smile', look = 0 } = {}) {
    c.fillStyle = RED; c.strokeStyle = '#7a1219'; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(x, y + r * 2.05, r * 1.25, r * 1.1, 0, Math.PI, TAU); c.fill(); c.stroke();
    dot(x, y, r, SKIN, LINE);
    c.fillStyle = RED;
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + d * r * 0.75, y - r * 1.75, x + d * r * 0.72, y - r * 0.95); c.quadraticCurveTo(x + d * r * 0.4, y - r * 0.75, x, y - r); c.fill(); c.stroke(); }
    dot(x, y - r, r * 0.16, '#a92630');
    for (const d of [-1, 1]) { dot(x + d * r * 0.36 + look * r * 0.14, y - r * 0.08, r * 0.09, '#2a1c14'); dot(x + d * r * 0.6, y + r * 0.26, r * 0.15, 'rgba(226, 100, 100, .4)'); }
    if (mouth === 'pucker') dot(x + look * r * 0.1, y + r * 0.42, r * 0.14, '#d8606a', LINE, 1.2);
    else { c.beginPath(); c.arc(x + look * r * 0.1, y + r * 0.2, r * 0.32, 0.25, Math.PI - 0.25); c.lineWidth = 1.8; c.strokeStyle = LINE; c.stroke(); }
  }
  function star(x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); c.fillStyle = '#f2c14e'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.lineJoin = 'round'; c.fill(); c.stroke();
  }
  function sheet(x, y, w, h) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.fillStyle = PAPER; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#d9c3a2'; c.stroke(); c.clip();
    c.fillStyle = 'rgba(195, 48, 58, .5)';
    for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(x + 8 + (i % 9) * 15 + (Math.floor(i / 9) % 2) * 7, y + 8 + Math.floor(i / 9) * 14, 2, 0, TAU); c.fill(); }
    c.restore();
  }
  const scrap = (x, y, r, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); [[-1, -.7], [-.2, -1], [.9, -.6], [1, .3], [.4, 1], [-.6, .8], [-1.1, .1]].forEach(([u, v]) => c.lineTo(u * r, v * r)); c.closePath(); c.fillStyle = PAPER; c.strokeStyle = '#b98f58'; c.lineWidth = 1.4; c.fill(); c.stroke(); dot(-r * .3, 0, 1.8, 'rgba(195, 48, 58, .6)'); dot(r * .4, -r * .1, 1.8, 'rgba(195, 48, 58, .6)'); c.restore(); };
  const arrow = (x, y, dx, dy, on = 1) => { c.globalAlpha = on; path([{ x, y }, { x: x + dx, y: y + dy }], 2.6, RED); const a = Math.atan2(dy, dx); path([-0.6, 0, 0.6].map((d, i) => (i === 1 ? { x: x + dx, y: y + dy } : { x: x + dx - Math.cos(a + d) * 8, y: y + dy - Math.sin(a + d) * 8 })), 2.6, RED); c.globalAlpha = 1; };

  // ---- the little scenes: [how long, how it looks at t seconds, a good moment for a still picture] ----
  const S = 27;
  const SCENES = {
    shake: [3.6, (t) => {
      buddy(58, 58, 25, { look: 1 });
      const k = span(t, 0.5, 0.95) * (1 - span(t, 3.1, 3.5)), on = clamp((t - 1.15) * 5) * clamp((3 - t) * 5);
      hand(165 + Math.sin((t - 1.15) * TAU * 2.1) * 17 * on, 100, S, 'open', 'fist', k);
      if (on > 0) { arrow(128, 66, -14, 0, on); arrow(204, 66, 14, 0, on); }
    }, 1.45],
    point: [3.4, (t) => {
      buddy(40, 58, 23, { look: 1 });
      sheet(86, 8, 142, 70);
      const k = span(t, 0, 0.5), d = span(t, 0.8, 2.6), x = 205 - d * 96, y = (q) => 34 + Math.sin(q * 0.16) * 5;
      if (d > 0) { const l = []; for (let q = 205; q >= x; q -= 4) l.push({ x: q, y: y(q) + ((q / 4) % 2 ? 2 : -2) }); path(l, 9, '#fff'); path(l, 5, '#5a3a28'); }
      const o = shape('point', S);
      hand(x - (o[8].x), y(x) - (o[8].y), S, 'fist', 'point', k);
    }, 1.8],
    pinch: [3.2, (t) => {
      buddy(40, 58, 23, { look: 1 });
      sheet(86, 8, 100, 66);
      const k = span(t, 0.4, 0.8) * (1 - span(t, 2.6, 2.9)), d = span(t, 1, 2);
      if (d > 0) { c.save(); c.translate(150, 40); c.beginPath(); [[-15, -9], [-2, -15], [14, -8], [15, 6], [5, 15], [-10, 12]].forEach(([u, v]) => c.lineTo(u, v)); c.closePath(); c.fillStyle = '#5a3a28'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.restore(); }
      const o = shape('pinch', S), px = (o[4].x + o[8].x) / 2, py = (o[4].y + o[8].y) / 2;
      if (k > 0.5 && d > 0) scrap(150 + d * 44, 38 + d * 16, 13, d * 0.5);
      hand(150 + d * 44 - px, 40 + d * 16 - py, S, 'open', 'pinch', k);
    }, 1.7],
    sticker: [3.4, (t) => {
      const d = span(t, 1.1, 2.1), k = span(t, 0.4, 0.8) * (1 - span(t, 2.4, 2.7)), fall = clamp((t - 2.45) / 0.7);
      buddy(40, 58, 23, { look: 1 });
      sheet(100, 8, 90, 66);
      const o = shape('pinch', S), px = (o[4].x + o[8].x) / 2, py = (o[4].y + o[8].y) / 2, x = 146 + d * 42, y = 38 + d * 8;
      star(x - 3 - fall * 14, y + fall * fall * 110, 11);
      hand(x - px, y - py + 3, S, 'open', 'pinch', k);
    }, 1.8],
    bunch: [3.4, (t) => {
      buddy(40, 58, 23, { look: 1 });
      sheet(86, 8, 142, 66);
      const k = span(t, 0.4, 0.95) * (1 - span(t, 2.3, 2.6)), fall = clamp((t - 2.45) / 0.7);
      hand(168, 104, S, 'open', 'bunch', k);
      if (k > 0.8 || fall > 0) { const y = 48 + fall * fall * 100, x = 168 - fall * 30; dot(x, y, 12, PAPER, '#b98f58'); path([{ x: x - 6, y: y - 3 }, { x: x - 1, y: y + 2 }, { x: x + 5, y: y - 4 }], 1.3, '#b98f58'); }
    }, 1.6],
    bow: [3.2, (t) => {
      buddy(40, 58, 23, { look: 1 });
      const d = span(t, 1, 2), k = span(t, 0.3, 0.7) * (1 - span(t, 2.6, 2.9)), x = 160, y = 48 + d * 30, open = 1 - d;
      path([{ x: 90, y: 24 }, { x: 226, y: 24 }], 11, '#d8606a');
      path([{ x: 148, y: 24 }, { x: 138, y: 52 }], 7, RED); path([{ x: 152, y: 24 }, { x, y }], 7, RED);
      c.fillStyle = RED; c.strokeStyle = '#7a1219'; c.lineWidth = 1.6;
      for (const q of [-1, 1]) { c.beginPath(); c.ellipse(150 + q * 17 * open, 22, 16 * open + 1, 11 * open + 1, q * 0.3, 0, TAU); c.fill(); c.stroke(); }
      dot(150, 24, 6, '#a92630');
      const o = shape('pinch', S);
      hand(x - ((o[4].x + o[8].x) / 2), y - ((o[4].y + o[8].y) / 2), S, 'open', 'pinch', k);
      arrow(214, 54, 0, 24, clamp((t - 0.9) * 4) * clamp((2.3 - t) * 4));
    }, 1.5],
    pop: [3.2, (t) => {
      buddy(40, 58, 23, { look: 1 });
      const n = Math.floor(clamp(t / 2.8) * 4), q = (t / 0.7) % 1, dip = Math.sin(clamp(q) * Math.PI) * 9;
      for (let i = 0; i < 10; i++) { const x = 100 + (i % 5) * 27, y = 20 + Math.floor(i / 5) * 26, gone = i < 5 && i < n; dot(x, y, 11, gone ? 'rgba(150, 175, 190, .25)' : 'rgba(205, 228, 240, .9)', '#8fb0c2', 1.4); if (!gone) dot(x - 3, y - 4, 2.6, '#fff'); else path([{ x: x - 5, y: y - 2 }, { x: x + 1, y: y + 3 }, { x: x + 5, y: y - 3 }], 1.2, '#8fb0c2'); }
      const o = shape('point', S), x = 100 + Math.min(n, 3) * 27;
      hand(x - (o[8].x), 34 - dip - (o[8].y), S, 'point');
    }, 1.05],
    blow: [2.6, (t) => {
      const b = span(t, 0.4, 0.8) * (1 - span(t, 2.1, 2.4));
      buddy(76, 60, 32, { look: 1, mouth: b > 0.4 ? 'pucker' : 'smile' });
      for (let i = 0; i < 3 && b > 0.4; i++) { const q = (t * 1.3 + i / 3) % 1, l = []; for (let j = 0; j < 8; j++) l.push({ x: 104 + q * 44 + j * 4, y: 74 + (i - 1) * 13 * (0.4 + q) + Math.sin(j + t * 6) * 2 }); c.globalAlpha = Math.sin(q * Math.PI); path(l, 2.4, '#8fb0c2'); c.globalAlpha = 1; }
      const f = clamp((t - 0.9) / 1.3);
      c.globalAlpha = 1 - f; scrap(178 + f * 40, 58 - f * 26, 17, f * 2); scrap(196 + f * 34, 92 - f * 10, 12, -f * 2); c.globalAlpha = 1;
    }, 1.2],
    rip: [3.2, (t) => {
      const k = span(t, 0.3, 0.7) * (1 - span(t, 2.6, 2.9)), d = span(t, 1, 1.8) * 48;
      if (d > 2) buddy(120, 60, 23);
      sheet(48 - d * 0.7, 6, 72 - d * 0.3, 90); sheet(120 + d, 6, 72 - d * 0.3, 90);
      const o = shape('pinch', S * 0.9), px = (o[4].x + o[8].x) / 2, py = (o[4].y + o[8].y) / 2;
      hand(108 - d + px, 52 - py, S * 0.9, 'open', 'pinch', k, { flip: true });
      hand(132 + d - px, 52 - py, S * 0.9, 'open', 'pinch', k);
    }, 1.5],
  };

  return {
    demos: Object.keys(SCENES),
    get shown() { return now; },
    hide() { if (now) { now = ''; host.hidden = true; } },
    /** draws one frame of a scene, at ms on the app's clock */
    draw(demo, ms, saw) {
      if (demo !== now) { now = demo; from = ms; host.hidden = false; }
      const [len, scene, best] = SCENES[demo];
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, CW, CH);
      scene(still.matches ? best : ((ms - from) / 1000) % len);
      const words = coachTip(demo, saw);
      if (tip.textContent !== words) tip.textContent = words;
    },
  };
}
