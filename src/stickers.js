// The sticker on each paper ("do not open till the 25th"). Pinch it to peel it off; let go and it falls away.
// It never lands on you: only the puffy stickers you pick yourself do (see puffy.js).
import { drawSticker } from './paper.js';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);

export function stickerSprite(spec, R) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil(R * 2.4);
  drawSticker(cv.getContext('2d'), spec, cv.width / 2, cv.height / 2, R, 0);
  return { canvas: cv, R };
}

export class Stickers {
  constructor() {
    this.onPaper = null; // { sprite, x, y, rot, pop }
    this.held = new Map(); // hand id -> sticker
    this.loose = []; // falling off
  }
  resize(W, H) {
    this.W = W;
    this.H = H;
    this.k = Math.min(W, H) / 1080;
    this.onPaper = null;
    this.held.clear();
    this.loose = [];
  }

  // a new paper: its sticker, stuck on at (x, y)
  setPaper(sprite, x, y, rot = -0.2, popIn = false) {
    this.onPaper = { sprite, x, y, rot, pop: popIn ? 0 : 1 };
  }

  // pinch here: peel the sticker off the paper
  grab(id, x, y) {
    const p = this.onPaper;
    if (!p || Math.hypot(x - p.x, y - p.y) >= p.sprite.R * 1.15) return false;
    this.onPaper = null;
    this.held.set(id, { sprite: p.sprite, x: p.x, y: p.y, rot: p.rot, ox: p.x - x, oy: p.y - y, peel: 0 });
    return true;
  }
  move(id, x, y, dt) {
    const s = this.held.get(id);
    if (!s) return;
    s.ox *= Math.exp(-dt * 4); // it slides round to hang from your fingertips
    s.oy += (s.sprite.R * 0.7 - s.oy) * Math.min(1, dt * 4);
    s.x += (x + s.ox - s.x) * Math.min(1, dt * 20);
    s.y += (y + s.oy - s.y) * Math.min(1, dt * 20);
    s.peel = Math.min(1, s.peel + dt * 5);
  }
  // let go: it falls
  release(id) {
    const s = this.held.get(id);
    if (!s) return false;
    this.held.delete(id);
    this.loose.push({ sprite: s.sprite, x: s.x, y: s.y, rot: s.rot, r: s.sprite.R, vx: rnd(-150, 150) * this.k, vy: -200 * this.k, vr: rnd(-4, 4) });
    return true;
  }
  // the paper under it got torn away (or ripped open): it falls with it
  fallFromPaper() {
    const p = this.onPaper;
    if (!p) return;
    this.onPaper = null;
    this.loose.push({ sprite: p.sprite, x: p.x, y: p.y, rot: p.rot, r: p.sprite.R, vx: rnd(-120, 120) * this.k, vy: -120 * this.k, vr: rnd(-3, 3) });
  }

  update(dt, paperAt) {
    const p = this.onPaper;
    if (p) {
      p.pop = Math.min(1, p.pop + dt * 3);
      if (paperAt(p.x, p.y) < 0.3) this.fallFromPaper();
    }
    const g = 1800 * this.k;
    for (const l of this.loose) { l.vy += g * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt; }
    this.loose = this.loose.filter((l) => l.y < this.H + l.r * 2);
  }

  drawOne(c, sprite, x, y, rot, scale, { lift = 0, curl = 0 } = {}) {
    const cv = sprite.canvas;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(scale, scale * (1 - curl * 0.18));
    if (lift) {
      c.shadowColor = 'rgba(30,15,5,0.35)';
      c.shadowBlur = 16 * lift * this.k;
      c.shadowOffsetY = 12 * lift * this.k;
    }
    c.drawImage(cv, -cv.width / 2, -cv.height / 2);
    c.restore();
  }

  // the one still stuck on the paper (drawn under the ribbon)
  drawPaper(c) {
    const p = this.onPaper;
    if (!p) return;
    const t = p.pop, s = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.25 - (1 - t) * 0.6 : 1;
    if (s > 0.02) this.drawOne(c, p.sprite, p.x, p.y, p.rot, s);
  }

  // the ones in your fingers, and falling (drawn on top)
  drawTop(c) {
    for (const l of this.loose) this.drawOne(c, l.sprite, l.x, l.y, l.rot, l.r / l.sprite.R, { lift: 0.4 });
    for (const s of this.held.values()) this.drawOne(c, s.sprite, s.x, s.y, s.rot + Math.sin(s.peel * 3) * 0.05, 1.06, { lift: 1, curl: s.peel });
  }
}
