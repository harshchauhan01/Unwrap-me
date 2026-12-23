// Make a wish: close your eyes for three seconds (the camera sees it), a shooting star goes by, and you write it
// down for santa (whoever made the gift): both buttons send it to them. "never mind" closes it and sends nothing. Styles: christmas.css.

export const WISH = {
  ask: 'close your eyes and make a wish',
  sub: 'keep them closed until you hear the chime',
  keep: 'keep them closed…',
  noFace: 'let the camera see your face',
  ready: 'i’ve made my wish',
  star: 'a shooting star!',
  write: 'what did you wish for?',
  who: 'only you and santa will know',
  placeholder: 'i wish for…',
  stars: 'tell the stars',
  starsSent: 'your wish is on its way ♡',
  santa: 'tell only santa',
  santaSent: 'only santa knows now',
  never: 'never mind',
  back: 'back',
  seconds: 3,
  max: 300,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** eyes() → { seen, closed }. onSend(text) → { saved }, throws with a friendly message. */
export function initWish({ eyes, getSound = () => null, onSend, onOpen = () => {}, onClose = () => {} }) {
  const el = document.createElement('section');
  el.className = 'wish';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'make a wish');
  el.innerHTML = `<div class="wish-sky" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37.7) % 100}%;top:${(i * i * 7.3) % 62}%;animation-delay:${(i % 7) * -0.5}s"></i>`).join('')}<b class="wish-star"></b></div><div class="wish-card"></div>`;
  document.body.append(el);
  const card = el.querySelector('.wish-card');
  const word = (w) => `<span class="word">${w}</span>`;
  let run = 0, timer = null, back = null;

  const chime = () => { const s = getSound(); if (s) [784, 988, 1175, 1568, 1976].forEach((f, i) => s.tone(s.t + i * 0.11, f, f, 0.7, 0.07, 'sine')); };
  function show(step, html) { el.dataset.step = step; card.innerHTML = html; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }

  function open() {
    if (!el.hidden) return;
    back = document.activeElement;
    run++;
    el.hidden = false;
    onOpen();
    show('eyes', `<div class="wish-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="on" cx="50" cy="50" r="44" pathLength="100"/></svg><span aria-hidden="true">✦</span></div>
      <h2>${WISH.ask}</h2><p class="wish-sub" aria-live="polite">${WISH.sub}</p>
      <div class="wish-acts"><button class="wish-link" data-ready type="button">${WISH.ready}</button><button class="wish-link" data-close type="button">${WISH.back}</button></div>`);
    card.querySelector('[data-ready]').focus({ preventScroll: true });
    watch();
  }
  // counts how long both eyes are closed (a quick flicker doesn't start it over)
  function watch() {
    let closed = 0, openFor = 0, last = performance.now(), ticks = 0;
    const ring = card.querySelector('.on'), sub = card.querySelector('.wish-sub');
    clearInterval(timer);
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000), e = eyes();
      last = now;
      if (e.seen && e.closed) { closed += dt; openFor = 0; } else if ((openFor += dt) > 0.35) { closed = 0; ticks = 0; }
      ring.style.strokeDashoffset = String(100 - Math.min(100, (closed / WISH.seconds) * 100));
      const say = !e.seen ? WISH.noFace : closed > 0.3 ? WISH.keep : WISH.sub;
      if (sub.textContent !== say) sub.textContent = say;
      if (Math.floor(closed) > ticks && closed < WISH.seconds) { ticks++; getSound()?.tick(false); }
      if (closed >= WISH.seconds) star();
    }, 50);
  }
  async function star() {
    clearInterval(timer);
    const me = ++run;
    chime();
    show('star', `<h2>${WISH.star}</h2>`);
    await sleep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 2100);
    if (me !== run) return;
    show('write', `<form><h2>${WISH.write}</h2><p class="wish-sub">${WISH.who}</p>
      <textarea maxlength="${WISH.max}" rows="3" placeholder="${WISH.placeholder}" aria-label="${WISH.write}"></textarea><p class="wish-err" role="alert"></p>
      <div class="wish-acts"><button class="b" data-tape="candy" type="submit">${word(WISH.stars)}</button><button class="b" data-tape="gingham" data-santa type="submit">${word(WISH.santa)}</button></div><button class="wish-link" data-close type="button">${WISH.never}</button></form>`);
    card.querySelector('textarea').focus({ preventScroll: true });
  }
  async function done(text) {
    const me = ++run;
    chime();
    show('done', `<h2>${text}</h2>`);
    await sleep(2600);
    if (me === run) close();
  }
  function close() {
    if (el.hidden) return;
    run++;
    clearInterval(timer);
    el.hidden = true;
    card.replaceChildren();
    onClose();
    if (back?.isConnected) back.focus({ preventScroll: true });
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('ready' in b.dataset) star();
    else if ('close' in b.dataset) close();
  });
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = card.querySelector('textarea').value.trim(), err = card.querySelector('.wish-err'), acts = card.querySelectorAll('button');
    if (!text) { err.textContent = 'write your wish first'; return; }
    const me = run, sent = e.submitter && 'santa' in e.submitter.dataset ? WISH.santaSent : WISH.starsSent;
    err.textContent = '';
    acts.forEach((b) => { b.disabled = true; });
    try {
      const r = await onSend(text);
      if (me === run) done(r?.saved === false ? 'just a preview: wishes from people are saved ♡' : sent);
    } catch (ex) {
      if (me !== run) return;
      err.textContent = ex.message;
      acts.forEach((b) => { b.disabled = false; });
    }
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); return close(); }
    if (e.key !== 'Tab') return;
    const all = [...card.querySelectorAll('button, textarea')].filter((x) => !x.disabled), i = all.indexOf(document.activeElement);
    if (!all.length) return;
    if (i < 0 || (e.shiftKey ? i === 0 : i === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  });
  return { open, close, get shown() { return !el.hidden; } };
}
