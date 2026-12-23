// Between "see the bill" and the bill: Santa has nodded off over it. A line about that, then his office; the camera backs
// out through the glass in his door; you knock; the third knock wakes him; he types the bill up and hands it over.
// Every frame is worked out from the time and the knocks, so it can be stopped anywhere: window.__nap.seek(5, []) (dev).
// The words are in shop-config.js (nap), the pictures in santa-art.js, the styles in santa.css.
import { F } from './fonts.js';
import { seeded } from './film-art.js';
import { OFFICE, DOOR, GLASS, glassPath, officeSheet, deskSheet, laptop, santaBody, santaArms, santaHead, wallSheet, doorSheet, frostSheet, mitten, lamps } from './santa-art.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const part = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const outBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

const T = { iris: 3.8, open: 5, back: 7.8, door: 10.1 };            // from the start
const W8 = { in: 0.95, inside: 2.05, type: 2.6, typed: 4.3, print: 4.1, printed: 5.2, give: 5.45, end: 6.3 }; // from when he wakes
const KNOCKS = 3, WAKES = 0.45;

/** Plays it over everything; resolves when it's time for the bill (or it's been skipped). */
export function santaNap({ words, sound = null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  return new Promise((resolve) => {
    let W = 0, H = 0, R = 1, art = null, cam = null, t = 0, last = 0, raf = 0, over = false, frozen = false, slow = 0, heard = 0, hint = '';
    let knocks = []; // when, and where: { t, x, y }

    const el = document.createElement('section');
    el.id = 'nap';
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', words.title);
    el.innerHTML = '<canvas aria-hidden="true"></canvas><p class="nap-say"></p><div class="nap-foot" hidden><p class="nap-hint" aria-live="polite"></p><button class="b nap-knock" type="button" data-tape="gingham"><span class="word"></span></button></div><button class="nap-skip" type="button"></button>';
    const cv = el.querySelector('canvas'), c = cv.getContext('2d', { alpha: false }), say = el.querySelector('.nap-say'), foot = el.querySelector('.nap-foot'), hintEl = el.querySelector('.nap-hint'), knockBtn = el.querySelector('.nap-knock');
    el.querySelector('.nap-skip').textContent = words.skip;
    knockBtn.querySelector('.word').textContent = words.knock;
    say.setAttribute('aria-label', words.say);
    let n = 0;
    say.innerHTML = words.say.split('\n').map((line) => `<span aria-hidden="true">${line.split(' ').map(() => `<i style="--i:${n++}"></i>`).join(' ')}</span>`).join('');
    words.say.split(/\s/).forEach((w, i) => { say.querySelectorAll('i')[i].textContent = w; });
    document.body.append(el);
    el.focus({ preventScroll: true });

    const woke = () => (knocks.length >= KNOCKS ? knocks[KNOCKS - 1].t + WAKES : Infinity);

    // ---- the set ----
    function build() {
      W = innerWidth; H = innerHeight;
      R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (W * H)));
      cv.width = Math.round(W * R); cv.height = Math.round(H * R);
      const tall = H > W, out = tall ? Math.min(W / 590, (H - 60) / 1190) : H / 1060; // the door and its sign, seen from outside
      const inside = 1.3 * Math.max(W / GLASS.w, H / (GLASS.h * 0.62));      // …and so near that its glass is all you see
      const near = Math.max(Math.min(W / 630, H / 690), W / (OFFICE.w - 60), H / (OFFICE.h - 60)); // the office from inside it
      cam = { out, inside, near, far: out * 0.56, tall, y: tall ? Math.max(12, (H - 70 - out * 1190) / 2) + out * 416 : out * 388, low: tall ? 64 : 28 };
      if (!art) { const q = Math.min(2, devicePixelRatio || 1); art = { office: officeSheet(clamp(near * R, 0.6, 1.4)), desk: deskSheet(clamp(near * R, 0.8, 2)), wall: wallSheet(clamp(out * R, 0.5, 1.1)), door: doorSheet(clamp(out * R * 1.5, 0.7, 1.8)), frost: frostSheet(q), ...lamps() }; }
    }

    // ---- where the camera is: 0 in the office, 1 outside the door ----
    const place = () => {
      const w = woke(), b = part(t, T.back, T.door), i = part(t - w, W8.in, W8.inside); // (t - w is -Infinity while he's asleep)
      return calm ? (t >= T.back && t < w + W8.in ? 1 : 0) : inOut(b) * (1 - inOut(i));
    };

    // ---- how Santa is ----
    function mood() {
      const w = woke(), a = t - w, m = { up: 0, eye: 0, peek: 0, wide: 0, jump: 0, smile: 0, mouth: 0.35, tilt: -0.17, dx: 0, breath: 0, look: [0, 0], tail: [0, 0], bubble: 0, glow: 1 };
      const snore = Math.sin(t * 1.9);
      let stir = 0;
      for (const [i, k] of knocks.entries()) {
        const q = t - k.t; if (q < 0 || i >= KNOCKS - 1) continue;
        if (i === 0) { stir = Math.max(stir, hump(q, 0.1, 1)); m.tilt += 0.13 * hump(q, 0.1, 0.9); m.dx += Math.sin(q * 34) * 3 * hump(q, 0.1, 0.5); }
        else { const s = smooth(part(q, 0.15, 0.5)) * (1 - smooth(part(q, 1.7, 2.3))); stir = Math.max(stir, s); m.up = 0.42 * s; m.peek = 0.62 * s; m.tilt += 0.1 * s; m.mouth = mix(m.mouth, 0.3 + 0.3 * Math.sin(q * 13), s); m.look = [4 * s, 1]; }
      }
      m.breath = snore * (1 - stir); m.mouth = mix(0.25 + 0.4 * (0.5 + 0.5 * snore), m.mouth, stir);
      m.bubble = stir > 0.02 ? 0 : 4 + 15 * (0.5 + 0.5 * snore) ** 1.4;
      m.left = [[-126, 118], [16, 116]]; m.right = [[128, 112], [-18, 98]];
      if (a > 0) { // up!
        const up = outBack(part(a, 0, 0.42)), ease = smooth(part(a, 1.9, 2.5)), type = smooth(part(a, W8.type - 0.25, W8.type)) * (1 - smooth(part(a, W8.typed, W8.typed + 0.3))), done = smooth(part(a, W8.typed + 0.1, W8.typed + 0.5));
        m.up = mix(m.up, 1, up); m.jump = hump(a, 0, 0.5) + hump(a, 0.5, 0.72) * 0.25; m.eye = part(a, 0, 0.1); m.peek = 0; m.wide = 1 - ease; m.tilt = mix(m.tilt, 0, clamp(up)) + Math.sin(a * 15) * 0.05 * Math.exp(-a * 1.4) + type * Math.sin(a * 21) * 0.02;
        m.mouth = mix(0.9, 0.15, ease); m.bubble = 0; m.breath = 0; m.smile = done;
        m.look = [mix(mix(0, 5, type), 0, done), mix(3 * type, 0, done)];
        m.dx = type * 9; m.tail = [Math.sin(a * 11) * 12 * Math.exp(-a * 2), -118 * m.jump - 10 * type * Math.abs(Math.sin(a * 21))];
        const up2 = 1 - smooth(part(a, 1.7, 2.3)), key = (s) => Math.sin(a * 34 + s) * 9 * type;
        const L = [mix(-58, 82, type), 116 + key(0)], L0 = [-134, -46 + Math.sin(a * 26) * 7], G = smooth(part(a, W8.typed + 0.2, W8.give));
        m.left = [[mix(-128, mix(-150, -122, type), up), mix(118, mix(38, 122, 1 - up2), up)], [mix(mix(16, L[0], up), L0[0], up * up2), mix(mix(116, L[1], up), L0[1], up * up2)]];
        m.right = [[mix(128, 146, up), mix(112, mix(38, 92, 1 - up2), up)], [mix(mix(-18, mix(64, 132, type), up), 134, up * up2), mix(mix(98, 112 + key(2), up), -50 + Math.sin(a * 26 + 2) * 7, up * up2)]];
        // …and there you go
        m.left = [m.left[0], [mix(m.left[1][0], -178, G), mix(m.left[1][1], 66, G)]];
      } else m.tail = [Math.sin(t * 1.9 - 0.6) * 3, Math.sin(t * 1.9 - 0.6) * 2];
      return m;
    }

    const glow = (img, x, y, r, a) => { if (a <= 0.004) return; c.globalAlpha = Math.min(1, a); c.drawImage(img, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
    const blink = (l, k) => { c.globalCompositeOperation = 'lighter'; for (const [x, y, b, ph, z = 1] of l) glow(art.bulbs[b], x, y, 26 * k * z, 0.5 + 0.36 * Math.sin(t * 1.7 + ph * 3)); c.globalCompositeOperation = 'source-over'; };

    // ---- inside ----
    function office() {
      const a = t - woke(), m = mood(), done = part(a, W8.type, W8.typed);
      c.drawImage(art.office.cv, -OFFICE.ox, -OFFICE.oy, OFFICE.w, OFFICE.h);
      blink(art.office.lights, 1);
      // snow past his window
      c.save(); c.beginPath(); c.rect(-468, -312, 190, 232); c.clip(); for (let i = 0; i < 26; i++) { const r = seeded(i * 91 + 3); r(); glow(art.flake, -468 + ((r(0, 190) + Math.sin(t + i) * 6 + 190) % 190), -312 + ((r(0, 240) + t * r(14, 30)) % 240), r(2, 4), 0.8); } c.restore();
      santaBody(c, m);
      const d = art.desk; c.drawImage(d.cv, -d.ox, -d.oy, d.w, d.h);
      // the printer's own part in it
      const p = part(a, W8.print, W8.printed), given = a > W8.give;
      if (p > 0 && !given) { const h = 104 * (Math.floor(p * 9) / 9 + (p * 9 % 1) ** 3 / 9); c.save(); c.beginPath(); c.rect(-300, -160, 160, 219); c.clip(); c.translate(-222, 59 - h); sheetOfPaper(80, 112, 1); c.restore(); }
      laptop(c, t, done);
      c.globalCompositeOperation = 'lighter'; glow(art.cool, 178, 40, 150, 0.34 + 0.05 * Math.sin(t * 7)); c.globalCompositeOperation = 'source-over';
      // steam off the cocoa
      for (let i = 0; i < 7; i++) { const u = (t * 0.22 + i / 7) % 1; glow(art.flake, -123 + Math.sin(u * 6 + i) * 9, 92 - u * 78, 7 + u * 13, 0.2 * Math.sin(u * Math.PI)); }
      santaArms(c, m);
      santaHead(c, m);
      c.globalCompositeOperation = 'soft-light'; glow(art.cool, 120, 30, 210, 0.55); c.globalCompositeOperation = 'source-over';
      // z z z
      const asleep = 1 - clamp(m.up * 3), lastK = knocks.at(-1)?.t ?? -9, hush = a > 0 ? 0 : smooth(part(t - lastK, 1, 1.8));
      if (asleep > 0 && hush > 0) { c.fillStyle = '#fff3d2'; c.textAlign = 'center'; c.shadowColor = 'rgba(40,16,40,.6)'; c.shadowBlur = 8; for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1; c.save(); c.translate(64 + u * 96 + Math.sin(u * 7 + i) * 11, -26 - u * 150); c.rotate(-0.16 + Math.sin(u * 6 + i) * 0.18); c.globalAlpha = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7 * asleep * hush; c.font = F.brush(mix(50, 118, u)); c.fillText('z', 0, 0); c.restore(); } c.shadowBlur = 0; c.globalAlpha = 1; }
      // startled
      if (a > 0 && a < 2.4) { const s = outBack(part(a, 0, 0.25)) * (1 - part(a, 2.1, 2.4)); c.save(); c.translate(0, -66); c.strokeStyle = '#ffe29a'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const g = -Math.PI * (0.1 + 0.8 * (i / 8)), l = 1 + 0.12 * Math.sin(a * 20 + i); c.globalAlpha = s; c.beginPath(); c.moveTo(Math.cos(g) * 128, Math.sin(g) * 128); c.lineTo(Math.cos(g) * (128 + 32 * s * l), Math.sin(g) * (128 + 32 * s * l)); c.stroke(); } c.restore(); c.globalAlpha = 1; }
      // sparks from the keys
      if (a > W8.type && a < W8.typed) for (let i = 0; i < 10; i++) { const born = W8.type + i * 0.17, q = (a - born) % 0.6, r = seeded(i * 37 + Math.floor((a - born) / 0.6) * 7 + 2); r(); if (a < born) continue; glow(i % 2 ? art.warm : art.cool, 122 + r(-46, 46), 104 - q * r(60, 160), r(5, 11), (1 - q / 0.6) * 0.9); }
    }
    function sheetOfPaper(w, h, detail) { // the bill, from a distance
      c.fillStyle = '#fffaf0'; c.fillRect(-w / 2, 0, w, h); c.fillStyle = '#c3303a'; c.fillRect(-w / 2, 0, w, h * 0.045);
      if (detail <= 0) return;
      c.globalAlpha *= detail; c.fillStyle = '#b3202b'; c.textAlign = 'center'; c.font = F.brush(w * 0.24); c.fillText('your bill', 0, h * 0.24);
      c.fillStyle = '#b9ab95'; for (let i = 0; i < 6; i++) { c.fillRect(-w * 0.38, h * (0.36 + i * 0.085), w * (0.34 + ((i * 37) % 17) / 100), h * 0.02); c.fillRect(w * 0.2, h * (0.36 + i * 0.085), w * 0.18, h * 0.02); }
      c.fillStyle = '#1f5a34'; c.fillRect(-w * 0.38, h * 0.89, w * 0.76, h * 0.024); c.globalAlpha = 1;
    }

    // ---- outside ----
    function knockShake() { let x = 0, a = 0; for (const k of knocks) { const q = t - k.t; if (q > 0 && q < 0.7 && !calm) { x += Math.sin(q * 72) * 4.5 * Math.exp(-q * 8); a += Math.sin(q * 60) * 0.004 * Math.exp(-q * 8); } } return { x, a }; }
    function outside(q, scale, px, py) {
      const j = knockShake(), base = () => c.setTransform(R * scale, 0, 0, R * scale, R * px, R * py), jig = () => { base(); c.translate(j.x, 0); c.rotate(j.a); };
      base();
      // the wall, then the door in front of the office
      c.save(); c.beginPath(); c.rect(-DOOR.ox - 400, -DOOR.oy - 400, DOOR.w + 800, DOOR.h + 800); glassHole(); c.clip('evenodd'); c.drawImage(art.wall.cv, -DOOR.ox, -DOOR.oy, DOOR.w, DOOR.h); c.restore();
      jig(); const d = art.door; c.drawImage(d.cv, -d.ox, -d.oy, d.w, d.h);
      c.globalAlpha = smooth(part(q, 0.35, 0.95)); c.drawImage(art.frost, GLASS.x, GLASS.y, GLASS.w, GLASS.h); c.globalAlpha = 1;
      base(); blink(art.wall.lights, 1);
      c.globalCompositeOperation = 'lighter'; glow(art.warm, 0, 0, 330, (0.26 + 0.03 * Math.sin(t * 2.3)) * smooth(part(q, 0.55, 1))); c.globalCompositeOperation = 'source-over';
      // snow shaken off the ledge
      for (const k of knocks) { const a = t - k.t; if (a > 0 && a < 1.6) for (let i = 0; i < 30; i++) { const r = seeded(i * 61 + Math.round(k.t * 100)); r(); const x = r(-270, 270), l = r(0, 0.25), v = a - l; if (v < 0) continue; glow(art.flake, x + r(-30, 30) * v, -250 + r(20, 90) * v + 340 * v * v, r(5, 14), (1 - a / 1.6) * 0.95); } }
      // the knock itself
      for (const [i, k] of knocks.entries()) {
        const a = t - k.t; if (a > 0.95) continue;
        const s = outBack(part(a, 0, 0.16)) * (1 - smooth(part(a, 0.6, 0.95)));
        c.save(); c.translate(k.x, k.y); c.strokeStyle = '#ffe29a'; c.lineCap = 'round'; c.lineWidth = 6; c.globalAlpha = s;
        for (let n = 0; n < 7; n++) { const g = -Math.PI * (0.02 + n * 0.16); c.beginPath(); c.moveTo(Math.cos(g) * 62, Math.sin(g) * 62); c.lineTo(Math.cos(g) * (62 + 30 * s), Math.sin(g) * (62 + 30 * s)); c.stroke(); }
        c.translate(i % 2 ? 96 : -96, -104); c.rotate(i % 2 ? 0.14 : -0.14); c.scale(s, s); c.font = F.brush(i === KNOCKS - 1 ? 92 : 68); c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#5a1020'; c.strokeText(words.knocks[i % words.knocks.length], 0, 0); c.fillStyle = '#fff3d2'; c.fillText(words.knocks[i % words.knocks.length], 0, 0); c.restore();
      }
      hand();
      c.globalAlpha = 1;
    }
    function glassHole() { const { x, y, w, h } = GLASS; c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
    function hand() { // your mitten: it raps where you tapped; and, if you wait, shows you how
      const k = knocks.at(-1), a = k ? t - k.t : 9;
      let x, y, lift, alpha;
      if (a < 0.7) { x = k.x; y = k.y; lift = Math.abs(a < 0.09 ? 0 : a < 0.3 ? Math.sin(part(a, 0.09, 0.3) * Math.PI) * 0.55 : smooth(part(a, 0.3, 0.7))); alpha = 1 - smooth(part(a, 0.42, 0.7)); }
      else if (!calm && t > T.door && woke() === Infinity && t - Math.max(T.door, k?.t ?? 0) > 2.6) { const u = (t - Math.max(T.door, k?.t ?? 0) - 2.6) % 3; x = 96; y = 250; lift = u < 0.5 ? 1 - smooth(u / 0.5) * 0.6 : u < 1.5 ? 0.4 - 0.34 * Math.abs(Math.sin((u - 0.5) * Math.PI * 3)) : 0.4 + smooth(part(u, 1.5, 2.1)) * 0.6; alpha = Math.min(smooth(part(u, 0, 0.4)), 1 - smooth(part(u, 1.6, 2.1))) * 0.9; } else return;
      c.save(); c.globalAlpha = alpha; c.translate(x + lift * 46, y + lift * 74); c.scale(1.05 + lift * 0.14, 1.05 + lift * 0.14); mitten(c); c.restore();
    }

    function bubble(x, y, text, a, side = 1) { // what he says, in window px
      if (a <= 0) return;
      const px = clamp(Math.min(W * 0.055, H * 0.045), 19, 32), pad = px * 0.7;
      c.save(); c.setTransform(R, 0, 0, R, 0, 0); c.font = F.hand(px); const w = c.measureText(text).width + pad * 2, h = px * 1.9, bx = clamp(x + (side > 0 ? -w * 0.2 : -w * 0.8), 10, W - w - 10);
      c.translate(x, y); c.scale(a, a); c.translate(-x, -y);
      c.fillStyle = '#fffaf0'; c.shadowColor = 'rgba(20,8,30,.45)'; c.shadowBlur = 16 * R; c.shadowOffsetY = 4 * R; c.beginPath(); c.roundRect(bx, y - h - 14, w, h, h / 2); c.moveTo(x - 9, y - 16); c.lineTo(x + 13, y - 16); c.lineTo(x - 3, y + 7); c.closePath(); c.fill();
      c.shadowColor = 'transparent'; c.fillStyle = '#5a1f2a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, bx + w / 2, y - h / 2 - 13); c.restore();
    }

    // ---- one frame ----
    function render() {
      const q = place(), w = woke(), a = t - w, s = Math.exp(mix(Math.log(cam.inside), Math.log(cam.out), q)), f = (cam.inside - s) / (cam.inside - cam.out);
      const lean = calm ? 0 : knocks.reduce((n, k) => n + 0.035 * smooth(part(t, k.t + 0.1, k.t + 0.7)), 0); // (each knock, a little nearer)
      const scale = s * (1 + lean * f), px = W / 2, py = mix(H / 2, cam.y, f);
      const os = Math.exp(mix(Math.log(cam.near), Math.log(cam.far), q)) * (1 + (calm ? 0 : 0.05 * smooth(part(t, T.iris, T.back)) * (1 - q)) + (a > W8.inside ? 0.05 * smooth(part(a, W8.inside, W8.end)) : 0)) * (1 + lean * f);
      c.setTransform(R, 0, 0, R, 0, 0); c.globalAlpha = 1; c.fillStyle = '#140d1e'; c.fillRect(0, 0, W, H);
      if (t > T.iris - 0.05) {
        c.save();
        if (q > 0.001) { const j = knockShake(); c.setTransform(R * scale, 0, 0, R * scale, R * px, R * py); c.translate(j.x, 0); c.rotate(j.a); glassPath(c); c.clip(); }
        c.setTransform(R * os, 0, 0, R * os, R * (px - os * mix(0, 14, q)), R * (py + os * mix(cam.low, 14, q)));
        office();
        c.restore();
        if (q > 0.001) { outside(q, scale, px, py); c.setTransform(R, 0, 0, R, 0, 0); snow(smooth(part(q, 0.5, 1))); }
      }
      c.setTransform(R, 0, 0, R, 0, 0);
      // what he says
      const k2 = knocks[1], say2 = k2 && a < 0 ? t - k2.t : -1, k1 = knocks[0], say1 = k1 && !k2 ? t - k1.t : -1, pop = (v, x, y) => clamp(outBack(part(v, x, x + 0.25)), 0, 1.2) * (1 - smooth(part(v, y, y + 0.2)));
      if (say1 > 0) bubble(px + 40 * scale, py - 60 * scale, words.stirs[0], pop(say1, 0.3, 1.7));
      if (say2 > 0) bubble(px + 40 * scale, py - 60 * scale, words.stirs[1], pop(say2, 0.45, 2.4));
      if (a > 0) { const hx = px + 40 * os, hy = py + (cam.low - 176) * os; bubble(q > 0.5 ? px + 40 * scale : hx, q > 0.5 ? py - 60 * scale : hy, words.awake, pop(a, 0.12, W8.type - 0.2)); bubble(hx, hy, words.gives, pop(a, W8.typed + 0.45, W8.end)); }
      // the bill comes to you
      if (a > W8.give) {
        const u = part(a, W8.give, W8.end), e = u ** 2.1, sx = px - 222 * os, sy = py - 45 * os + os * cam.low, z = Math.exp(mix(Math.log(os * 80), Math.log(Math.max(W * 1.5, H * 1.15)), e));
        c.save(); c.translate(mix(sx, W / 2, smooth(u)), mix(sy, H / 2, smooth(u)) - Math.sin(u * Math.PI) * H * 0.08); c.rotate(calm ? 0 : Math.sin(u * Math.PI) * -0.35); c.translate(0, -z * 0.7); c.shadowColor = 'rgba(20,8,30,.5)'; c.shadowBlur = 30 * R; c.fillStyle = '#fffaf0'; c.fillRect(-z / 2, 0, z, z * 1.4); c.shadowColor = 'transparent'; sheetOfPaper(z, z * 1.4, 1 - smooth(part(u, 0.55, 0.9))); c.restore();
        const wh = smooth(part(u, 0.8, 1)); if (wh) { c.globalAlpha = wh; c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      }
      // dark edges; and the iris it opens with: a peek, then all of it
      if (!edge || edge.for !== `${W}x${H}`) { const g = c.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.58); g.addColorStop(0, 'rgba(16,8,30,0)'); g.addColorStop(1, 'rgba(16,8,30,.55)'); edge = { g, for: `${W}x${H}` }; }
      if (a < W8.give) { c.fillStyle = edge.g; c.fillRect(0, 0, W, H); }
      if (t < T.open + 0.05) {
        const r = calm ? (t > T.iris ? 1e4 : 0) : (0.17 * clamp(outBack(part(t, T.iris, T.iris + 0.4)), 0, 1.2) + smooth(part(t, T.open - 0.6, T.open)) * 1.1) * Math.hypot(W, H);
        c.beginPath(); c.rect(0, 0, W, H); if (r > 0.5) c.arc(W / 2, H / 2 + cam.near * (cam.low + 40), r, 0, TAU, true); c.fillStyle = '#140d1e'; c.fill('evenodd');
        if (!calm && r > 0.5 && r < 1e3) { c.strokeStyle = 'rgba(255,214,140,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, H / 2 + cam.near * (cam.low + 40), r, 0, TAU); c.stroke(); }
      }
      words2(a);
    }
    let edge = null;
    function snow(a) { if (a <= 0) return; for (let i = 0; i < 80; i++) { const r = seeded(i * 71 + 5); r(); const z = r() ** 2, x = (r(0, W) + Math.sin(t * r(0.3, 0.8) + i) * 14 + W) % W, y = (r(0, H) + t * mix(24, 92, z)) % (H + 20) - 10; glow(art.flake, x, y, mix(2, 8, z), a * mix(0.5, 0.85, z)); } }

    // the words that go with it, and the button
    function words2(a) {
      say.classList.toggle('on', t < T.iris - 0.25);
      const can = t >= T.door - 0.35 && a < 0 && knocks.length < KNOCKS;
      if (foot.hidden === can) { foot.hidden = !can; if (can && !frozen) knockBtn.focus({ preventScroll: true, focusVisible: false }); else if (!can && el.contains(document.activeElement)) el.focus({ preventScroll: true }); }
      const now = can ? words.hints[Math.min(knocks.length, words.hints.length - 1)] : '';
      if (now !== hint) { hint = now; hintEl.textContent = now; hintEl.classList.remove('new'); void hintEl.offsetWidth; hintEl.classList.add('new'); }
      cv.style.cursor = can ? 'pointer' : '';
    }

    // ---- what you'd hear ----
    function cues() {
      if (sound && t > heard) try {
        const past = (at) => heard < at && t >= at, n = sound.t, w = woke(), out = place(), lastK = knocks.at(-1)?.t ?? -9;
        for (let i = 0; i < 7; i++) if (past(0.2 + i * 0.17)) sound.tone(n, 300 - i * 16, 270 - i * 16, 0.16, 0.035, 'triangle');
        if (past(T.iris)) sound.tone(n, 220, 620, 0.4, 0.05);
        // snoring: in, then out; softer through the door, and not while he's listening
        const beat = Math.PI * 2 / 1.9, i = Math.floor(t / beat);
        if (t > T.iris && t < w && t - lastK > 1.6) { const g = mix(1, 0.4, out); if (past(i * beat + beat * 0.8)) sound.burst(n, { type: 'bandpass', freq: 240, freq1: 420, q: 3, gain: 0.3 * g, attack: 0.7, decay: 0.25 }); if (past(i * beat + beat * 0.3)) sound.burst(n, { type: 'bandpass', freq: 900, freq1: 480, q: 2, gain: 0.07 * g, attack: 0.1, decay: 0.9 }); }
        if (past(T.back + 0.3)) sound.swish(1.2);
        if (past(w)) { sound.tone(n, 180, 900, 0.22, 0.12); sound.tone(n + 0.14, 900, 520, 0.3, 0.06, 'triangle'); }
        if (past(w + W8.in)) sound.swish(0.8);
        for (let k = 0; k < 17; k++) if (past(w + W8.type + k * 0.1)) sound.burst(n, { freq: 1900 + (k * 700) % 1500, q: 4, gain: 0.16, decay: 0.025 });
        if (past(w + W8.typed)) { sound.tone(n, 1568, 1568, 0.6, 0.06); sound.tone(n + 0.09, 2093, 2093, 0.7, 0.05); }
        for (let k = 0; k < 9; k++) if (past(w + W8.print + k * 0.12)) sound.burst(n, { freq: 700 + (k % 2) * 260, q: 5, gain: 0.12, decay: 0.07 });
        if (past(w + W8.give)) sound.swish(0.6);
      } catch {}
      heard = t;
    }
    function thud(i) { try { sound?.tone(sound.t, 190, 82, 0.13, 0.34); sound?.burst(sound.t, { type: 'lowpass', freq: 1100, freq1: 320, gain: 0.34 + i * 0.06, decay: 0.07 }); } catch {} try { navigator.vibrate?.(28); } catch {} }

    function knock(x, y) {
      if (over || foot.hidden || knocks.length >= KNOCKS || (knocks.length && t - knocks.at(-1).t < 0.22)) return;
      knocks.push({ t, x, y });
      thud(knocks.length);
      words2(-1);
    }
    cv.addEventListener('pointerdown', (e) => { // on the door, wherever they tap; not on the glass, he'd see
      const s = cam.out, x = (e.clientX - W / 2) / s, y = (e.clientY - cam.y) / s;
      if (Math.abs(x) > 320 || y < -230 || y > 760) return;
      knock(clamp(x, -170, 170), clamp(y, 190, 560));
    });
    knockBtn.addEventListener('click', () => knock([84, 40, 116][knocks.length % 3], [262, 236, 250][knocks.length % 3]));

    function tick(now) {
      if (over) return;
      raf = requestAnimationFrame(tick);
      const gone = last ? (now - last) / 1000 : 0;
      last = now;
      if (frozen) return;
      try {
        if (W !== innerWidth || H !== innerHeight) build();
        t += Math.min(gone, 0.05);
        slow = mix(slow, gone > 0.03 && gone < 0.3 ? 1 : 0, 0.04);
        if (slow > 0.6 && R > 0.8) { R = Math.max(0.75, R * 0.75); cv.width = Math.round(W * R); cv.height = Math.round(H * R); slow = 0; }
        cues();
        render();
        if (t >= woke() + W8.end) finish();
      } catch (err) { console.warn('santa slept through it', err); finish(); }
    }
    function finish() {
      if (over) return;
      over = true;
      cancelAnimationFrame(raf);
      el.classList.add('out');
      setTimeout(() => el.remove(), 420);
      nap.skip = null;
      resolve();
    }
    nap.skip = finish;
    el.querySelector('.nap-skip').addEventListener('click', finish);
    window.__nap = { T, W8, get t() { return t; }, seek(at, k = []) { frozen = true; knocks = k.map((v, i) => ({ t: v, x: [84, 40, 116][i], y: [262, 236, 250][i] })); t = heard = at; render(); return at; }, go(from = t) { t = heard = from; frozen = false; } };
    try { build(); raf = requestAnimationFrame(tick); } catch (err) { console.warn('no santa', err); finish(); }
  });
}
/** skip(): ends it, if it's playing (Escape, from shop.js). */
export const nap = { skip: null };
