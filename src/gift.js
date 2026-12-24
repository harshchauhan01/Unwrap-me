// The ending: rate it → a wrapped gift (merry christmas, or "it's fine, open it if you want")
// ("maybe later" skips the stars and goes to the gift too) → open it → a bouquet grows out of the box → tap the note tucked in it → the note pops up.
// Words come from gift-config.js. Self-contained: builds its own DOM; styles live in gift.css.

import { loadGiftConfig } from './gift-config.js';
import { initPages, PAGES } from './pages.js';
import { initCandid } from './candid.js';
import { initFeedback } from './feedback.js';

const NS = 'http://www.w3.org/2000/svg';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const STAR = 'M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z';

// ---- the wrapped present (svg) ----------------------------------------------------------
export function giftSVG() {
  return `
  <svg class="gb" viewBox="0 0 260 280" aria-hidden="true">
    <defs>
      <pattern id="gbDots" width="22" height="22" patternUnits="userSpaceOnUse">
        <rect width="22" height="22" fill="#c3303a"/>
        <circle cx="5" cy="5" r="2.6" fill="#f7e3d0"/><circle cx="16" cy="16" r="2.6" fill="#f7e3d0"/>
        <path d="M14 5l1 2 2 .3-1.5 1.4.4 2.1L14 9.8l-1.9 1 .4-2.1L11 7.3l2-.3z" fill="#f2c14e" opacity=".9"/>
      </pattern>
      <pattern id="gbGing" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#fbf6ec"/>
        <rect width="5" height="10" fill="rgba(195,48,58,.28)"/><rect width="10" height="5" fill="rgba(195,48,58,.28)"/>
      </pattern>
      <radialGradient id="gbGlow"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse class="gb-shadow" cx="130" cy="262" rx="98" ry="12" fill="rgba(60,30,10,.18)"/>
    <g class="gb-glow"><circle cx="130" cy="120" r="120" fill="url(#gbGlow)"/></g>
    <g class="gb-body">
      <rect x="42" y="118" width="176" height="140" rx="6" fill="url(#gbDots)"/>
      <rect x="42" y="118" width="176" height="18" fill="rgba(60,20,10,.18)"/>
      <rect x="118" y="118" width="24" height="140" fill="url(#gbGing)"/>
      <rect x="42" y="118" width="176" height="140" rx="6" fill="none" stroke="rgba(60,20,10,.25)" stroke-width="2"/>
    </g>
    <g class="gb-lid">
      <rect x="32" y="92" width="196" height="34" rx="5" fill="url(#gbDots)"/>
      <rect x="32" y="92" width="196" height="34" rx="5" fill="none" stroke="rgba(60,20,10,.25)" stroke-width="2"/>
      <rect x="116" y="92" width="28" height="34" fill="url(#gbGing)"/>
      <g class="gb-bow">
        <path d="M130 92 C 96 50, 52 64, 74 90 C 86 102, 112 98, 130 92 Z" fill="url(#gbGing)" stroke="#a92630" stroke-width="2.5"/>
        <path d="M130 92 C 164 50, 208 64, 186 90 C 174 102, 148 98, 130 92 Z" fill="url(#gbGing)" stroke="#a92630" stroke-width="2.5"/>
        <path d="M126 96 L 104 132 L 116 128 L 122 140 L 132 98 Z" fill="url(#gbGing)" stroke="#a92630" stroke-width="2"/>
        <path d="M134 96 L 156 132 L 144 128 L 138 140 L 128 98 Z" fill="url(#gbGing)" stroke="#a92630" stroke-width="2"/>
        <ellipse cx="130" cy="92" rx="13" ry="11" fill="#c3303a" stroke="#8f1f27" stroke-width="2"/>
      </g>
      <g class="gb-tag">
        <path d="M196 120 Q 206 140 200 150" fill="none" stroke="#8f6a3e" stroke-width="1.5"/>
        <path d="M186 150 h30 l8 12 v30 h-38 z" fill="#d9b98c" stroke="#a9875a" stroke-width="1.5" transform="rotate(8 205 170)"/>
        <text x="205" y="181" text-anchor="middle" transform="rotate(8 205 170)" class="gb-tagtext">for you</text>
      </g>
    </g>
  </svg>`;
}

// ---- the bouquet (svg, built from parts so each piece can animate) -----------------------
function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}

