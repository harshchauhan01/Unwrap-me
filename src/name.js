// "what should we call you?": asked when they press start. What they type is used until they close the tab (or log
// out); left empty, it's the name the admin set. It stays in this browser: nothing is sent. Styles: styles.css.
import { me } from './session.js';

export const NAME = {
  ask: 'what should we call you?',
  sub: 'it goes on your present ♡',
  go: 'that’s me',
  keep: (name) => (name ? `just “${name}” is fine` : 'skip'),
  max: 22, // same as the admin's "name on the wrapping"
};
const KEY = 'uw-name';
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME.max);

/** onName(name): now, and again when they pick one. ask() → true once they've answered, false if they closed it. */
export function initName({ onName }) {
  let who = null, name = '', asked = false;
  const load = () => { try { const s = JSON.parse(sessionStorage.getItem(KEY)); return s?.for === who.username ? clean(s.name) : ''; } catch { return ''; } };
  function set(n) {
    name = clean(n);
    try { if (name) sessionStorage.setItem(KEY, JSON.stringify({ for: who.username, name })); else sessionStorage.removeItem(KEY); } catch {}
    onName(name || who.name, !!name);
  }
  me.then((w) => { if (!w) return; who = w; set(load()); });

  const el = document.createElement('section');
  el.id = 'nameView';
  el.className = 'overlay';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'nameAsk');
  el.innerHTML = `<form class="paper-card" autocomplete="off">
      <i class="tape a"></i><i class="tape b"></i>
      <h2 id="nameAsk">${NAME.ask}</h2><p class="sub">${NAME.sub}</p>
      <input maxlength="${NAME.max}" aria-label="your name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go">
      <div class="actions"><button class="b" data-tape="candy" type="submit"><span class="word">${NAME.go}</span></button></div>
      <button class="name-keep" type="button"></button>
    </form>`;
  document.body.append(el);
  const input = el.querySelector('input'), keep = el.querySelector('.name-keep');
  let answer = null;
  function done(ok) {
    if (!answer) return;
    el.hidden = true;
    const tell = answer;
    answer = null;
    tell(ok);
  }
  el.addEventListener('submit', (e) => { e.preventDefault(); asked = true; set(input.value); done(true); });
  keep.addEventListener('click', () => { asked = true; set(''); done(true); });
  el.addEventListener('click', (e) => { if (e.target === el) done(false); });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); return done(false); }
    if (e.key !== 'Tab') return;
    if (e.shiftKey ? document.activeElement === input : document.activeElement === keep) { e.preventDefault(); (e.shiftKey ? keep : input).focus(); }
  });

  return {
    async ask() {
      await me;
      if (!who || asked) return !!who; // (asked already, and the camera didn't start: just try again)
      if (answer) return false;
      input.value = name;
      input.placeholder = who.name || 'your name';
      keep.textContent = NAME.keep(who.name);
      el.hidden = false;
      input.focus({ preventScroll: true });
      return new Promise((r) => { answer = r; });
    },
  };
}
