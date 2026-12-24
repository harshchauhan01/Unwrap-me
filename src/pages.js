// The personal note: a second, more private message behind the one in the bouquet. A sealed envelope asks
// "are you sure?" first, then a little notebook opens, with pages to flip (buttons, taps, swipes or arrow
// keys). The pages are written per person in the admin panel. Styles live in pages.css.

export const PAGES = {
  button: 'personal note',
  ask: 'are you sure, right?',
  sub: 'do you really want to see this message?',
  yes: 'yes, open it',
  no: 'not yet',
  again: 'it won’t open. try again?',
  // a joke on the first page they turn, each time the notebook is opened
  bored: { ask: 'wait… did you get bored?', yes: 'close it', no: 'keep reading', yay: 'yay! okay, next page' },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const btn = (act, word, tape) => `<button class="b" data-tape="${tape}" data-pn="${act}" type="button"><span class="word">${word}</span></button>`;

/** host: the gift's section. snd(name, …) plays a sound, burst(x, y, n) throws confetti. candid: src/candid.js.
 * feedback: src/feedback.js. */
export function initPages({ host, snd, burst, onEvent, candid, feedback }) {
  let pages = null, questions = [], at = 0, run = 0, ended = false, asked = false, askedAt = 0;
  const pop = document.createElement('div');
  pop.className = 'gf-notepop pn';
  pop.hidden = true;
  host.appendChild(pop);
  const $ = (s) => pop.querySelector(s);

  // a quiet photo in the middle and one at the end (shown to them after): a moment after the page is turned to, or as
  // they leave it if that's sooner
  let due = null;
  const snap = () => { if (!due) return; clearTimeout(due.timer); const { which } = due; due = null; candid.take(which); };
  function photo() {
    snap();
    const last = pages.length - 1, which = at === last ? 'end' : at === Math.floor(last / 2) ? 'middle' : null;
    if (which) due = { which, timer: setTimeout(snap, which === 'end' ? 4000 : 2500) };
  }

  function show() {
    run++;
    pop.classList.remove('out');
    pop.innerHTML = `
      <div class="pn-ask" role="dialog" aria-modal="true" aria-label="${PAGES.ask}">
        <div class="pn-env" aria-hidden="true"><i class="pn-back"></i><i class="pn-letter">♡</i><i class="pn-front"></i><i class="pn-flap"></i><i class="pn-seal">♥</i></div>
        <h2>${PAGES.ask}</h2>
        <p class="sub" aria-live="polite">${PAGES.sub}</p>
        <div class="actions">${btn('yes', PAGES.yes, 'candy')}${btn('close', PAGES.no, 'gingham')}</div>
      </div>`;
    pop.hidden = false;
    host.classList.add('reading');
    snd('rattle', 0.5);
    setTimeout(() => $('[data-pn=yes]')?.focus({ preventScroll: true }), 60);
  }

  function hide() {
    if (pop.hidden || pop.classList.contains('out')) return;
    const mine = ++run;
    if (due?.which === 'end') snap();
    pop.classList.add('out');
    host.classList.remove('reading');
    snd('swish', 0.3);
    const all = ended; // (read to the last page: then they may say what they thought)
    ended = false;
    setTimeout(() => {
      if (mine !== run) return;
      put();
      const now = run;
      candid.reveal(() => { if (all && now === run) feedback?.ask(questions); });
    }, 260);
  }
  function reset() { put(); candid.clear(); feedback?.clear(); }
  function put() {
    run++;
    clearTimeout(due?.timer);
    due = null;
    pop.hidden = true;
    pop.classList.remove('out');
    pop.replaceChildren();
  }

  async function openIt() {
    const yes = $('[data-pn=yes]'), mine = run;
    if (yes.disabled) return;
    yes.disabled = true;
    try {
      if (!pages) {
        const r = await fetch('/api/note?pages=1', { credentials: 'same-origin' });
        const got = r.ok ? await r.json() : null;
        if (!got?.pages?.length) throw new Error();
        ({ pages, questions = [] } = got);
      }
    } catch {
      if (mine !== run) return;
      $('.sub').textContent = PAGES.again;
      yes.disabled = false;
      return;
    }
    if (mine !== run) return;
    // the seal pops, the flap lifts, the letter slides up, and it becomes the notebook
    snd('untie');
    $('.pn-ask').classList.add('opening');
    const s = $('.pn-seal').getBoundingClientRect();
    burst(s.left + s.width / 2, s.top + s.height / 2, 26);
    await sleep(reduced() ? 60 : 1050);
    if (mine !== run) return;
    onEvent('personal_open');
    book();
  }

  function book() {
    at = 0;
    ended = asked = false;
    pop.innerHTML = `
      <div class="pn-book" role="dialog" aria-modal="true" aria-label="your personal note">
        <div class="pn-pages"></div>
        <div class="pn-nav">
          <button class="pn-turn" data-pn="back" type="button" aria-label="previous page">‹</button>
          <span class="pn-count" aria-live="polite"></span>
          <button class="pn-turn" data-pn="next" type="button" aria-label="next page">›</button>
        </div>
        <div class="actions">${btn('close', 'close', 'gingham')}</div>
      </div>`;
    const box = $('.pn-pages');
    pages.forEach((text, i) => {
      const p = document.createElement('article');
      p.className = 'pn-page';
      p.style.zIndex = pages.length - i;
      const t = document.createElement('p');
      t.textContent = text;
      p.appendChild(t);
      box.appendChild(p);
      // written smaller when there's a lot on the page (and it scrolls if that's still not enough)
      for (let px = 25; px > 16 && p.scrollHeight > p.clientHeight; px--) t.style.fontSize = `${px - 1}px`;
      if (p.scrollHeight <= p.clientHeight) p.classList.add('fits');
    });
    let from = null;
    box.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
    box.addEventListener('pointercancel', () => { from = null; });
    box.addEventListener('pointerup', (e) => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      from = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
      else if (Math.hypot(dx, dy) < 8) { const r = box.getBoundingClientRect(); turn(e.clientX > r.left + r.width * 0.4 ? 1 : -1); }
    });
    place();
    photo();
    snd('peel');
    setTimeout(() => $('[data-pn=next]')?.focus({ preventScroll: true }), 60);
  }

  function place() {
    pop.querySelectorAll('.pn-page').forEach((p, i) => {
      p.classList.toggle('flipped', i < at);
      p.inert = i !== at;
    });
    $('.pn-count').textContent = `${at + 1} / ${pages.length}`;
    $('[data-pn=back]').setAttribute('aria-disabled', at === 0);
    $('[data-pn=next]').setAttribute('aria-disabled', at === pages.length - 1);
    if (at === pages.length - 1 && !ended) { ended = true; onEvent('personal_end', { pages: pages.length }); }
  }

  function turn(by) {
    if ($('.pn-bored')) return;
    const to = at + by;
    if (to < 0 || to >= pages.length) { // nothing further that way: a little nudge
      const b = $('.pn-pages');
      b.classList.remove('nudge');
      void b.offsetWidth;
      b.classList.add('nudge');
      return;
    }
    if (by > 0 && !asked) return bored();
    at = to;
    snd('swish', 0.4);
    place();
    photo();
  }

  // "did you get bored?": close the note, or keep reading (which is also what Escape or a tap beside it does)
  const others = (off) => { for (const s of ['.pn-pages', '.pn-nav', '.pn-book > .actions']) $(s).inert = off; };
  function bored() {
    asked = true;
    askedAt = performance.now();
    others(true);
    const d = document.createElement('div');
    d.className = 'pn-bored';
    d.setAttribute('role', 'alertdialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', PAGES.bored.ask);
    d.innerHTML = `
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="42"/><g class="pn-sleepy"><path d="M24 44q9 7 18 0M58 44q9 7 18 0"/><ellipse cx="50" cy="68" rx="10" ry="11"/></g><g class="pn-happy"><path d="M24 46q9-11 18 0M58 46q9-11 18 0M30 62q20 24 40 0"/></g></svg>
      <h3 aria-live="polite">${PAGES.bored.ask}</h3>
      <div class="actions">${btn('stay', PAGES.bored.no, 'candy')}${btn('close', PAGES.bored.yes, 'gingham')}</div>`;
    $('.pn-book').appendChild(d);
    snd('boop');
    d.querySelector('[data-pn=stay]').focus({ preventScroll: true });
  }
  async function stay() {
    const d = $('.pn-bored'), mine = run;
    if (d.classList.contains('yay') || performance.now() - askedAt < 350) return; // (a double tap on "next" isn't an answer)
    d.classList.add('yay');
    d.querySelector('h3').textContent = PAGES.bored.yay;
    snd('pop');
    await sleep(850);
    if (mine !== run || pop.classList.contains('out')) return;
    d.remove();
    others(false);
    turn(1);
    $('[data-pn=next]').focus({ preventScroll: true });
  }

  pop.addEventListener('click', (e) => {
    const act = e.target.closest('[data-pn]')?.dataset.pn;
    if ($('.pn-bored') && !act) { if (!e.target.closest('.pn-bored')) stay(); return; }
    if (e.target === pop) return hide();
    if (act === 'yes') openIt();
    else if (act === 'close') hide();
    else if (act === 'stay') stay();
    else if (act === 'next') turn(1);
    else if (act === 'back') turn(-1);
  });

  return {
    show, hide, reset,
    escape() { if (candid.open) candid.hide(); else if (feedback?.open) feedback.escape(); else if ($('.pn-bored')) stay(); else hide(); },
    get open() { return !pop.hidden || candid.open || !!feedback?.open; },
    key(k) { if ($('.pn-book') && (k === 'ArrowRight' || k === 'ArrowLeft')) turn(k === 'ArrowRight' ? 1 : -1); },
  };
}
