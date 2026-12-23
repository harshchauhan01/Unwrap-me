// Falling snow, drawn onto the stage. Some of it settles on your head and shoulders; shaking your head, a hand
// brushing past or blowing takes it off again. Head positions are kept in face widths, so they move with you.

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const COUNT = 150, MOST = 170, BIN = 0.05;

function sprite(kind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'); c.translate(32, 32);
  if (kind === 'star') { // a little six-armed one
    c.lineCap = 'round'; c.shadowColor = 'rgba(70, 95, 130, .55)'; c.shadowBlur = 4; c.strokeStyle = '#fff'; c.lineWidth = 3.4;
    for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * TAU) / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24); c.moveTo(0, -14); c.lineTo(-7, -21); c.moveTo(0, -14); c.lineTo(7, -21); c.stroke(); c.restore(); }
  } else {
    let g = c.createRadialGradient(0, 3, 8, 0, 3, 30); g.addColorStop(0, 'rgba(80, 105, 140, .4)'); g.addColorStop(1, 'rgba(80, 105, 140, 0)'); // (a hint of shade, so it shows on a pale wall)
    c.fillStyle = g; c.fillRect(-32, -32, 64, 64);
    g = c.createRadialGradient(-3, -4, 0, 0, 0, 23); g.addColorStop(0, '#fff'); g.addColorStop(0.62, 'rgba(255, 255, 255, .97)'); g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.fill();
  }
  return cv;
}

export class Snow {
  constructor() { this.on = false; this.flakes = []; this.settled = []; this.piles = new Map(); this.head = null; this.speed = 0; this.nose = null; this.gust = 0; this.fade = 0; }
  toggle(on) { this.on = on; if (!on) this.settled = []; }
  clear() { this.flakes = []; this.settled = []; this.head = null; this.fade = 0; }
  get count() { return this.settled.length; }

  // where snow lands, in face widths from between the eyes (up is minus); null = nothing there
  static surface(u) {
    const a = Math.abs(u);
    if (a < 0.56) return { on: 'head', v: -0.74 * Math.sqrt(1 - (a / 0.66) ** 2) };
    if (a > 0.66 && a < 1.45) return { on: 'body', v: 1.0 + (a - 0.5) * 0.4 };
    return null;
  }
  // from a spot on you to the stage
  at(on, u, v) {
    const h = this.head, p = on === 'head' ? h : h.body, cs = on === 'head' ? Math.cos(h.roll) : 1, sn = on === 'head' ? Math.sin(h.roll) : 0;
    return { x: p.x + (u * cs - v * sn) * h.w, y: p.y + (u * sn + v * cs) * h.w };
  }

