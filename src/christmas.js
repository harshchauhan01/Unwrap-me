// The "christmas" panel above the buttons: face filters, snow, make a wish. It shows only what the admin left
// on for this person, and nothing in it starts by itself. (The card frames are on the photo card.) Styles: christmas.css.
import { FILTERS, Filters } from './filters.js';

export const CHRISTMAS = {
  title: 'a little christmas magic',
  none: 'just me',
  nod: 'nod your head to swap',
  snow: ['let it snow', 'stop the snow'],
  snowTip: 'shake your head to shake it off, or blow it away',
  wish: 'make a wish ✦',
  done: 'done',
};

/** getState() → { filter, snow }. */
export function initChristmas({ dock, opener, has, getState, onFilter, onSnow, onWish, onSound = () => {}, onClose = () => {} }) {
  const card = document.createElement('div');
  card.className = 'xm';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', CHRISTMAS.title);
  dock.before(card);

  function build() {
    const on = has();
    card.innerHTML = `<p class="xm-q">${CHRISTMAS.title}</p>
      ${on.filters ? `<div class="xm-faces" role="group" aria-label="face filters"><button type="button" class="xm-f" data-filter=""><i class="xm-none" aria-hidden="true"></i><span>${CHRISTMAS.none}</span></button>${FILTERS.map((f) => `<button type="button" class="xm-f" data-filter="${f.id}"><span>${f.name}</span></button>`).join('')}</div>` : ''}
      <div class="xm-row">${on.snow ? '<button class="b" data-tape="gingham" data-snow type="button"><span class="word"></span></button>' : ''}${on.wish ? `<button class="b" data-tape="candy" data-wish type="button"><span class="word">${CHRISTMAS.wish}</span></button>` : ''}<button class="b xm-done" data-tape="dots" data-done type="button"><span class="word">${CHRISTMAS.done}</span></button></div>
      <p class="xm-tip" aria-live="polite"></p>`;
    for (const b of card.querySelectorAll('.xm-f')) if (b.dataset.filter) b.prepend(Filters.thumb(b.dataset.filter));
  }
  function refresh() {
    if (card.hidden) return;
    const s = getState();
    for (const b of card.querySelectorAll('.xm-f')) b.setAttribute('aria-pressed', String(b.dataset.filter === s.filter));
    const snow = card.querySelector('[data-snow]');
    if (snow) { snow.setAttribute('aria-pressed', String(s.snow)); snow.querySelector('.word').textContent = CHRISTMAS.snow[s.snow ? 1 : 0]; }
    card.querySelector('.xm-tip').textContent = [s.filter && CHRISTMAS.nod, s.snow && CHRISTMAS.snowTip].filter(Boolean).join(' · ');
  }
  function open() {
    if (!card.hidden) return close();
    build();
    card.hidden = false;
    document.body.classList.add('xm-open'); // (on phones the other buttons step aside, so your face isn't covered)
    opener.setAttribute('aria-expanded', 'true');
    onSound();
    refresh();
  }
  function close() {
    if (card.hidden) return;
    const had = card.contains(document.activeElement);
    card.hidden = true;
    document.body.classList.remove('xm-open');
    opener.setAttribute('aria-expanded', 'false');
    onClose();
    if (had) opener.focus({ preventScroll: true });
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('filter' in b.dataset) onFilter(b.dataset.filter);
    else if ('snow' in b.dataset) onSnow(!getState().snow);
    else if ('wish' in b.dataset) return onWish();
    else return close();
    onSound();
    refresh();
  });
  card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  document.addEventListener('pointerdown', (e) => { if (!card.hidden && !card.contains(e.target) && !opener.contains(e.target)) close(); });
  return { open, close, refresh, get shown() { return !card.hidden; } };
}
