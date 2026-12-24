// The gallery: every photo taken since the page was opened (cards, strips and the surprise ones), to look at and save.
// Only this session: they're kept in the page, never fetched, and gone when it's closed or reloaded. Its button is the
// latest photo, in the top left corner. Styles live in gallery.css.

export const GALLERY = {
  button: 'gallery',
  title: 'your photos',
  sub: 'everything from this visit',
  names: { card: 'photo card', strip: 'peek strip', reading: 'caught reading' },
  save: 'save', back: 'back', close: 'close', older: 'the one before', newer: 'the next one',
};
const btn = (act, word, tape) => `<button class="b" data-tape="${tape}" data-ga="${act}" type="button"><span class="word">${word}</span></button>`;

/** button: the corner button. onSave(blob, name): puts one on their device. */
export function initGallery({ button, onOpen, onClose, onSave, onSound = () => {} }) {
  const shots = []; // { kind, blob, url, name }, oldest first
  let at = -1; // the one shown big, -1: all of them
  const el = document.createElement('section');
  el.id = 'gallery';
  el.className = 'overlay';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', GALLERY.title);
  document.body.append(el);
  const $ = (s) => el.querySelector(s);

  function add(kind, blob) {
    if (!blob?.size) return;
    const d = new Date(), two = (n) => String(n).padStart(2, '0');
    const name = `unwrap-me-${kind}-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`;
    shots.push({ kind, blob, name, url: URL.createObjectURL(blob) });
    button.querySelector('img').src = shots.at(-1).url;
    button.querySelector('b').textContent = shots.length;
    button.setAttribute('aria-label', `${GALLERY.button}, ${shots.length} photo${shots.length === 1 ? '' : 's'}`);
    button.hidden = false;
    button.classList.remove('new');
    void button.offsetWidth;
    button.classList.add('new');
    if (!el.hidden) draw();
  }

  function draw() {
    const one = shots[at];
    el.innerHTML = one ? `
      <div class="paper-card ga-one">
        <img src="${one.url}" alt="${GALLERY.names[one.kind]}">
        <div class="ga-nav"><button type="button" data-ga="older" aria-label="${GALLERY.older}" ${at === 0 ? 'disabled' : ''}>‹</button><span aria-live="polite">${at + 1} / ${shots.length}</span><button type="button" data-ga="newer" aria-label="${GALLERY.newer}" ${at === shots.length - 1 ? 'disabled' : ''}>›</button></div>
        <div class="actions">${btn('save', GALLERY.save, 'candy')}${btn('all', GALLERY.back, 'gingham')}</div>
      </div>` : `
      <div class="paper-card ga-all">
        <i class="tape a"></i><i class="tape b"></i>
        <h2>${GALLERY.title}</h2>
        <p class="sub">${GALLERY.sub}</p>
        <div class="ga-grid">${shots.map((s, i) => `<figure><button type="button" data-ga="see" data-i="${i}" aria-label="look at photo ${i + 1}, ${GALLERY.names[s.kind]}"><img src="${s.url}" alt=""></button><figcaption><span>${GALLERY.names[s.kind]}</span><button type="button" data-ga="save" data-i="${i}" aria-label="save photo ${i + 1}">${GALLERY.save}</button></figcaption></figure>`).reverse().join('')}</div>
        <div class="actions">${btn('close', GALLERY.close, 'gingham')}</div>
      </div>`;
  }
  const focus = (s) => ($(s) ?? $('[data-ga]'))?.focus({ preventScroll: true });

  function show() {
    if (!shots.length || !el.hidden) return;
    at = -1;
    draw();
    el.hidden = false;
    onOpen();
    onSound('swish', 0.3);
    focus('[data-ga=close]');
  }
  function hide() {
    if (el.hidden) return;
    el.hidden = true;
    el.replaceChildren();
    onClose();
    button.focus({ preventScroll: true });
  }
  function step(to) {
    if (to < 0 || to >= shots.length) return;
    const by = to < at ? 'older' : 'newer';
    at = to;
    draw();
    onSound('swish', 0.25);
    focus(`[data-ga=${by}]:not(:disabled)`);
  }

  button.addEventListener('click', show);
  el.addEventListener('click', (e) => {
    if (e.target === el) return at < 0 ? hide() : back();
    const b = e.target.closest('[data-ga]'), act = b?.dataset.ga;
    if (act === 'close') hide();
    else if (act === 'see') { at = +b.dataset.i; draw(); onSound('peel'); focus('[data-ga=save]'); }
    else if (act === 'all') back();
    else if (act === 'older') step(at - 1);
    else if (act === 'newer') step(at + 1);
    else if (act === 'save') { const s = shots[b.dataset.i ?? at]; onSave(s.blob, s.name); }
  });
  let from = null; // swipe through them
  el.addEventListener('pointerdown', (e) => { from = at >= 0 && e.target.tagName === 'IMG' ? e.clientX : null; });
  el.addEventListener('pointerup', (e) => { if (from !== null && Math.abs(e.clientX - from) > 40) step(at + (e.clientX < from ? 1 : -1)); from = null; });
  el.addEventListener('dragstart', (e) => e.preventDefault());
  function back() { const i = at; at = -1; draw(); focus(`[data-ga=see][data-i="${i}"]`); }

  return {
    add, show, hide,
    get open() { return !el.hidden; },
    get count() { return shots.length; },
    /** Escape and the arrow keys, while it's open. */
    key(k) {
      if (k === 'escape') return at < 0 ? hide() : back();
      if (at >= 0 && k === 'arrowleft') step(at - 1);
      if (at >= 0 && k === 'arrowright') step(at + 1);
    },
  };
}
