// The login page: the gift tag is the form. Getting in tears the paper open.
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const home = (role) => (role === 'admin' ? '/admin' : '/');

// already logged in? straight through
fetch('/api/me', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((me) => { if (me) location.replace(home(me.role)); }).catch(() => {});

// came from a gift link that no longer works
const linkState = new URLSearchParams(location.search).get('link');
if (linkState) {
  $('#err').textContent = {
    expired: 'this gift link has expired. ask for a new one, or log in below ♡',
    used: 'this gift link has been used up. ask for a new one, or log in below ♡',
  }[linkState] || 'this gift link doesn’t work any more. ask for a new one, or log in below ♡';
  history.replaceState(null, '', '/login');
}

// snow
const snow = $('.snow');
for (let i = 0; i < (reduced ? 0 : 46); i++) {
  const s = document.createElement('i');
  const size = 2 + Math.random() * 5;
  s.style.cssText = `left:${Math.random() * 100}vw;width:${size}px;height:${size}px;--t:${7 + Math.random() * 9}s;--d:${-Math.random() * 14}s;--x:${(Math.random() - 0.5) * 140}px;opacity:${0.45 + Math.random() * 0.5}`;
  snow.appendChild(s);
}

// show / hide the secret word
$('#peek').addEventListener('click', () => {
  const pw = $('#password');
  const show = pw.type === 'password';
  pw.type = show ? 'text' : 'password';
  $('#peek').setAttribute('aria-pressed', String(show));
  $('#peek').setAttribute('aria-label', show ? 'hide the secret word' : 'show the secret word');
  pw.focus();
});

function oops(msg) {
  $('#err').textContent = msg;
  const tag = $('.tag');
  tag.classList.remove('shake');
  void tag.offsetWidth; // restart the animation
  tag.classList.add('shake');
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = $('#username').value.trim();
  const password = $('#password').value;
  if (!username) return oops('who is this present for? type your name');
  if (!password) return oops('and the secret word ♡');
  $('#err').textContent = '';
  const go = $('#go');
  go.disabled = true;
  go.querySelector('.word').textContent = 'checking…';
  try {
    const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'something went wrong, try again');
    // in! tear the paper open
    const msg = document.createElement('div');
    msg.className = 'opening-msg';
    msg.textContent = data.role === 'admin' ? 'hello, admin ♡' : `hi ${data.username} ♡`;
    document.body.appendChild(msg);
    document.body.classList.add('opening');
    await sleep(reduced ? 150 : 1500);
    location.replace(home(data.role));
  } catch (err) {
    oops(err.message === 'Failed to fetch' ? 'can\'t reach the present right now, try again' : err.message);
    go.disabled = false;
    go.querySelector('.word').textContent = 'unwrap ♡';
    $('#password').select();
  }
});
