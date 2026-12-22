// "photo" and "record" ask first: right now, or with a timer? And then: how many seconds?
// A little paper card above the buttons (not over your face, so you can still see yourself). Styles: timer.css.

export const TIMER = {
  photo: { title: 'take a photo', now: 'right now', later: 'with a timer' },
  video: { title: 'record a video', now: 'right now', later: 'with a timer' },
  ask: 'how many seconds?',
  quick: [3, 5, 10, 15],
  own: 'or your own:',
  go: 'start',
  max: 60,
};

/** host: the dock, the card goes right above it. onPick(kind, seconds): 0 = right now. */
export function initTimer({ dock, onPick, onSound = () => {} }) {
  let kind = null, opener = null;
  const card = document.createElement('div');
  card.className = 'tm';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  dock.before(card);

  const word = (w) => `<span class="word">${w}</span>`;
  function draw(step) {
    const t = TIMER[kind];
    card.setAttribute('aria-label', t.title);
    card.innerHTML = step === 'ask' ? `
      <p class="tm-q">${t.title}</p>
      <div class="tm-row"><button class="b" data-tape="candy" data-secs="0" type="button">${word(t.now)}</button><button class="b" data-tape="gingham" data-later type="button">${word(t.later)}</button></div>` : `
      <p class="tm-q">${TIMER.ask}</p>
      <div class="tm-row">${TIMER.quick.map((s) => `<button class="tm-s" data-secs="${s}" type="button" aria-label="${s} seconds">${s}</button>`).join('')}</div>
      <form class="tm-row tm-own" novalidate><label>${TIMER.own} <input type="number" inputmode="numeric" min="1" max="${TIMER.max}" step="1" aria-label="seconds, 1 to ${TIMER.max}"></label><button class="b" data-tape="candy" type="submit">${word(TIMER.go)}</button></form>
      <p class="tm-err" role="alert"></p>`;
    card.classList.remove('in');
    void card.offsetWidth;
    card.classList.add('in');
    card.querySelector('button').focus({ preventScroll: true });
  }
  function open(k, from) {
    if (!card.hidden && kind === k) return close();
    kind = k;
    opener = from;
    card.hidden = false;
    onSound();
    draw('ask');
  }
  function close() {
    if (card.hidden) return;
    const had = card.contains(document.activeElement);
    card.hidden = true;
    card.replaceChildren();
    if (had) opener?.focus({ preventScroll: true });
  }
  function pick(secs) { const k = kind; close(); onPick(k, secs); }

  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('later' in b.dataset) { onSound(); draw('secs'); }
    else if (b.dataset.secs) pick(Number(b.dataset.secs));
  });
  card.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Number(card.querySelector('input').value);
    if (!Number.isInteger(n) || n < 1 || n > TIMER.max) { card.querySelector('.tm-err').textContent = `a number from 1 to ${TIMER.max}`; return; }
    pick(n);
  });
  card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  // a tap anywhere else puts it away (the dock's own buttons decide for themselves)
  document.addEventListener('pointerdown', (e) => { if (!card.hidden && !card.contains(e.target) && !opener?.contains(e.target)) close(); });

  return { open, close, get shown() { return !card.hidden; } };
}
