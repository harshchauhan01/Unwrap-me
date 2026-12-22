// The countdown: when the admin set a day for this person, the present stays shut until then. The server holds
// back the note, the shop and everything else meanwhile; this is just the waiting.
import { me, track, logout } from './session.js';
import { giftSVG } from './gift.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOPES = ['no peeking!', 'hey! not yet ♡', 'patience…', 'it heard that', 'soon, soon', 'shaking won’t help ♡'];

export let locked = false;

me.then((who) => {
  if (!who || !(who.opensIn > 0)) return;
  locked = true;
  let until = Date.now() + who.opensIn; // counted from the server's clock, not this device's
  const root = document.createElement('section');
  root.className = 'lock';
  root.setAttribute('aria-label', 'your present opens soon');
  root.innerHTML = `
    <div class="paper-card">
      <i class="tape a"></i><i class="tape b"></i>
      <h2>not yet, ${esc(who.name)}!</h2>
      <p class="sub">your present opens in</p>
      <button class="lock-box" type="button" aria-label="shake the present">${giftSVG()}</button>
      <p class="lock-nope" aria-live="polite">&nbsp;</p>
      <div class="lock-count" role="timer">${['days', 'hours', 'minutes', 'seconds'].map((u) => `<span><b data-u="${u}">0</b><small>${u}</small></span>`).join('')}</div>
      <p class="lock-when"></p>
      <button class="lock-out" type="button">log out</button>
    </div>`;
  document.body.appendChild(root);
  document.body.classList.add('is-locked');

  const when = () => { root.querySelector('.lock-when').textContent = new Date(until).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); };
  const put = (u, n) => {
    const b = root.querySelector(`[data-u="${u}"]`), t = String(n).padStart(2, '0');
    if (b.textContent === t) return;
    b.textContent = t;
    b.classList.remove('tick');
    void b.offsetWidth;
    b.classList.add('tick');
  };
  // asks again now and then: the admin may have moved the day, or opened it
  let asking = false;
  const check = async () => {
    if (asking) return;
    asking = true;
    const now = await fetch('/api/me', { credentials: 'same-origin' }).then((r) => (r.status === 401 ? {} : r.ok ? r.json() : null)).catch(() => null);
    asking = false;
    if (!now) return;
    if (!(now.opensIn > 0)) return location.reload();
    until = Date.now() + now.opensIn;
    when();
  };
  let lastCheck = Date.now();
  const tick = () => {
    const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    put('days', Math.floor(s / 86400));
    put('hours', Math.floor(s / 3600) % 24);
    put('minutes', Math.floor(s / 60) % 60);
    put('seconds', s % 60);
    if (Date.now() - lastCheck > (s ? 60000 : 2000)) { lastCheck = Date.now(); check(); }
  };
  when();
  tick();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); check(); } });

  let shakes = 0;
  const box = root.querySelector('.lock-box');
  box.addEventListener('click', () => {
    if (!shakes) track('peek_early');
    root.querySelector('.lock-nope').textContent = NOPES[shakes++ % NOPES.length];
    box.classList.remove('shake');
    void box.offsetWidth;
    box.classList.add('shake');
  });
  root.querySelector('.lock-out').addEventListener('click', logout);
});