  update(dt, now, { W, H, K, face, hands = [], blow = 0, blowAt = null, bareHead = true }) {
    this.fade = clamp(this.fade + (this.on ? dt : -dt) * 1.2, 0, 1);
    if (!this.fade) { this.clear(); return; }
    // where you are
    const seen = face?.nose && now - face.at < 700;
    if (!seen) { if (!face || now - face.at > 2500) { this.head = null; this.settled = []; } }
    else {
      const x = (face.eyeA.x + face.eyeB.x) / 2, y = (face.eyeA.y + face.eyeB.y) / 2;
      if (!this.head) this.head = { x, y, w: face.w, roll: face.roll, body: { x, y } };
      const h = this.head;
      h.x += (x - h.x) * 0.5; h.y += (y - h.y) * 0.5; h.w += (face.w - h.w) * 0.2; h.roll += (face.roll - h.roll) * 0.4;
      h.body.x += (x - h.body.x) * Math.min(1, dt * 3); h.body.y += (y - h.body.y) * Math.min(1, dt * 3); // (shoulders follow slower)
      // how fast your nose moves (face widths a second): shaking your head is far above just moving
      if (this.nose && face.at !== this.nose.at) {
        const v = Math.hypot(face.nose.x - this.nose.x, face.nose.y - this.nose.y) / face.w / Math.max(0.016, (face.at - this.nose.at) / 1000);
        this.speed += (v - this.speed) * 0.35;
      }
      if (!this.nose || face.at !== this.nose.at) this.nose = { x: face.nose.x, y: face.nose.y, at: face.at };
    }
    const shaking = this.speed > 2.2;

    if (this.on) while (this.flakes.length < COUNT) this.flakes.push(this.fresh(W, H, K, true));
    this.gust = Math.sin(now / 3100) * 26 + Math.sin(now / 1300) * 12;
    for (let i = this.flakes.length - 1; i >= 0; i--) {
      const f = this.flakes[i];
      f.t += dt;
      const calm = Math.min(1, dt * 1.6);
      f.vx += ((this.gust * f.z + Math.sin(f.t * f.wave + f.phase) * 24) * K - f.vx) * calm;
      f.vy += (f.fall - f.vy) * calm;
      if (blow > 0.05 && blowAt) { const dx = f.x - blowAt.x, dy = f.y - blowAt.y, d = Math.hypot(dx, dy) || 1, R = 760 * K; if (d < R) { const p = (1 - d / R) * blow * dt * 3200 * K; f.vx += (dx / d) * p; f.vy += (dy / d) * p; } }
      for (const h of hands) { const dx = f.x - h.c.x, dy = f.y - h.c.y, d = Math.hypot(dx, dy) || 1, R = h.s * 1.5; if (d < R) { const p = (1 - d / R) * dt * 2400 * K; f.vx += (dx / d) * p; f.vy += (dy / d) * p; } }
      const y0 = f.y;
      f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.spin * dt;
      if (f.x < -30 * K) f.x = W + 25 * K; else if (f.x > W + 30 * K) f.x = -25 * K;
      if (this.on && this.head && !shaking && f.lands && f.vy > 0 && this.land(f, y0, now, bareHead)) { this.flakes[i] = this.fresh(W, H, K); continue; }
      if (f.y > H + 30 * K) { if (this.on && this.flakes.length <= COUNT) this.flakes[i] = this.fresh(W, H, K); else this.flakes.splice(i, 1); }
    }
    // what's on you comes off when you shake, blow, or brush it
    this.piles.clear();
    this.settled = this.settled.filter((s) => {
      if (!this.head) return false;
      const p = this.at(s.on, s.u, s.v);
      const brushed = hands.some((h) => Math.hypot(p.x - h.c.x, p.y - h.c.y) < h.s * 0.9);
      const off = brushed || (s.on === 'head' && !bareHead) || (shaking && Math.random() < dt * (s.on === 'head' ? 9 : 4)) || (blow > 0.25 && Math.random() < dt * 2.2 * blow);
      if (off) {
        const away = Math.sign(s.u || 1);
        this.flakes.push({ ...this.fresh(W, H, K), x: p.x, y: p.y, vx: away * rnd(60, 320) * K, vy: rnd(-260, -40) * K, r: s.r * this.head.w, lands: false, kind: 'soft' });
        return false;
      }
      if (now - s.at > s.life) return false; // it melts in the end
      const b = `${s.on}${Math.round(s.u / BIN)}`;
      this.piles.set(b, (this.piles.get(b) || 0) + 1);
      return true;
    });
  }
  fresh(W, H, K, first = false) {
    const z = rnd(0.45, 1.15);
    return { x: rnd(0, W), y: first ? rnd(-H, 0) : rnd(-90, -20) * K, vx: 0, vy: 150 * z * K, fall: rnd(120, 190) * z * K, z, r: rnd(7, 12) * z * K, t: 0, wave: rnd(0.8, 2.2), phase: rnd(0, TAU), rot: rnd(0, TAU), spin: rnd(-1, 1), kind: z > 0.85 && Math.random() < 0.3 ? 'star' : 'soft', lands: Math.random() < 0.55 };
  }
  land(f, y0, now, bareHead) {
    if (this.settled.length >= MOST) return false;
    const h = this.head;
    for (const on of ['head', 'body']) {
      const p = on === 'head' ? h : h.body, u = (f.x - p.x) / h.w, s = Snow.surface(u);
      if (s?.on !== on || (on === 'head' && !bareHead)) continue;
      const n = this.piles.get(`${on}${Math.round(u / BIN)}`) || 0;
      if (n > 5) continue;
      const v = s.v - n * 0.022 + rnd(0, 0.035), q = this.at(on, u, v);
      if (y0 <= q.y && f.y > q.y) { this.settled.push({ on, u, v, r: rnd(0.034, 0.055), at: now, life: rnd(30000, 55000) }); return true; }
    }
    return false;
  }
  draw(c, now) {
    if (!this.fade) return;
    this.art ||= { soft: sprite('soft'), star: sprite('star') };
    c.save();
    if (this.head) for (const s of this.settled) {
      const p = this.at(s.on, s.u, s.v), r = s.r * this.head.w * 1.4, left = s.life - (now - s.at);
      c.globalAlpha = this.fade * clamp(left / 3000, 0, 1) * clamp((now - s.at) / 120, 0.4, 1);
      c.drawImage(this.art.soft, p.x - r, p.y - r, r * 2, r * 2);
    }
    for (const f of this.flakes) {
      const r = f.r * 1.4;
      c.globalAlpha = this.fade * clamp(0.5 + f.z * 0.5, 0, 1);
      if (f.kind === 'star') { c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.drawImage(this.art.star, -r, -r, r * 2, r * 2); c.restore(); }
      else c.drawImage(this.art.soft, f.x - r, f.y - r, r * 2, r * 2);
    }
    c.restore();
  }
}
