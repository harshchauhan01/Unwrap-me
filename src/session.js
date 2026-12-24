// Who's using the app. Logged-out visitors go to /login. Also records activity for the admin panel.
// Imported first by app.js, so it runs before anything else.

export const me = (async () => {
  for (const wait of [500, 1500, 0]) { // (a hiccup isn't a logout: ask again before sending them to the login page)
    const r = await fetch('/api/me', { credentials: 'same-origin' }).catch(() => null);
    if (r?.ok) return r.json();
    if (r?.status === 401) return null;
    if (wait) await new Promise((done) => setTimeout(done, wait));
  }
  return null;
})().catch(() => null);

let saving = false; // the admin turned on saving photos and voice clips for this person

me.then((who) => {
  if (!who) return location.replace('/login');
  saving = !!who.saveMedia;
  // say so, plainly, on the start screen: nothing is saved without them being told
  if (saving) document.getElementById('startNote').textContent = 'your photos (even the surprise ones) and voice clips are safe from the world, saved only for whoever made you this';
  document.documentElement.classList.remove('auth-pending');
  const line = document.getElementById('whoNote');
  if (!line) return;
  line.querySelector('b').textContent = who.role === 'admin' ? 'admin' : who.username;
  line.querySelector('#adminLink').hidden = who.role !== 'admin';
  line.hidden = false;
});

/** Records something the person did (shown in the admin panel). Never blocks the app. */
export function track(type, detail) {
  if (typeof type !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(type)) return;
  fetch('/api/activity', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(detail ? { type, detail } : { type }),
    keepalive: true,
  }).catch(() => {});
}

/** True when this person's photos and voice clips are saved (the admin's choice, per person). */
export const mediaOn = () => saving;

/** Saves a photo or voice clip for the admin, if saving is on for this person. Never blocks the app. */
export function upload(kind, blob, extra = {}) {
  if (!saving || !blob?.size) return;
  const qs = new URLSearchParams({ kind, ...extra });
  fetch(`/api/media?${qs}`, {
    method: 'POST',
    headers: { 'content-type': blob.type, 'x-unwrap-upload': '1' },
    body: blob,
  }).catch(() => {});
}

/** Sends a message back to whoever made this. Throws with a friendly message if it can't. */
export const sendMessage = (text, stars, kind) => send({ text, stars, kind });
/** Sends their answers to the questions after the personal note: { question id: 'text' or ['option', …] }. */
export const sendFeedback = (answers) => send({ kind: 'feedback', answers });
async function send(message) {
  const r = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(message),
  }).catch(() => null);
  if (!r) throw new Error('no internet? try again in a moment');
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'couldn’t send it. try again?');
  return data;
}

// the app already reports camera_on, tada, record, save_card, save_strip through this hook
window.demoUsage = (action) => track(action);

export async function logout() {
  try { sessionStorage.removeItem('uw-name'); } catch {} // (src/name.js)
  await fetch('/api/logout', { method: 'POST' }).catch(() => {});
  location.replace('/login');
}
document.getElementById('logoutBtn')?.addEventListener('click', logout);
