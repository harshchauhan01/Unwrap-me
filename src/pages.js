// The personal note: a second, more private message behind the one in the bouquet. A sealed envelope asks
// "are you sure?" first, then a little notebook opens, with pages to flip (buttons, taps, swipes or arrow
// keys). The pages are written per person in the admin panel. Styles live in pages.css.

export const PAGES = {
  button: 'personal note ♡',
  ask: 'are you sure, right?',
  sub: 'do you really want to see this message?',
  yes: 'yes, open it ♡',
  no: 'not yet',
  again: 'it won’t open. try again?',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const btn = (act, word, tape) => `<button class="b" data-tape="${tape}" data-pn="${act}" type="button"><span class="word">${word}</span></button>`;

/** host: the gift's section. snd(name, …) plays a sound, burst(x, y, n) throws confetti. */
export function initPages({ host, snd, burst, onEvent }) {
  let pages = null, at = 0, run = 0, ended = false;
  const pop = document.createElement('div');
  pop.className = 'gf-notepop pn';
  pop.hidden = true;
  host.appendChild(pop);
  const $ = (s) => pop.querySelector(s);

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
    pop.classList.add('out');
    host.classList.remove('reading');
    snd('swish', 0.3);
    setTimeout(() => { if (mine === run) reset(); }, 260);
  }
  function reset() {
    run++;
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
        const got = r.ok ? (await r.json()).pages : null;
        if (!got?.length) throw new Error();
        pages = got;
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
    ended = false;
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
    const to = at + by;
    if (to < 0 || to >= pages.length) { // nothing further that way: a little nudge
      const b = $('.pn-pages');
      b.classList.remove('nudge');
      void b.offsetWidth;
      b.classList.add('nudge');
      return;
    }
    at = to;
    snd('swish', 0.4);
    place();
  }

  pop.addEventListener('click', (e) => {
    if (e.target === pop) return hide();
    const act = e.target.closest('[data-pn]')?.dataset.pn;
    if (act === 'yes') openIt();
    else if (act === 'close') hide();
    else if (act === 'next') turn(1);
    else if (act === 'back') turn(-1);
  });

  return {
    show, hide, reset,
    get open() { return !pop.hidden; },
    key(k) { if ($('.pn-book') && (k === 'ArrowRight' || k === 'ArrowLeft')) turn(k === 'ArrowRight' ? 1 : -1); },
  };
}
