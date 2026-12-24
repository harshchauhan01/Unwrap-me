// The bill as a picture, to share (WhatsApp, Instagram: whatever the phone's share menu has) or save. It has the token
// but never their address or phone number: a shared picture can end up anywhere. Words in shop-config.js.
import { SHOP, money } from './shop-config.js';
import { F } from './fonts.js';
import { holly } from './filters.js';

const W = 1080, PAPER = 860, X = (W - PAPER) / 2, PAD = 70, L = X + PAD, R = W - X - PAD, INNER = R - L;
const INK = '#2a1c14', SOFT = '#6d5a4a', RED = '#b3202b', GREEN = '#1f5a34', STAMP = '#1c8a4a';

export const billNo = (order) => String(order.id).padStart(4, '0');
export const billDate = (order) => new Date(order.createdAt).toLocaleDateString(SHOP.locale, { day: 'numeric', month: 'short', year: 'numeric' });

/** The words in lines no wider than max (a word that's too long by itself is cut). */
function wrap(c, text, max) {
  const lines = [];
  for (const part of String(text).split('\n')) {
    let line = '';
    for (const word of part.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width <= max) { line = next; continue; }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) { if (line && c.measureText(line + ch).width > max) { lines.push(line); line = ''; } line += ch; }
    }
    lines.push(line);
  }
  return lines;
}

/** Goes down the paper once. Without `paint` it only measures. Returns where it ends. */
function write(c, order, paidBy, top, paint) {
  let y = top;
  const say = (text, font, color, lh, { align = 'center', max = INNER } = {}) => {
    c.font = font;
    for (const line of wrap(c, text, max)) {
      y += lh;
      if (paint) { c.fillStyle = color; c.textAlign = align; c.fillText(line, align === 'center' ? W / 2 : align === 'right' ? R : L, y); }
    }
  };
  const dashes = (gap = 30) => {
    y += gap;
    if (paint) { c.save(); c.strokeStyle = 'rgba(42, 28, 20, .32)'; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); c.restore(); }
    y += gap * 0.4;
  };
  say(SHOP.bill.title, F.brush(104), RED, 100);
  y += 12;
  say(SHOP.bill.from, F.hand(44), GREEN, 48);
  say(`no. ${billNo(order)} · ${billDate(order)}`, F.type(34), SOFT, 50);
  // the token, on a little ticket
  y += 34;
  c.font = F.type(62);
  const tw = Math.max(400, c.measureText(order.token).width + 120), th = 136;
  if (paint) {
    c.save();
    c.fillStyle = '#fff3d6'; c.strokeStyle = RED; c.lineWidth = 4;
    c.beginPath();
    const a = W / 2 - tw / 2, b = W / 2 + tw / 2, m = y + th / 2, n = 18;
    c.moveTo(a, y); c.lineTo(b, y); c.lineTo(b, m - n); c.arc(b, m, n, -Math.PI / 2, Math.PI / 2, true); c.lineTo(b, y + th); c.lineTo(a, y + th); c.lineTo(a, m + n); c.arc(a, m, n, Math.PI / 2, -Math.PI / 2, true); c.closePath();
    c.fill(); c.setLineDash([14, 9]); c.stroke();
    c.textAlign = 'center'; c.fillStyle = SOFT; c.font = F.type(30); c.fillText(SHOP.bill.token, W / 2, y + 42);
    c.fillStyle = RED; c.font = F.type(62); c.fillText(order.token, W / 2, y + 106);
    c.restore();
  }
  y += th;
  say(`for ${order.address.name}`, F.hand(44), INK, 68);
  dashes();
  for (const i of order.items) {
    const from = y, sum = money(Math.round(i.price * 100) * i.qty / 100);
    c.font = F.type(40);
    const sw = c.measureText(sum).width;
    if (paint) { c.fillStyle = INK; c.textAlign = 'right'; c.fillText(sum, R, from + 48); }
    say(`${i.emoji ? `${i.emoji} ` : ''}${i.name}`, F.type(40), INK, 48, { align: 'left', max: INNER - sw - 30 });
    say(`${i.qty} × ${money(i.price)}`, F.type(31), SOFT, 38, { align: 'left' });
    y += 12;
  }
  if (order.items.length) dashes(18);
  y += 54;
  if (paint) { c.fillStyle = GREEN; c.font = F.type(52); c.textAlign = 'left'; c.fillText('total', L, y); c.textAlign = 'right'; c.fillText(money(order.total), R, y); }
  if (order.suggestion) { y += 26; say(SHOP.suggest.bill, F.type(34), SOFT, 40); say(order.suggestion, F.hand(44), INK, 48); }
  y += 30;
  say(`${SHOP.bill.by} ${paidBy}`, F.hand(56), RED, 62);
  return y + 40;
}

