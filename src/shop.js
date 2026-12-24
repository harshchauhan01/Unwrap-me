// "want to explore more?" → are you sure? (three times) → the admin's message → the items picked for you → cart → address → the bill,
// stamped as paid by their smile (or whatever the admin wrote). Nothing is charged. Builds its own DOM; words in shop-config.js, styles in shop.css.
import { SHOP, money } from './shop-config.js';
import { me } from './session.js';
import { holly } from './filters.js';
import { billPicture, billNo, billDate, shareBill, saveBill } from './bill.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX_QTY = 10;

async function call(options) {
  const r = await fetch('/api/shop', { credentials: 'same-origin', ...options }).catch(() => null);
  if (!r) throw new Error('no internet? try again in a moment');
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'that didn’t work. try again?'), { status: r.status });
  return data;
}

export function initShop({ getSound = () => null, onOpen = () => {}, onClose = () => {}, onEvent = () => {}, onReady = () => {} } = {}) {
  let items = [], message = '';
  let asked = 0; // which "are you sure?" we're at
  const cart = new Map(); // item id → how many
  let address = {};       // kept while the page is open, so going back doesn't lose it
  let suggestion = ''; // something they'd like that isn't in the shop
  let order = null, paidBy = '', picture = null; // picture: the bill to share, a promise
  let root = null, open = false, closing = false, sending = false, view = 'sure';
  const snd = (name, ...a) => { try { getSound()?.[name]?.(...a); } catch {} };

  const load = async () => {
    ({ items, message } = await call());
    for (const id of [...cart.keys()]) if (!items.some((i) => i.id === id)) cart.delete(id);
  };
  me.then((who) => who && load().then(onReady)).catch(() => {});

  const count = () => [...cart.values()].reduce((a, b) => a + b, 0);
  const total = () => items.reduce((t, i) => t + Math.round(i.price * 100) * (cart.get(i.id) || 0), 0) / 100;
  const pic = (i) => (i.image ? `<img src="${esc(i.image)}" alt="">` : `<span>${esc(i.emoji || '🎁')}</span>`);
  const btn = (act, text, tape = 'candy', extra = '') => `<button class="b" type="button" data-act="${act}" data-tape="${tape}" ${extra}><span class="word">${esc(text)}</span></button>`;
  const stepper = (i) => `<span class="sh-qty"><button type="button" data-less="${i.id}" aria-label="one less ${esc(i.name)}">−</button><b>${cart.get(i.id)}</b><button type="button" data-more="${i.id}" aria-label="one more ${esc(i.name)}" ${cart.get(i.id) >= MAX_QTY ? 'disabled' : ''}>+</button></span>`;
  const field = (name, label, attrs = '') => `<label>${label}<input name="${name}" value="${esc(address[name])}" ${attrs}></label>`;

  const pages = {
    sure: () => `
      <h2 tabindex="-1">${esc(SHOP.sure[asked].title)}</h2><p class="sub">${esc(SHOP.sure[asked].sub)}</p>
      <div class="actions">${btn('yes', SHOP.sure[asked].yes)}${btn('close', SHOP.sure[asked].no, 'gingham')}</div>
      <p class="sh-dots" aria-hidden="true">${SHOP.sure.map((_, i) => (i <= asked ? '♥' : '♡')).join(' ')}</p>`,
    message: () => `
      <div class="sh-scroll"><p class="sh-msg" tabindex="-1">${esc(message || SHOP.message.text)}</p></div>
      <p class="sh-ask">${esc(SHOP.message.ask)}</p>
      <div class="actions">${btn('shop', SHOP.message.yes)}${btn('close', SHOP.message.no, 'gingham')}</div>`,
    shop: () => `
      <h2 tabindex="-1">${esc(SHOP.shop.title)}</h2><p class="sub">${esc(SHOP.shop.sub)}</p>
      <div class="sh-scroll sh-grid">${items.map((i) => `
        <article class="sh-item">
          <div class="sh-pic">${pic(i)}</div>
          <h3>${esc(i.name)}</h3>
          ${i.description ? `<p>${esc(i.description)}</p>` : ''}
          <div class="sh-row"><strong>${esc(money(i.price))}</strong>${cart.get(i.id) ? stepper(i) : `<button class="sh-add" type="button" data-more="${i.id}" aria-label="add ${esc(i.name)} to cart">add</button>`}</div>
        </article>`).join('') || `<p class="sh-empty">${esc(SHOP.cart.empty)}</p>`}</div>
      <div class="actions">${btn('cart', count() ? `cart (${count()}) · ${money(total())}` : 'cart')}${btn('close', 'close', 'gingham')}</div>`,
    cart: () => `
      <h2 tabindex="-1">${esc(SHOP.cart.title)}</h2><p class="sub">${esc(SHOP.cart.sub)}</p>
      <div class="sh-scroll">${count() ? `<ul class="sh-lines">${items.filter((i) => cart.get(i.id)).map((i) => `
        <li><div class="sh-pic small">${pic(i)}</div><div><b>${esc(i.name)}</b><small>${esc(money(i.price))} each</small></div>${stepper(i)}<strong>${esc(money(Math.round(i.price * 100) * cart.get(i.id) / 100))}</strong></li>`).join('')}</ul>
        <p class="sh-total"><span>total</span><strong>${esc(money(total()))}</strong></p>` : `<p class="sh-empty">${esc(SHOP.cart.empty)}</p>`}
        <label class="sh-suggest">${esc(SHOP.suggest.ask)}<textarea name="suggestion" rows="2" maxlength="500" placeholder="${esc(SHOP.suggest.hint)}">${esc(suggestion)}</textarea></label></div>
      <div class="actions">${btn('address', 'check out', 'candy', count() || suggestion.trim() ? '' : 'disabled')}${btn('shop', 'keep looking', 'gingham')}</div>`,
    address: () => `
      <h2 tabindex="-1">${esc(SHOP.address.title)}</h2><p class="sub">${esc(SHOP.address.sub)}</p>
      <form class="sh-form" novalidate>
        <div class="sh-scroll">
          ${field('name', 'name', 'maxlength="80" autocomplete="name" required')}
          ${field('phone', 'phone (if you like)', 'type="tel" maxlength="24" autocomplete="tel"')}
          <label>address<textarea name="line" rows="2" maxlength="300" autocomplete="street-address" required>${esc(address.line)}</textarea></label>
          <div class="sh-two">${field('city', 'city', 'maxlength="80" autocomplete="address-level2" required')}${field('pin', 'PIN code', 'maxlength="16" autocomplete="postal-code" required')}</div>
        </div>
        <p class="sh-err" role="alert"></p>
        <div class="actions"><button class="b" type="submit" data-tape="candy"><span class="word">see the bill</span></button>${btn('cart', 'back', 'gingham')}</div>
      </form>`,
    bill: () => `
      <div class="sh-mid"><div class="sh-scroll">
        <h2 tabindex="-1">${esc(SHOP.bill.title)}</h2>
        <p class="sh-meta">no. ${billNo(order)} · ${esc(billDate(order))}</p>
        <p class="sh-from">${esc(SHOP.bill.from)}</p>
        <p class="sh-token"><small>${esc(SHOP.bill.token)}</small><b>${esc(order.token)}</b></p>
        <p class="sh-to">for ${esc(order.address.name)}<br>${esc(order.address.line)}<br>${esc(order.address.city)} ${esc(order.address.pin)}${order.address.phone ? `<br>${esc(order.address.phone)}` : ''}</p>
        <table><tbody>${order.items.map((i) => `<tr><td>${esc(i.name)}<small>${i.qty} × ${esc(money(i.price))}</small></td><td>${esc(money(Math.round(i.price * 100) * i.qty / 100))}</td></tr>`).join('')}</tbody>
          <tfoot><tr><th scope="row">total</th><td>${esc(money(order.total))}</td></tr></tfoot></table>
        ${order.suggestion ? `<p class="sh-wish">${esc(SHOP.suggest.bill)}<b>${esc(order.suggestion)}</b></p>` : ''}
      </div><p class="sh-stamp">${esc(SHOP.bill.paid)}</p></div>
      <p class="sh-paid">${esc(SHOP.bill.by)} <b>${esc(paidBy)}</b></p>
      <p class="sh-note" role="status">${esc(SHOP.bill.note)}</p>
      <div class="actions">${btn('share', SHOP.bill.share)}${btn('save', SHOP.bill.save, 'dots')}${btn('close', SHOP.bill.done, 'gingham')}</div>`,
  };

  function draw(name, focus = true) {
    const keep = view === name ? root.querySelector('.sh-scroll')?.scrollTop : 0;
    view = name;
    root.dataset.view = name;
    root.classList.toggle('xmas', ['shop', 'cart', 'address', 'bill'].includes(name)); // christmas, from the items on
    root.querySelector('.sh-body').innerHTML = pages[name]();
    const sc = root.querySelector('.sh-scroll');
    if (sc && keep) sc.scrollTop = keep;
    if (focus) root.querySelector('h2, .sh-msg')?.focus({ preventScroll: true });
  }

  // each question (and the message) arrives its own way: see shop.css, data-enter
  function enter(name) {
    const card = root.querySelector('.paper-card');
    delete card.dataset.enter;
    void card.offsetWidth; // so the animation starts over
    card.dataset.enter = name;
  }
  function hearts() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 22; i++) {
      const h = document.createElement('i');
      h.className = 'sh-heart';
      h.textContent = '♥';
      h.style.cssText = `left:${Math.random() * 100}%;--t:${1.6 + Math.random() * 1.4}s;--d:${Math.random() * 0.5}s;--s:${18 + Math.random() * 26}px;--x:${Math.random() * 120 - 60}px;color:${['#c3303a', '#f29bab', '#f2c14e'][i % 3]}`;
      root.appendChild(h);
      setTimeout(() => h.remove(), 3600);
    }
  }
  function ask(n) {
    asked = n;
    draw('sure');
    enter(['drop', 'shake', 'spin'][n % 3]);
    if (n === 1) snd('rattle', 0.7);
    if (n === SHOP.sure.length - 1) { hearts(); snd('pop'); }
  }

  function change(id, by) {
    const n = Math.min(MAX_QTY, (cart.get(id) || 0) + by);
    if (n > 0) cart.set(id, n); else cart.delete(id);
    snd(by > 0 ? 'pop' : 'boop');
    draw(view, false);
    (root.querySelector(`[data-${by > 0 ? 'more' : 'less'}="${id}"]:not(:disabled)`) || root.querySelector(`[data-more="${id}"], [data-less="${id}"]`) || root.querySelector('h2'))?.focus({ preventScroll: true });
  }

  function readAddress() {
    const f = root.querySelector('.sh-form');
    if (f) address = Object.fromEntries(['name', 'phone', 'line', 'city', 'pin'].map((k) => [k, f.elements[k].value]));
  }

  async function checkout(form) {
    if (sending) return;
    readAddress();
    const err = root.querySelector('.sh-err');
    const missing = [...form.elements].find((e) => e.required && !e.value.trim());
    if (missing) { err.textContent = 'please fill this one in'; missing.focus(); return; }
    sending = true;
    const b = form.querySelector('[type=submit]');
    b.disabled = true;
    b.querySelector('.word').textContent = 'one moment…';
    try {
      ({ order, paidBy } = await call({
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address, suggestion, items: [...cart].map(([id, qty]) => ({ id, qty })) }),
      }));
      cart.clear();
      suggestion = '';
      drawPicture();
      if (open) { await wake(); draw('bill'); enter('unfold'); snd('tada'); setTimeout(() => { if (open && view === 'bill') snd('rattle', 0.9); }, 1050); } // (the stamp lands)
    } catch (e) {
      if (e.status === 409) await load().catch(() => {}); // the admin changed the shop meanwhile
      err.textContent = e.message;
      b.disabled = false;
      b.querySelector('.word').textContent = 'see the bill';
    } finally {
      sending = false;
    }
  }

  // the bill as a picture: made ahead, so the share menu opens right on the tap (iPhones insist on that)
  function drawPicture() {
    picture = billPicture(order, paidBy);
    picture.catch(() => {});
  }
  let passing = false;
  async function pass(act) {
    if (passing) return;
    passing = true;
    const mine = order, say = (text) => { if (view === 'bill' && order === mine) root.querySelector('.sh-note').textContent = text; };
    try {
      const slow = setTimeout(() => say(SHOP.bill.wait), 300);
      const blob = await picture.finally(() => clearTimeout(slow));
      let did = act === 'share' ? await shareBill(blob, mine) : await saveBill(blob, mine);
      const instead = did === 'no';
      if (instead) did = await saveBill(blob, mine);
      say(instead ? SHOP.bill.noShare : did === 'saved' ? SHOP.bill.saved : SHOP.bill.note);
      if (did !== 'closed') onEvent(act === 'share' && !instead ? 'shop_share' : 'shop_save');
    } catch (e) {
      console.warn('bill picture', e);
      say(SHOP.bill.failed);
      drawPicture(); // (so trying again can work)
    } finally {
      passing = false;
    }
  }

  // santa has to be woken up first (src/santa.js, fetched while they fill in the address). Whatever happens, the bill comes.
  let napping = null;
  const getNap = () => import('./santa.js');
  async function wake() {
    try {
      const { santaNap, nap } = await getNap();
      napping = nap;
      root.inert = true;
      await santaNap({ words: SHOP.nap, sound: getSound() });
    } catch (e) { console.warn('no nap', e); }
    napping = null;
    root.inert = false;
  }

  function build() {
    root = document.createElement('section');
    root.className = 'overlay sh';
    root.hidden = true;
    root.innerHTML = '<div class="paper-card" role="dialog" aria-modal="true" aria-label="a little shop"><i class="tape a"></i><i class="tape b"></i><canvas class="sh-holly" width="180" height="96" aria-hidden="true"></canvas><div class="sh-body"></div></div>';
    holly(root.querySelector('.sh-holly').getContext('2d'), 90, 52, 62);
    document.body.appendChild(root);
    root.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t || sending) return;
      if (t.dataset.more) return change(Number(t.dataset.more), 1);
      if (t.dataset.less) return change(Number(t.dataset.less), -1);
      const act = t.dataset.act;
      if (!act) return;
      if (act === 'close') return close();
      if (act === 'share' || act === 'save') return pass(act);
      readAddress();
      if (act === 'yes') {
        if (asked < SHOP.sure.length - 1) return ask(asked + 1);
        draw('message');
        enter('unfold');
        return snd('peel');
      }
      if (act === 'shop' && view === 'message') { onEvent('shop_open'); enter('drop'); }
      snd('swish', 0.3);
      if (act === 'address') getNap().catch(() => {});
      draw(act);
    });
    root.addEventListener('input', (e) => {
      if (e.target.name !== 'suggestion') return;
      suggestion = e.target.value;
      root.querySelector('[data-act=address]').disabled = !count() && !suggestion.trim(); // a suggestion alone is fine too
    });
    root.addEventListener('submit', (e) => { e.preventDefault(); checkout(e.target); });
    addEventListener('keydown', (e) => {
      if (!open) return;
      e.stopImmediatePropagation(); // the app's own shortcuts sleep while this is up
      if (napping) { if (e.key === 'Escape') napping.skip?.(); return; }
      if (e.key === 'Escape' && !sending) close();
    }, true);
  }

  function show() {
    if (open || !items.length) return;
    if (!root) build();
    open = true;
    order = null;
    load().then(() => { if (open && view === 'shop') draw('shop', false); }).catch(() => {}); // the newest items and prices
    onOpen();
    root.hidden = false;
    ask(0);
    snd('swish', 0.35);
  }

  function close() {
    if (!open || closing) return;
    closing = true;
    readAddress();
    root.classList.add('out');
    snd('swish', 0.3);
    setTimeout(() => {
      root.hidden = true;
      root.classList.remove('out');
      open = closing = false;
      onClose();
    }, 220);
  }

  return { show, close, words: SHOP, get ready() { return items.length > 0; } };
}