function rose(g, r, c, dark) {
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    el('ellipse', { cx: Math.cos(a) * r * 0.42, cy: Math.sin(a) * r * 0.42, rx: r * 0.58, ry: r * 0.5, transform: `rotate(${(a * 180) / Math.PI} ${Math.cos(a) * r * 0.42} ${Math.sin(a) * r * 0.42})`, fill: c, stroke: dark, 'stroke-width': 1.2 }, g);
  }
  el('circle', { r: r * 0.6, fill: dark }, g);
  el('path', { d: `M${-r * 0.05} ${-r * 0.05} a${r * 0.12} ${r * 0.12} 0 1 1 ${r * 0.2} ${r * 0.05} a${r * 0.25} ${r * 0.25} 0 1 1 ${-r * 0.42} ${-r * 0.02} a${r * 0.38} ${r * 0.38} 0 1 1 ${r * 0.62} ${r * 0.1}`, fill: 'none', stroke: c, 'stroke-width': r * 0.11, 'stroke-linecap': 'round' }, g);
}
function daisy(g, r) {
  for (let k = 0; k < 13; k++) {
    el('ellipse', { cx: 0, cy: -r * 0.55, rx: r * 0.2, ry: r * 0.5, transform: `rotate(${(k * 360) / 13})`, fill: '#fffdf6', stroke: '#e6dccb', 'stroke-width': 1 }, g);
  }
  el('circle', { r: r * 0.3, fill: '#f2b632', stroke: '#d48f1c', 'stroke-width': 1.2 }, g);
  for (let k = 0; k < 6; k++) el('circle', { cx: Math.cos(k) * r * 0.14, cy: Math.sin(k * 1.7) * r * 0.14, r: 1.4, fill: '#b06d12' }, g);
}
function tulip(g, s, c, dark) {
  el('path', { d: `M${-s} ${-s * 0.25} Q${-s * 1.05} ${s * 0.95} 0 ${s} Q${s * 1.05} ${s * 0.95} ${s} ${-s * 0.25} L${s * 0.5} ${-s * 0.7} L0 ${-s * 0.2} L${-s * 0.5} ${-s * 0.7} Z`, fill: c, stroke: dark, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
  el('path', { d: `M${-s * 0.42} ${-s * 0.3} Q0 ${s * 1.1} ${s * 0.42} ${-s * 0.3} L0 ${-s * 0.95} Z`, fill: dark, opacity: 0.55 }, g);
}
function sprig(g, s) {
  // a pine sprig with red berries: the christmas bit
  el('path', { d: `M0 ${s} L0 ${-s}`, stroke: '#2f5d3a', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
  for (let k = -s + 6; k < s; k += 7) {
    el('path', { d: `M0 ${k} l${-s * 0.5} ${-s * 0.28} M0 ${k} l${s * 0.5} ${-s * 0.28}`, stroke: '#3d7a4a', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
  }
  for (const [x, y] of [[-6, s * 0.15], [6, s * 0.3], [0, s * 0.45]]) {
    el('circle', { cx: x, cy: y, r: 5, fill: '#c3303a', stroke: '#8f1f27', 'stroke-width': 1 }, g);
    el('circle', { cx: x - 1.6, cy: y - 1.6, r: 1.4, fill: '#ffd9d9' }, g);
  }
}
function breath(g) {
  for (let k = 0; k < 9; k++) el('circle', { cx: rnd(-14, 14), cy: rnd(-12, 12), r: rnd(2, 3.6), fill: '#fffdf6', stroke: '#e3d8c6', 'stroke-width': 0.8 }, g);
}

const BASE = { x: 200, y: 418 };
const FLOWERS = [
  // [x, y, kind, size, color, dark] — drawn back to front
  [128, 118, 'breath'], [272, 112, 'breath'], [200, 70, 'breath'],
  [104, 196, 'sprig', 34], [298, 190, 'sprig', 34],
  [158, 112, 'tulip', 24, '#f2c14e', '#c8901c'], [246, 104, 'tulip', 24, '#f08aa0', '#c4506a'],
  [114, 236, 'daisy', 30], [290, 232, 'daisy', 30],
  [138, 172, 'rose', 32, '#f29bab', '#d0607a'], [264, 166, 'rose', 34, '#d8404a', '#9f1f2a'],
  [200, 128, 'rose', 42, '#c3303a', '#8f1f27'],
  [172, 222, 'rose', 29, '#f6a68a', '#d26a4c'], [232, 224, 'rose', 31, '#f29bab', '#d0607a'],
  [202, 182, 'daisy', 26],
];

function bouquetSVG() {
  const svg = el('svg', { class: 'bq', viewBox: '0 0 400 520', 'aria-hidden': 'true' });
  // the back of the paper wrap, behind the flowers
  const wrapBack = el('g', { class: 'bq-wrapback' }, svg);
  el('path', { d: 'M80 272 L200 226 L320 272 L264 364 L136 364 Z', fill: '#c9a676', stroke: '#a9875a', 'stroke-width': 2 }, wrapBack);
  const sway = el('g', { class: 'bq-sway' }, svg);
  const stems = el('g', {}, sway), leaves = el('g', {}, sway), heads = el('g', {}, sway);
  FLOWERS.forEach(([x, y, kind, s, c, dark], i) => {
    const d = 0.55 + i * 0.09;
    const bend = (x - 200) * 0.25;
    el('path', { class: 'bq-stem', pathLength: 1, d: `M${BASE.x + (x - 200) * 0.08} ${BASE.y} Q${x - bend} ${(y + BASE.y) / 2 + 30} ${x} ${y}`, fill: 'none', stroke: '#4f7a3a', 'stroke-width': kind === 'breath' ? 2 : 3.2, 'stroke-linecap': 'round', style: `--d:${d}s` }, stems);
    if (i % 3 === 1) {
      const lx = (x + BASE.x) / 2 - bend * 0.4, ly = (y + BASE.y) / 2 + 20, flip = x < 200 ? -1 : 1;
      const leaf = el('g', { class: 'bq-leaf', transform: `translate(${lx} ${ly})`, style: `--d:${d + 0.35}s` }, leaves);
      el('path', { d: `M0 0 Q${flip * 22} -18 ${flip * 40} -6 Q${flip * 20} 8 0 0 Z`, fill: '#6b9a4f', stroke: '#4f7a3a', 'stroke-width': 1.5 }, leaf);
    }
    const head = el('g', { transform: `translate(${x} ${y}) scale(1.18)` }, heads);
    const bloom = el('g', { class: 'bq-bloom', style: `--d:${d + 0.55}s` }, head);
    if (kind === 'rose') rose(bloom, s, c, dark);
    else if (kind === 'daisy') daisy(bloom, s);
    else if (kind === 'tulip') tulip(bloom, s, c, dark);
    else if (kind === 'sprig') sprig(bloom, s);
    else breath(bloom);
  });
  // the front of the wrap: kraft paper cone
  const wrap = el('g', { class: 'bq-wrap' }, svg);
  el('path', { d: 'M78 288 L322 288 L238 486 L162 486 Z', fill: '#dcbd8f', stroke: '#a9875a', 'stroke-width': 2, 'stroke-linejoin': 'round' }, wrap);
  el('path', { d: 'M78 288 L200 334 L322 288 L300 304 L200 352 L100 304 Z', fill: '#e9d0a8', stroke: '#a9875a', 'stroke-width': 1.5 }, wrap);
  el('path', { d: 'M140 336 L180 480 M262 336 L222 480', stroke: 'rgba(120,85,45,.25)', 'stroke-width': 2 }, wrap);
  // the ribbon round the middle
  const bow = el('g', { class: 'bq-bow' }, svg);
  el('path', { d: 'M168 404 L232 404 L230 422 L170 422 Z', fill: '#c3303a', stroke: '#8f1f27', 'stroke-width': 1.5 }, bow);
  el('path', { d: 'M200 412 C 168 380, 136 392, 156 414 C 168 424, 186 420, 200 412 Z', fill: '#c3303a', stroke: '#8f1f27', 'stroke-width': 2 }, bow);
  el('path', { d: 'M200 412 C 232 380, 264 392, 244 414 C 232 424, 214 420, 200 412 Z', fill: '#c3303a', stroke: '#8f1f27', 'stroke-width': 2 }, bow);
  el('path', { d: 'M196 416 L178 462 L188 456 L192 468 L204 418 Z M204 416 L222 462 L212 456 L208 468 L196 418 Z', fill: '#d8404a', stroke: '#8f1f27', 'stroke-width': 1.5 }, bow);
  el('circle', { cx: 200, cy: 412, r: 9, fill: '#a92630' }, bow);
  return svg;
}

// ---- the module ---------------------------------------------------------------------------
export function initGift({ getSound = () => null, onOpen = () => {}, onClose = () => {}, onEvent = () => {}, onMessage = null, onFeedback = null, camera = () => null, onPhoto = () => {} } = {}) {
  let cfg = null;
  let root = null;
  let open = false;
  let rating = 0;      // stars given this visit (0: not rated yet)
  let opened = false;  // the present has been opened this visit
  let visit = 0;       // changes on every open/close, so a step still waiting from before knows to stop
  let closing = false;
  let typing = null;
  let personal = null; // the personal note (src/pages.js), if they have one
  const snd = (name, ...a) => { try { getSound()?.[name]?.(...a); } catch {} };

  function build() {
    root = document.createElement('section');
    root.id = 'giftFlow';
    root.className = 'gf';
    root.hidden = true;
    root.setAttribute('aria-label', 'a present for you');
    root.innerHTML = `
      <div class="gf-petals" aria-hidden="true"></div>
      <div class="gf-burst" aria-hidden="true"></div>

      <div class="gf-step gf-rate paper-card" data-step="rate">
        <i class="tape a"></i><i class="tape b"></i>
        <h2>${esc(cfg.rating.title)}</h2>
        <p class="sub">${esc(cfg.rating.sub)}</p>
        <div class="gf-stars" role="radiogroup" aria-label="rating out of 5">
          ${[1, 2, 3, 4, 5].map((n) => `<button class="gf-star" role="radio" aria-checked="false" aria-label="${n} star${n > 1 ? 's' : ''}" data-n="${n}"><svg viewBox="0 0 24 24"><path d="${STAR}"/></svg></button>`).join('')}
        </div>
        <p class="gf-thanks" aria-live="polite">&nbsp;</p>
        <button class="gf-later" type="button">maybe later</button>
      </div>

      <div class="gf-step gf-giftstep" data-step="gift">
        <div class="gf-msg paper-card">
          <i class="tape a"></i>
          <h2 class="gf-title"></h2>
          <p class="sub gf-sub"></p>
        </div>
        <button class="gf-box" type="button" aria-label="open the present">${giftSVG()}</button>
        <p class="gf-hint"></p>
        <div class="actions gf-lowactions">
          <button class="b gf-open" data-tape="candy" type="button"><span class="word"></span></button>
          <button class="b gf-skip" data-tape="gingham" type="button"><span class="word"></span></button>
        </div>
      </div>

      <div class="gf-step gf-bouquetstep" data-step="bouquet">
        <div class="gf-bouquet">
          <div class="gf-bqsvg"></div>
          <button class="gf-notecard" type="button" aria-label="read the note">
            <span class="gf-notecard-paper"><span class="gf-heart">♡</span><span>a note<br>for you</span></span>
          </button>
          <p class="gf-tapme">tap the note</p>
        </div>
        <div class="actions gf-doneactions">
          ${onMessage ? '<button class="b gf-write" data-tape="candy" type="button"><span class="word">leave a message</span></button>' : ''}
          <button class="b gf-done" data-tape="gingham" type="button"><span class="word">done</span></button>
        </div>
      </div>

      <div class="gf-notepop" hidden>
        <div class="gf-letter" role="dialog" aria-modal="true" aria-label="your note">
          <i class="tape a"></i><i class="tape b"></i>
          <p class="gf-to">to: ${esc(cfg.note.to)}</p>
          <div class="gf-textwrap"><p class="gf-ghost" aria-hidden="true"></p><p class="gf-text"></p></div>
          <p class="gf-from">from: ${esc(cfg.note.from)}</p>
          ${cfg.pages ? `<button class="gf-personal" type="button">${PAGES.button}</button>` : ''}
          <div class="actions">${onMessage ? '<button class="b gf-writeback" data-tape="dots" type="button"><span class="word">write back</span></button>' : ''}<button class="b gf-noteclose" data-tape="candy" type="button"><span class="word">close</span></button></div>
        </div>
      </div>

      <div class="gf-notepop gf-msgpop" hidden>
        <form class="gf-letter gf-reply" role="dialog" aria-modal="true" aria-label="leave a message" novalidate>
          <i class="tape a"></i><i class="tape b"></i>
          <div class="gf-replybody">
            <p class="gf-to">to: ${esc(cfg.note.from || 'whoever made this')}</p>
            <p class="gf-replyq">want to leave a message?</p>
            <textarea class="gf-replytext" maxlength="1000" rows="5" placeholder="write anything…" aria-label="your message"></textarea>
            <p class="gf-replymeta"><span class="gf-replyerr" role="alert"></span><span class="gf-replycount">0 / 1000</span></p>
            <div class="actions">
              <button class="b gf-send" data-tape="candy" type="submit"><span class="word">send</span></button>
              <button class="b gf-replyclose" data-tape="gingham" type="button"><span class="word">not now</span></button>
            </div>
          </div>
          <div class="gf-sent" hidden aria-live="polite"><span class="gf-sentheart">♡</span><p>sent!</p><small>thank you for writing back</small></div>
        </form>
      </div>`;
    document.body.appendChild(root);

    const stars = [...root.querySelectorAll('.gf-star')];
    const paint = (n) => stars.forEach((s, i) => s.classList.toggle('on', i < n));
    stars.forEach((s) => {
      s.addEventListener('mouseenter', () => !rating && paint(+s.dataset.n));
      s.addEventListener('focus', () => !rating && paint(+s.dataset.n));
      s.addEventListener('click', () => rate(+s.dataset.n));
    });
    root.querySelector('.gf-stars').addEventListener('mouseleave', () => !rating && paint(0));
    root.querySelector('.gf-later').addEventListener('click', () => { if (rating) return; onEvent('rating_later'); showGift(); });
    root.querySelector('.gf-box').addEventListener('click', openBox);
    root.querySelector('.gf-open').addEventListener('click', openBox);
    root.querySelector('.gf-skip').addEventListener('click', () => { onEvent('gift_skip', rating ? { stars: rating } : {}); close(); });
    root.querySelector('.gf-done').addEventListener('click', close);
    root.querySelector('.gf-notecard').addEventListener('click', showNote);
    root.querySelector('.gf-noteclose').addEventListener('click', hideNote);
    root.querySelector('.gf-notepop').addEventListener('click', (e) => { if (e.target.classList.contains('gf-notepop')) hideNote(); });
    root.querySelector('.gf-letter').addEventListener('click', () => typing?.finish());
    if (cfg.pages) {
      personal = initPages({ host: root, snd, burst, onEvent, candid: initCandid({ host: root, camera, snd, burst, onPhoto }),
        feedback: onFeedback && initFeedback({ host: root, snd, burst, onEvent, onSend: onFeedback }) });
      root.querySelector('.gf-personal').addEventListener('click', (e) => { e.stopPropagation(); hideNote(); setTimeout(() => open && !closing && personal.show(), 280); });
    }
    if (onMessage) {
      root.querySelector('.gf-write').addEventListener('click', showReply);
      root.querySelector('.gf-writeback').addEventListener('click', (e) => { e.stopPropagation(); hideNote(); setTimeout(showReply, 280); });
      root.querySelector('.gf-replyclose').addEventListener('click', hideReply);
      root.querySelector('.gf-msgpop').addEventListener('click', (e) => { if (e.target.classList.contains('gf-msgpop')) hideReply(); });
      const ta = root.querySelector('.gf-replytext');
      ta.addEventListener('input', () => {
        root.querySelector('.gf-replycount').textContent = `${ta.value.length} / 1000`;
        root.querySelector('.gf-replyerr').textContent = '';
      });
      root.querySelector('.gf-reply').addEventListener('submit', sendReply);
    }
    addEventListener('keydown', (e) => {
      if (!open) return;
      e.stopImmediatePropagation(); // the app's own shortcuts sleep while this is up
      personal?.key(e.key);
      if (e.key === 'Escape') {
        if (personal?.open) personal.escape();
        else if (onMessage && !root.querySelector('.gf-msgpop').hidden) hideReply();
        else if (!root.querySelector('.gf-notepop').hidden) hideNote();
        else close();
      }
    }, true);
  }

  function step(name) {
    root.dataset.step = name;
    for (const s of root.querySelectorAll('.gf-step')) s.classList.toggle('show', s.dataset.step === name);
  }

  // at: 'rate' (the stars; once rated, the gift instead) or 'gift' (the present; once opened, its bouquet)
  async function show(at = 'rate') {
    if (open) return;
    open = true;
    visit++;
    cfg = cfg || await loadGiftConfig();
    if (!root) build();
    if (!rating) root.querySelectorAll('.gf-star').forEach((s) => { s.classList.remove('on', 'pop'); s.setAttribute('aria-checked', 'false'); s.disabled = false; });
    root.querySelector('.gf-thanks').innerHTML = '&nbsp;';
    root.querySelector('.gf-box').className = 'gf-box';
    root.querySelector('.gf-box').disabled = false;
    root.querySelector('.gf-bqsvg').replaceChildren();
    root.querySelector('.gf-notepop').hidden = true;
    personal?.reset();
    root.classList.remove('opened', 'low', 'high');
    root.querySelector('.gf-petals').replaceChildren();
    onOpen();
    root.hidden = false;
    requestAnimationFrame(() => {
      root.classList.add('in');
      if (at === 'rate' && !rating) step('rate');
      else if (opened) showBouquet();
      else showGift();
    });
    snd('swish', 0.35);
  }

  // the wrapped present, with words to match the stars (or "maybe later")
  function showGift() {
    const high = rating > cfg.threshold;
    const words = high ? cfg.high : rating ? cfg.low : cfg.later;
    root.classList.toggle('high', high);
    root.classList.toggle('low', !high);
    root.querySelector('.gf-title').textContent = words.title;
    root.querySelector('.gf-sub').textContent = words.sub;
    root.querySelector('.gf-hint').textContent = high ? words.hint : '';
    root.querySelector('.gf-open .word').textContent = cfg.low.open;
    root.querySelector('.gf-skip .word').textContent = cfg.low.skip;
    step('gift');
    if (high) { snd('tada'); burst(innerWidth / 2, innerHeight * 0.3, 40); }
    else snd('crinkle', 4, 0.1);
  }

  function showBouquet() {
    root.classList.add('opened');
    step('bouquet');
    root.querySelector('.gf-bqsvg').replaceChildren(bouquetSVG());
    petals(reduced() ? 10 : 34);
  }

  async function rate(n) {
    if (rating) return;
    rating = n;
    const v = visit;
    onEvent('rating', { stars: n });
    const stars = [...root.querySelectorAll('.gf-star')];
    stars.forEach((s, i) => { s.classList.toggle('on', i < n); s.setAttribute('aria-checked', i === n - 1 ? 'true' : 'false'); s.disabled = true; });
    for (let i = 0; i < n; i++) { setTimeout(() => { stars[i].classList.add('pop'); snd('boop'); }, i * 90); }
    root.querySelector('.gf-thanks').textContent = cfg.rating.thanks[n - 1] || '';
    await sleep(reduced() ? 300 : 1100);
    if (v !== visit) return; // closed meanwhile
    if (opened) close(); // rated after opening the present: just the thank you
    else showGift();
  }

  async function openBox() {
    const box = root.querySelector('.gf-box');
    if (box.disabled) return;
    box.disabled = true;
    opened = true;
    const v = visit;
    onEvent('gift_open', rating ? { stars: rating } : {});
    root.classList.add('opened');
    const fast = reduced();
    box.classList.add('shake');
    snd('rattle', 0.7);
    await sleep(fast ? 50 : 700);
    if (v !== visit) return;
    box.classList.remove('shake');
    box.classList.add('pop');
    snd('untie');
    setTimeout(() => snd('pop'), 120);
    const r = box.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.4, 90);
    await sleep(fast ? 50 : 650);
    if (v !== visit) return;
    snd('tada');
    showBouquet();
  }

  function burst(x, y, n) {
    const host = root.querySelector('.gf-burst');
    const colors = ['#c3303a', '#f2c14e', '#f29bab', '#6b9a4f', '#fffaf0', '#d8404a'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      const a = rnd(0, Math.PI * 2), d = rnd(80, 340);
      p.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 120}px;--r:${rnd(-540, 540)}deg;--c:${colors[i % colors.length]};--t:${rnd(0.9, 1.6)}s;--w:${rnd(6, 12)}px`;
      if (i % 4 === 0) p.className = 'round';
      host.appendChild(p);
      setTimeout(() => p.remove(), 1800);
    }
  }

  function petals(n) {
    const host = root.querySelector('.gf-petals');
    const colors = ['#f29bab', '#f6a68a', '#c3303a', '#fffdf6', '#f08aa0'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.cssText = `left:${rnd(-5, 100)}vw;--c:${colors[i % colors.length]};--t:${rnd(6, 12)}s;--d:${rnd(0, 6)}s;--x:${rnd(-120, 120)}px;--s:${rnd(0.6, 1.3)};--r:${rnd(-360, 360)}deg`;
      host.appendChild(p);
    }
  }

  function showNote() {
    const pop = root.querySelector('.gf-notepop');
    onEvent('note_read');
    pop.hidden = false;
    root.classList.add('reading');
    snd('peel');
    typeText(root.querySelector('.gf-text'), cfg.note.text);
    setTimeout(() => root.querySelector('.gf-noteclose').focus({ preventScroll: true }), 50);
  }

  function hideNote() {
    typing?.finish();
    const pop = root.querySelector('.gf-notepop');
    pop.classList.add('out');
    root.classList.remove('reading');
    snd('swish', 0.3);
    setTimeout(() => { pop.hidden = true; pop.classList.remove('out'); }, 260);
  }

  // ---- leave a message: a little letter back ----
  function showReply() {
    const pop = root.querySelector('.gf-msgpop');
    root.querySelector('.gf-replybody').hidden = false;
    root.querySelector('.gf-sent').hidden = true;
    root.querySelector('.gf-replyerr').textContent = '';
    pop.hidden = false;
    root.classList.add('reading');
    snd('peel');
    onEvent('message_open');
    setTimeout(() => root.querySelector('.gf-replytext').focus({ preventScroll: true }), 80);
  }
  function hideReply() {
    const pop = root.querySelector('.gf-msgpop');
    if (pop.hidden) return;
    pop.classList.add('out');
    root.classList.remove('reading');
    snd('swish', 0.3);
    setTimeout(() => { pop.hidden = true; pop.classList.remove('out'); }, 260);
  }
  async function sendReply(e) {
    e.preventDefault();
    const ta = root.querySelector('.gf-replytext');
    const btn = root.querySelector('.gf-send');
    const text = ta.value.trim();
    if (!text) { root.querySelector('.gf-replyerr').textContent = 'write something first'; ta.focus(); return; }
    btn.disabled = true;
    btn.querySelector('.word').textContent = 'sending…';
    try {
      await onMessage(text, rating || null);
      ta.value = '';
      root.querySelector('.gf-replycount').textContent = '0 / 1000';
      root.querySelector('.gf-replybody').hidden = true;
      root.querySelector('.gf-sent').hidden = false;
      snd('pop');
      const r = root.querySelector('.gf-reply').getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 36);
      root.querySelector('.gf-write .word').textContent = 'write another';
      setTimeout(hideReply, 1900);
    } catch (err) {
      root.querySelector('.gf-replyerr').textContent = err.message || 'couldn’t send it. try again?';
    } finally {
      btn.disabled = false;
      btn.querySelector('.word').textContent = 'send';
    }
  }

  // writes the note out letter by letter (a tap on the letter finishes it at once).
  // The full text sits invisibly underneath, so the letter is its final size from the start.
  function typeText(node, text) {
    typing?.finish();
    const letter = root.querySelector('.gf-letter');
    root.querySelector('.gf-ghost').textContent = text;
    letter.classList.remove('done');
    node.textContent = '';
    let i = 0, done = false, timer = 0;
    const finish = () => { if (done) return; done = true; clearTimeout(timer); clearInterval(timer); node.textContent = text; letter.classList.add('done'); typing = null; };
    typing = { finish };
    if (reduced()) return finish();
    // wait for the letter to land before the pen moves
    timer = setTimeout(() => {
      timer = setInterval(() => {
        i += 1;
        node.textContent = text.slice(0, i);
        if (i >= text.length) finish();
      }, 28);
    }, 450);
  }

  function close() {
    if (!open || closing) return;
    closing = true;
    visit++;
    typing?.finish();
    root.classList.remove('in');
    snd('swish', 0.3);
    setTimeout(() => {
      root.hidden = true;
      root.querySelector('.gf-petals').replaceChildren();
      root.querySelector('.gf-burst').replaceChildren();
      open = false;
      closing = false;
      onClose({ rating, opened });
    }, 350);
  }

  return { show, close, get open() { return open; }, get rating() { return rating; }, get opened() { return opened; } };
}