/** PAID, in light green across the middle of the paper, a bit crooked. The words go over it. */
function stamp(c, y) {
  c.save();
  c.translate(W / 2, y);
  c.rotate(-0.28);
  c.globalAlpha = 0.24;
  c.strokeStyle = c.fillStyle = STAMP;
  c.font = `900 190px 'Arial Black', Impact, sans-serif`;
  c.textAlign = 'center';
  const w = c.measureText(SHOP.bill.paid).width + 110, h = 260;
  c.lineWidth = 16; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 36); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.roundRect(-w / 2 + 22, -h / 2 + 22, w - 44, h - 44, 20); c.stroke();
  c.fillText(SHOP.bill.paid, 0, 68);
  c.restore();
}

/** → a JPEG of the bill, 1080 px wide (4:5, or taller when there's a lot on it). */
export async function billPicture(order, paidBy) {
  await Promise.all(F.load().map((f) => document.fonts.load(f))).catch(() => {});
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), head = 130;
  cv.width = W;
  const paper = write(c, order, paidBy, head, false) + 34;
  cv.height = Math.max(1350, Math.ceil(paper + 150));
  const H = cv.height, top = Math.round((H - paper) / 2);

  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0f3a27'); g.addColorStop(1, '#23633f');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < H / 9; i++) { c.globalAlpha = 0.25 + rnd() * 0.6; c.beginPath(); c.arc(rnd() * W, rnd() * H, 2 + rnd() * 5, 0, 7); c.fill(); }
  c.globalAlpha = 1;

  // the paper: a till receipt with a candy cane edge
  c.translate(0, top);
  const shape = (d) => { // d: how far in from the edge
    c.beginPath();
    c.moveTo(X + d, d); c.lineTo(X + PAPER - d, d); c.lineTo(X + PAPER - d, paper - d - 18);
    for (let i = 1; i <= 40; i++) c.lineTo(X + PAPER - d - ((PAPER - d * 2) * i) / 40, i % 2 ? paper - d : paper - d - 18);
    c.closePath();
  };
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, .45)'; c.shadowBlur = 50; c.shadowOffsetY = 20;
  shape(0); c.fillStyle = '#fffdf8'; c.fill();
  c.restore();
  c.save();
  shape(0); c.clip();
  c.strokeStyle = '#c62834'; c.lineWidth = 22;
  for (let k = -paper; k < PAPER + paper; k += 62) { c.beginPath(); c.moveTo(X + k, paper); c.lineTo(X + k + paper, 0); c.stroke(); }
  c.restore();
  c.save();
  shape(18); c.clip(); c.fillStyle = '#fbf6ec'; c.fillRect(0, 0, W, paper);
  c.restore();

  // fairy lights along the top, and the holly
  const bulbs = ['#e2303a', '#f2b632', '#2f9a5a', '#4a9fdc'], n = 12, step = (PAPER - 36) / n;
  c.strokeStyle = '#173d29'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(X + 18, 22);
  for (let i = 0; i < n; i++) c.quadraticCurveTo(X + 18 + step * (i + 0.5), 60, X + 18 + step * (i + 1), 22);
  c.stroke();
  for (let i = 0; i < n; i++) {
    const x = X + 18 + step * (i + 0.5);
    c.fillStyle = '#173d29'; c.fillRect(x - 7, 38, 14, 12);
    c.save(); c.shadowColor = bulbs[i % 4]; c.shadowBlur = 24; c.fillStyle = bulbs[i % 4]; c.beginPath(); c.ellipse(x, 66, 12, 18, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = 'rgba(255, 255, 255, .75)'; c.beginPath(); c.ellipse(x - 4, 60, 3, 6, 0, 0, 7); c.fill();
  }
  c.save(); holly(c, W / 2, 24, 150); c.restore();
  c.textBaseline = 'alphabetic';
  stamp(c, (head + paper) / 2);
  write(c, order, paidBy, head, true);
  return new Promise((done, fail) => cv.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/jpeg', 0.93));
}

const file = (blob, order) => new File([blob], `christmas-bill-${billNo(order)}.jpg`, { type: blob.type });
const canShare = (f) => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Opens the share menu. → 'shared', 'closed' (they changed their mind) or 'no' (this browser can't share pictures).
 *  Only the picture goes along: with words next to it, Instagram isn't offered. */
export async function shareBill(blob, order) {
  const f = file(blob, order);
  if (!canShare(f)) return 'no';
  try { await navigator.share({ files: [f] }); return 'shared'; } catch (err) { return err?.name === 'AbortError' ? 'closed' : 'no'; }
}
/** Saves the picture. On an iPhone that's "Save Image" in the share menu, everywhere else a download. → the same words. */
export async function saveBill(blob, order) {
  if (isApple()) { const r = await shareBill(blob, order); if (r !== 'no') return r; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file(blob, order).name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'saved';
}
