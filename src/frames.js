// Christmas borders for the photo card. The card's own size stays the same: a frame changes its paper and ink,
// draws around the photo, and says merry christmas instead of "you're my present".
import { holly } from './filters.js';

export const FRAMES = [
  { id: 'plain', name: 'plain', paper: '#fbf6ec', ink: '#2a1c14', accent: '#c3303a' },
  { id: 'holly', name: 'holly', paper: '#fbf6ec', ink: '#2a1c14', accent: '#a8232e' },
  { id: 'candy', name: 'candy cane', paper: '#fffaf1', ink: '#2a1c14', accent: '#c3303a' },
  { id: 'lights', name: 'fairy lights', paper: '#214a35', ink: '#fdf6e6', accent: '#f4cf78' },
  { id: 'night', name: 'snowy night', paper: '#1d2b4a', ink: '#f4f1e8', accent: '#f0d48a' },
];
export const frameOf = (id) => FRAMES.find((f) => f.id === id) ?? FRAMES[0];
export const greeting = () => `merry christmas ${new Date().getFullYear()}`;

const TAU = Math.PI * 2;
function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function star(c, x, y, r, color) {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 - Math.PI / 2, q = i % 2 ? r * 0.28 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}

/** What goes under the photo: the sky and the hills of the snowy night. */
export function frameBack(c, id, { cw, chh }) {
  if (id !== 'night') return;
  const g = c.createLinearGradient(0, 0, 0, chh); g.addColorStop(0, '#14203c'); g.addColorStop(1, '#34476f');
  c.fillStyle = g; c.fillRect(0, 0, cw, chh);
  const rnd = seeded(41);
  for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255, 255, 255, ${0.3 + rnd() * 0.6})`; c.beginPath(); c.arc(rnd() * cw, rnd() * chh, 1 + rnd() * 3, 0, TAU); c.fill(); }
}

/** What goes over it. photo: { x, y, w, h } of the white mount. */
export function frameFront(c, id, { cw, chh, photo }) {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  if (id === 'candy') {
    const b = 30;
    c.beginPath(); c.rect(0, 0, cw, chh); c.rect(b, b, cw - b * 2, chh - b * 2); c.clip('evenodd');
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, cw, chh);
    c.strokeStyle = '#c62834'; c.lineCap = 'butt';
    for (let i = -chh; i < cw + chh; i += 50) { c.lineWidth = 19; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + chh, chh); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(i + 21, 0); c.lineTo(i + 21 + chh, chh); c.stroke(); }
    c.strokeStyle = 'rgba(80, 20, 15, .22)'; c.lineWidth = 3; c.strokeRect(b, b, cw - b * 2, chh - b * 2);
  } else if (id === 'holly') {
    c.strokeStyle = '#2d6b42'; c.lineWidth = 5; c.strokeRect(17, 17, cw - 34, chh - 34);
    c.strokeStyle = '#c3303a'; c.lineWidth = 2; c.strokeRect(27, 27, cw - 54, chh - 54);
    const r = 46;
    for (const [x, y, a] of [[44, 44, -0.75], [cw - 44, 44, 0.75], [44, chh - 44, 0.75], [cw - 44, chh - 44, -0.75]]) holly(c, x, y, r, a);
  } else if (id === 'lights') {
    // a wire looping all the way round, with a bulb on each dip
    const m = 26, bulbs = [], n = Math.round(cw / 74), k = Math.round(chh / 74);
    const side = (x0, y0, x1, y1, count, nx, ny) => { for (let i = 0; i < count; i++) { const at = (t) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t }), a = at(i / count), b = at((i + 1) / count), q = at((i + 0.5) / count); c.moveTo(a.x, a.y); c.quadraticCurveTo(q.x + nx * 22, q.y + ny * 22, b.x, b.y); bulbs.push({ x: q.x + nx * 13, y: q.y + ny * 13, a: Math.atan2(ny, nx) - Math.PI / 2 }); } };
    c.beginPath();
    side(m, 16, cw - m, 16, n, 0, 1); side(cw - 16, m, cw - 16, chh - m, k, -1, 0); side(cw - m, chh - 16, m, chh - 16, n, 0, -1); side(16, chh - m, 16, m, k, 1, 0);
    c.strokeStyle = '#0d2418'; c.lineWidth = 4; c.stroke();
    bulbs.forEach((p, i) => {
      const col = ['#ffcf5c', '#ff6b61', '#7fd0ff', '#8be28f'][i % 4];
      const g = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34); g.addColorStop(0, `${col}aa`); g.addColorStop(1, `${col}00`);
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 34, 0, TAU); c.fill();
      c.save(); c.translate(p.x, p.y); c.rotate(p.a);
      c.fillStyle = '#0d2418'; c.fillRect(-5, -4, 10, 9);
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 14, 8, 12, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255, 255, 255, .75)'; c.beginPath(); c.ellipse(-3, 11, 2, 4, 0, 0, TAU); c.fill();
      c.restore();
    });
  } else if (id === 'night') {
    // snow lying on top of the photo, and hills with little trees in the corners
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(10, 20, 45, .35)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    const rnd = seeded(9), y = photo.y + 5;
    c.beginPath(); c.moveTo(photo.x - 9, y + 6);
    for (let x = photo.x - 9; x < photo.x + photo.w + 9;) { const w = Math.min(34 + rnd() * 50, photo.x + photo.w + 9 - x); c.quadraticCurveTo(x + w / 2, y - 26 - rnd() * 14, x + w, y); x += Math.max(w, 1); }
    for (let x = photo.x + photo.w + 9; x > photo.x - 9;) { const w = Math.min(26 + rnd() * 46, x - photo.x + 9); c.quadraticCurveTo(x - w / 2, y + 12 + rnd() * 20, x - w, y + 4); x -= Math.max(w, 1); }
    c.closePath(); c.fill();
    c.shadowColor = 'transparent';
    const tree = (x, base, s) => { for (let i = 0; i < 3; i++) { const w = s * (0.52 - i * 0.12), top = base - s * (0.62 + i * 0.3); c.fillStyle = '#2f6a50'; c.beginPath(); c.moveTo(x - w, base - s * (0.1 + i * 0.3)); c.lineTo(x, top); c.lineTo(x + w, base - s * (0.1 + i * 0.3)); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * 0.42, top + s * 0.22); c.lineTo(x, top); c.lineTo(x + w * 0.42, top + s * 0.22); c.quadraticCurveTo(x, top + s * 0.12, x - w * 0.42, top + s * 0.22); c.fill(); } };
    const b = chh - 12; tree(44, b, 78); tree(94, b + 8, 52); tree(cw - 46, b, 84); tree(cw - 100, b + 8, 54);
    c.fillStyle = '#f7f9fd'; c.beginPath(); c.moveTo(0, chh); c.lineTo(0, chh - 34); c.quadraticCurveTo(cw * 0.18, chh - 38, cw * 0.36, chh - 6); c.lineTo(cw * 0.36, chh); c.moveTo(cw, chh); c.lineTo(cw, chh - 36); c.quadraticCurveTo(cw * 0.82, chh - 38, cw * 0.64, chh - 6); c.lineTo(cw * 0.64, chh); c.fill();
    star(c, 36, 40, 20, '#f6dc94'); star(c, cw - 34, 62, 13, '#f6dc94');
  }
  c.restore();
}

/** A small card with that frame, for its button. */
export function frameThumb(id) {
  const cw = 756, chh = 1100, s = 0.115, f = frameOf(id), cv = document.createElement('canvas');
  cv.width = Math.round(cw * s); cv.height = Math.round(chh * s);
  const c = cv.getContext('2d'); c.scale(s, s);
  c.fillStyle = f.paper; c.fillRect(0, 0, cw, chh);
  const photo = { x: 46, y: 46, w: cw - 92, h: chh - 92 - 190 };
  frameBack(c, id, { cw, chh });
  c.fillStyle = '#fff'; c.fillRect(photo.x, photo.y, photo.w, photo.h);
  c.fillStyle = '#e3cdb0'; c.fillRect(photo.x + 12, photo.y + 12, photo.w - 24, photo.h - 24);
  c.fillStyle = f.accent; c.fillRect(cw * 0.26, chh - 130, cw * 0.48, 20);
  frameFront(c, id, { cw, chh, photo });
  return cv;
}
