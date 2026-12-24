// The surprise after the personal note: while they read, the camera quietly takes a photo in the middle and one at the
// end (straight from the camera, nothing drawn on top), so it's their real expression. When the note closes, "surprise!"
// shows them. Only for people whose photos are saved (the admin's switch), and only if the camera is already on. What
// tells them is the line on the start screen, before the camera's turned on (src/session.js): keep it there. The photos
// are in their gallery too. Styles live in pages.css.

const WORDS = {
  title: 'surprise!',
  sub: 'this is your face while you were reading',
  middle: 'halfway through',
  end: 'at the very end',
  close: 'hehe, okay',
};

/** camera() → a canvas with what the camera sees, or null. onPhoto(canvas): one was taken. */
export function initCandid({ host, camera, snd, burst, onPhoto }) {
  const taken = new Set(); // each once a visit, however often they read it again
  let shots = [], pop = null, shownAt = 0, next = null;

  function take(which) {
    if (taken.has(which)) return;
    let cv = null;
    try { cv = camera(); } catch {}
    if (!cv) return;
    taken.add(which);
    shots.push({ which, cv });
    onPhoto(cv);
  }

  /** then(): what comes after it, straight away if there's nothing to show. */
  function reveal(then) {
    if (pop) return;
    if (!shots.length) return then?.();
    next = then;
    shownAt = performance.now();
    pop = document.createElement('div');
    pop.className = 'gf-notepop pn';
    pop.innerHTML = `
      <div class="pn-ask pn-reveal" role="dialog" aria-modal="true" aria-label="${WORDS.title}">
        <h2>${WORDS.title}</h2>
        <p class="sub">${WORDS.sub}</p>
        <div class="pn-shots"></div>
        <div class="actions"><button class="b" data-tape="candy" type="button"><span class="word">${WORDS.close}</span></button></div>
      </div>`;
    for (const { which, cv } of shots) {
      const f = document.createElement('figure'), cap = document.createElement('figcaption');
      cap.textContent = WORDS[which];
      f.append(cv, cap);
      pop.querySelector('.pn-shots').append(f);
    }
    shots = [];
    pop.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === pop || e.target.closest('button')) hide(); });
    host.append(pop);
    host.classList.add('reading');
    snd('shutter');
    burst(innerWidth / 2, innerHeight * 0.3, 30);
    pop.querySelector('button').focus({ preventScroll: true });
  }

  function hide() {
    if (!pop || performance.now() - shownAt < 500) return; // (the second tap on the note's "close")
    const mine = pop;
    pop = null;
    mine.classList.add('out');
    host.classList.remove('reading');
    snd('swish', 0.3);
    const then = next;
    next = null;
    setTimeout(() => { mine.remove(); if (!pop) then?.(); }, 240);
  }

  return {
    take, reveal, hide,
    clear() { shots = []; pop?.remove(); pop = next = null; },
    get open() { return !!pop; },
  };
}
