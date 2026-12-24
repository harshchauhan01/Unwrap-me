// Feedback after the personal note: once they've read it to the last page and closed it (and seen the surprise
// photos), a little card asks if they'd like to say what they thought, then the questions open, one at a time. They are
// written per person in the admin panel (their Note tab): pick one, pick any, or write an answer. None = nothing
// asks. Each question is asked until they send their feedback once. Styles live in feedback.css.

export const FEEDBACK = {
  ask: 'you read it all!',
  sub: 'want to tell me what you thought of it?',
  yes: 'yes, sure',
  no: 'not now',
  title: 'so, tell me',
  many: 'pick as many as you like',
  write: 'write anything…',
  of: (n, all) => `${n} of ${all}`,
  next: 'next',
  back: 'back',
  send: 'send',
  sending: 'sending…',
  empty: 'answer at least one first',
  sent: 'sent!',
  thanks: 'thank you for telling me',
};

const MAX = 500;
const btn = (act, word, tape, type = 'button') => `<button class="b" data-tape="${tape}" data-fb="${act}" type="${type}"><span class="word">${word}</span></button>`;
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/** onSend({ question id: 'text' or ['option', …] }) → a promise, rejected with words to show if it couldn't be sent. */
export function initFeedback({ host, snd, burst, onEvent, onSend }) {
  let questions = [], pop = null, form = null, shownAt = 0, step = 0, steppedAt = 0, sending = false, sent = false;

  function open(node) {
    pop = make('div', 'gf-notepop pn fb');
    pop.append(node);
    pop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - shownAt < 350) return; // (a double tap on the button before it)
      const act = e.target.closest('[data-fb]')?.dataset.fb;
      if (act === 'yes') swap();
      else if (act === 'no') later();
      else if (act === 'back') go(step - 1);
      else if (e.target === pop && !(form?.isConnected && !sent && given(form))) later(); // (a tap beside it doesn't lose what they wrote)
    });
    host.append(pop);
    host.classList.add('reading');
    shownAt = performance.now();
  }

  /** The little card. list: the questions, as the server gave them. */
  function ask(list) {
    if (pop || sent || !list?.length) return;
    questions = list;
    const card = make('div', 'pn-ask fb-ask');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', FEEDBACK.sub);
    card.innerHTML = `
      <svg viewBox="0 0 120 84" aria-hidden="true"><path class="fb-bubble" d="M14 8h92q8 0 8 8v40q0 8-8 8H56L36 80l3-16H14q-8 0-8-8V16q0-8 8-8z"/><g class="fb-dots"><circle cx="40" cy="36" r="5.5"/><circle cx="60" cy="36" r="5.5"/><circle cx="80" cy="36" r="5.5"/></g></svg>
      <h2>${FEEDBACK.ask}</h2>
      <p class="sub">${FEEDBACK.sub}</p>
      <div class="actions">${btn('yes', FEEDBACK.yes, 'candy')}${btn('no', FEEDBACK.no, 'gingham')}</div>`;
    open(card);
    snd('boop');
    card.querySelector('button').focus({ preventScroll: true });
  }

  function swap() {
    pop.remove();
    pop = null;
    form ||= build(); // (reopened: the question they had got to)
    open(form);
    snd('peel');
    onEvent('feedback_open');
    form.scrollTop = 0;
    form.querySelector('.fb-title').focus({ preventScroll: true }); // (not a text box: the keyboard would jump up)
  }

  function build() {
    const f = make('form', 'fb-card');
    f.noValidate = true;
    f.setAttribute('role', 'dialog');
    f.setAttribute('aria-modal', 'true');
    f.setAttribute('aria-label', FEEDBACK.title);
    f.innerHTML = `<button class="fb-x" data-fb="no" type="button" aria-label="${FEEDBACK.no}">×</button><div class="fb-body"><h2 class="fb-title" tabindex="-1">${FEEDBACK.title}</h2><p class="fb-count"></p></div>`;
    const body = f.querySelector('.fb-body');
    questions.forEach((x, i) => {
      const set = make('fieldset', 'fb-q');
      set.dataset.id = x.id;
      set.dataset.type = x.type;
      const say = make('legend', '', x.text);
      say.tabIndex = -1;
      set.append(say);
      if (x.type === 'text') {
        const t = make('textarea', 'fb-text');
        t.rows = 2;
        t.maxLength = MAX;
        t.placeholder = FEEDBACK.write;
        t.setAttribute('aria-label', x.text);
        t.addEventListener('input', () => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; });
        set.append(t);
      } else {
        if (x.type === 'many') set.append(make('p', 'fb-hint', FEEDBACK.many));
        // each option is as wide as its words, and as many as fit share a line
        const row = make('div', 'fb-options');
        for (const o of x.options) {
          const l = make('label', 'fb-option'), c = make('input');
          c.type = x.type === 'one' ? 'radio' : 'checkbox';
          c.name = `fb${i}`;
          c.value = o;
          l.append(c, make('span', '', o));
          row.append(l);
        }
        set.append(row);
      }
      body.append(set);
    });
    const err = make('p', 'fb-err');
    err.setAttribute('role', 'alert');
    const acts = make('div', 'actions');
    acts.innerHTML = btn('back', FEEDBACK.back, 'gingham') + btn('send', FEEDBACK.send, 'candy', 'submit');
    body.append(err, acts);
    f.addEventListener('input', () => { err.textContent = ''; });
    f.addEventListener('change', (e) => { if (e.target.closest('.fb-option')) snd('pop'); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (performance.now() - steppedAt < 350) return; // (a double tap on next: it would skip a question, or send)
      if (step < questions.length - 1) go(step + 1); else send();
    });
    step = 0;
    put(f);
    return f;
  }

  /** Only the question they're on, and the buttons that fit it: back from the second on, send on the last. */
  function put(f) {
    const last = questions.length - 1;
    f.querySelectorAll('.fb-q').forEach((s, i) => { s.hidden = i !== step; });
    f.querySelector('.fb-count').textContent = last ? FEEDBACK.of(step + 1, last + 1) : '';
    f.querySelector('.fb-err').textContent = '';
    f.querySelector('[data-fb=back]').hidden = step === 0;
    f.querySelector('[data-fb=send] .word').textContent = step === last ? FEEDBACK.send : FEEDBACK.next;
  }
  function go(to) {
    if (sending || sent || to < 0 || to >= questions.length) return;
    form.classList.toggle('back', to < step);
    step = to;
    steppedAt = performance.now();
    put(form);
    form.classList.add('moved'); // (the first one comes in with the card)
    snd('swish', 0.3);
    form.scrollTop = 0;
    form.querySelector('.fb-q:not([hidden]) legend').focus({ preventScroll: true }); // the next Tab is its first option
  }

  const read = (f) => Object.fromEntries([...f.querySelectorAll('.fb-q')].map((s) => [s.dataset.id,
    s.dataset.type === 'text' ? s.querySelector('textarea').value.trim() : [...s.querySelectorAll('input:checked')].map((c) => c.value)]));
  const given = (f) => Object.values(read(f)).some((v) => v.length);

  async function send() {
    if (sending || sent) return;
    const mine = form, err = mine.querySelector('.fb-err'), b = mine.querySelector('[data-fb=send]');
    if (!given(mine)) { err.textContent = FEEDBACK.empty; return; }
    sending = true;
    b.disabled = true;
    mine.querySelector('[data-fb=back]').disabled = true;
    b.firstElementChild.textContent = FEEDBACK.sending;
    try {
      await onSend(read(mine));
      sent = true;
      const done = make('div', 'gf-sent');
      done.setAttribute('role', 'status');
      done.innerHTML = `<span class="gf-sentheart">♡</span><p>${FEEDBACK.sent}</p><small>${FEEDBACK.thanks}</small>`;
      mine.replaceChildren(done);
      if (!mine.isConnected) return; // (closed while it was on its way)
      snd('pop');
      const r = mine.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 36);
      setTimeout(() => { if (mine.isConnected) hide(); }, 1900);
    } catch (e) {
      err.textContent = e.message;
      b.disabled = false;
      mine.querySelector('[data-fb=back]').disabled = false;
      b.firstElementChild.textContent = FEEDBACK.send;
    } finally {
      sending = false;
    }
  }

  function later() {
    if (!sent && !sending) onEvent('feedback_later');
    hide();
  }
  function hide() {
    if (!pop) return;
    const mine = pop;
    pop = null;
    mine.classList.add('out');
    host.classList.remove('reading');
    snd('swish', 0.3);
    setTimeout(() => mine.remove(), 240);
  }

  return {
    ask, escape: later,
    clear() { pop?.remove(); pop = null; }, // (what they picked is kept for this visit)
    get open() { return !!pop; },
  };
}
