// The admin panel: a sidebar and pages (overview, people, gift links, default note, activity),
// a side panel for each person, and gift links that log someone in with one click.
import { money, SHOP } from './shop-config.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const I = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.1 4.4 1.8 5 4.4"/></svg>',
  login: '<svg viewBox="0 0 24 24"><path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M14 16l4-4-4-4M18 12H9"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8C10 4 6.5 4 6.5 6.5S10 8 12 8zm0 0c2-4 5.5-4 5.5-1.5S14 8 12 8z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8z"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg>',
  pulse: '<svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg>',
  open: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l1 12H4z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
};

// ---- talking to the server ---------------------------------------------------------------------
async function api(path, { method = 'GET', body } = {}) {
  // a dropped connection: loading something is tried again, a change isn't (it may have gone through)
  let r;
  for (let n = 0; !r; n++) {
    try {
      r = await fetch(path, {
        method, credentials: 'same-origin',
        headers: body ? { 'content-type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      if (method !== 'GET' || n >= 2) throw new Error('Can’t reach the server. Check your internet and try again.');
      await new Promise((done) => setTimeout(done, n ? 1500 : 500));
    }
  }
  if (method !== 'GET' && /\/(users|links|media)$/.test(path)) data.stale = true;
  if (r.status === 401) { location.replace('/login'); throw new Error('Please log in again'); }
  const answer = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(cap(answer.error) || `Something went wrong (${r.status})`);
  return answer;
}

/** For buttons and menus: shows what went wrong instead of doing nothing. */
const safely = (f) => (...a) => Promise.resolve(f(...a)).catch((err) => toast(err.message, 'error'));
const failed = (err, retry) => empty(I.alert, 'Couldn’t load this', err.message, `<button class="btn btn-secondary" type="button" ${retry}>Try again</button>`);

// ---- helpers ---------------------------------------------------------------------------------------
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
function ago(iso) {
  if (!iso) return 'Never';
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 45) return 'Just now';
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)}d ago`;
  return fmtDate(iso);
}
const fmtBytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(n < 10485760 ? 1 : 0)} MB`);
const fmtDur = (ms) => { const s = Math.round((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function until(iso) {
  if (!iso) return 'Never expires';
  const d = (new Date(iso) - Date.now()) / 86400000;
  if (d <= 0) return `Expired ${fmtDate(iso)}`;
  if (d < 1) return `Expires in ${Math.max(1, Math.round(d * 24))}h`;
  return `Expires in ${Math.round(d)} day${Math.round(d) === 1 ? '' : 's'}`;
}
const avatar = (name, size = '') => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<span class="adm-avatar av-${(h % 6) + 1}" ${size} aria-hidden="true">${esc(name[0] || '?')}</span>`;
};
function makePassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz', digits = '23456789';
  const pick = (set, n) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => set[x % set.length]).join('');
  return `${pick(abc, 4)}-${pick(abc, 4)}-${pick(digits, 2)}`;
}
async function copy(text, what = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  toast(what);
}
// (it's a surprise: these don't say what it is)
const loginMessage = (username, password) => `I have something for you.\n\nOpen: ${location.origin}/login\nName: ${username}\nSecret word: ${password}`;
const linkMessage = (url) => `I have something for you.\n\nJust open this link: ${url}`;

function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = `toast${type === 'error' ? ' error' : ''}`;
  t.innerHTML = `${type === 'error' ? I.alert : I.check}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, 2600);
}

// the christmas extras: everyone has them, and you can turn each one off per person
const EXTRAS = [
  ['filters', 'Face filters', 'A santa hat, a full santa beard, reindeer antlers or elf ears that follow their face. They nod to swap.'],
  ['snow', 'Falling snow', 'Snow they can turn on. It settles on them, and they can shake it off or blow it away.'],
  ['wish', 'Make a wish', 'They close their eyes for 3 seconds, then write a wish for santa. You read it under Messages and in Activity.'],
  ['frames', 'Christmas card frames', 'Festive borders they can pick for their photo card.'],
];
const ACT = {
  login: ['🔑', 'logged in'],
  peek_early: ['👀', 'tried to peek before the day'],
  camera_on: ['📷', 'turned on the camera'],
  tada: ['✨', 'got unwrapped'],
  record: ['🎬', 'recorded a video'],
  save_card: ['🖼️', 'saved their photo card'],
  save_strip: ['🎞️', 'saved a photo strip'],
  save_gallery: ['🖼️', 'saved a photo from their gallery'],
  rating: ['⭐', 'rated it'],
  rating_later: ['⏭️', 'said maybe later to the rating'],
  gift_open: ['🎁', 'opened the present'],
  gift_skip: ['🙈', 'said no thanks to the present'],
  personal_open: ['📖', 'opened their personal note'],
  personal_end: ['💞', 'read their personal note to the last page'],
  note_read: ['💌', 'read their note'],
  message_open: ['✏️', 'started writing a message'],
  message_sent: ['💬', 'left you a message'],
  wish_made: ['🌠', 'made a wish'],
  feedback_open: ['📝', 'opened the feedback questions'],
  feedback_later: ['⏭️', 'said not now to the feedback questions'],
  feedback_sent: ['📝', 'sent feedback about their personal note'],
  filter_on: ['🎅', 'tried on a christmas filter'],
  snow_on: ['❄️', 'made it snow'],
  frame_pick: ['🖼️', 'picked a christmas frame'],
  shop_open: ['🛍️', 'explored more'],
  shop_order: ['🧾', 'checked out'],
  shop_share: ['📤', 'shared their bill'],
  shop_save: ['⬇️', 'downloaded their bill'],
  admin_add_item: ['🛍️', 'added a shop item for'],
  admin_shop_message: ['💌', 'changed the shop message for'],
  admin_shop_on: ['🟢', 'turned on the shop for'],
  admin_shop_off: ['⚪', 'turned off the shop for'],
  admin_paid_by: ['🧾', 'changed who pays the bills to'],
  admin_delete_item: ['🗑️', 'removed a shop item of'],
  admin_delete_order: ['🗑️', 'deleted an order of'],
  admin_delete_message: ['🗑️', 'deleted a message from'],
  saved_photo: ['📸', 'had a photo saved'],
  saved_strip: ['🎞️', 'had a photo strip saved'],
  saved_reading: ['📖', 'had a photo saved while reading their personal note'],
  saved_voice: ['🎙️', 'had a voice clip saved'],
  admin_media_on: ['🟢', 'turned on saving photos & voice for'],
  admin_media_off: ['⚪', 'turned off saving photos & voice for'],
  admin_delete_media: ['🗑️', 'deleted saved memories of'],
  admin_create_user: ['➕', 'added'],
  admin_update_user: ['✏️', 'edited'],
  admin_pages: ['📖', 'changed the personal note of'],
  admin_questions: ['📝', 'changed the feedback questions for'],
  admin_extra_on: ['🎄', 'turned on a christmas extra for'],
  admin_extra_off: ['⚪', 'turned off a christmas extra for'],
  admin_lock: ['🔒', 'set the opening day for'],
  admin_unlock: ['🔓', 'removed the opening day for'],
  admin_delete_user: ['🗑️', 'removed'],
  admin_update_default_note: ['💌', 'changed the default note'],
  admin_create_link: ['🔗', 'created a gift link for'],
  admin_revoke_link: ['⛔', 'turned off a gift link for'],
  admin_update_link: ['🔢', 'changed the open limit of a gift link for'],
};
const ACT_GROUPS = {
  '': 'All activity',
  logins: 'Logins', ratings: 'Ratings', gifts: 'Presents & notes', messages: 'Messages', shop: 'Shop & orders', app: 'In the app', memories: 'Saved memories', admin: 'Your changes',
};
const inGroup = (a, g) => !g
  || (g === 'logins' && a.type === 'login')
  || (g === 'ratings' && a.type.startsWith('rating'))
  || (g === 'gifts' && ['gift_open', 'gift_skip', 'note_read', 'personal_open', 'personal_end'].includes(a.type))
  || (g === 'app' && ['peek_early', 'camera_on', 'tada', 'record', 'save_card', 'save_strip', 'save_gallery'].includes(a.type))
  || (g === 'memories' && a.type.startsWith('saved_'))
  || (g === 'shop' && a.type.startsWith('shop_'))
  || (g === 'messages' && (/^(message|feedback)_/.test(a.type) || a.type === 'wish_made'))
  || (g === 'admin' && a.role === 'admin');
function describe(a) {
  const [icon, text] = ACT[a.type] || ['•', a.type.replace(/_/g, ' ')];
  const d = a.detail || {};
  let more = '';
  if (a.type === 'login' && d.via === 'link') more = ` with their gift link${d.of ? ` (open ${d.open} of ${d.of})` : d.open ? ` (open ${d.open})` : ''}`;
  if (a.type === 'login' && d.early) more += ', before their day';
  if (a.type === 'rating' && d.stars) more = ` <span class="stars">${'★'.repeat(d.stars)}${'☆'.repeat(5 - d.stars)}</span>`;
  if (a.role === 'admin' && d.username) more = ` <b>${esc(d.username)}</b>`;
  if (a.type === 'shop_order') more = ` <span class="faint">${esc(d.count)} item${d.count === 1 ? '' : 's'}, ${esc(money(d.total))}${d.suggested ? ', with a suggestion' : ''}</span>`;
  if (a.type === 'wish_made' && d.text) more = `: “${esc(d.text)}”`;
  if (a.type === 'feedback_sent' && d.of) more = ` <span class="faint">(${esc(d.answered)} of ${esc(d.of)} answered)</span>`;
  if (a.type === 'admin_paid_by') more = ` “${esc(d.text)}”`;
  if (a.type.endsWith('_item') && d.name) more += ` (${esc(d.name)})`;
  if (a.type === 'admin_update_user') more += [d.password && ' (new secret word)', d.note && ' (note)'].filter(Boolean).join('');
  if (['filter_on', 'frame_pick'].includes(a.type) && d.name) more = ` <span class="faint">(${esc(d.name)})</span>`;
  if (a.type.startsWith('admin_extra_') && d.extra) more += ` (${esc(EXTRAS.find((x) => x[0] === d.extra)?.[1] ?? d.extra)})`;
  if (a.type === 'admin_lock' && d.opensAt) more += ` (${esc(fmtTime(d.opensAt))})`;
  if (a.type === 'admin_delete_media' && d.count) more += ` (${d.count})`;
  if (a.type.startsWith('saved_') && d.size) more = ` <span class="faint">${fmtBytes(d.size)}</span>`;
  if (a.type === 'admin_create_link') more += ` (${d.days ? `${d.days} day${d.days > 1 ? 's' : ''}` : 'never expires'}${d.maxUses ? `, ${d.maxUses} open${d.maxUses > 1 ? 's' : ''}` : ''})`;
  if (a.type === 'admin_update_link') more += d.maxUses ? ` (now ${d.maxUses} open${d.maxUses > 1 ? 's' : ''})` : ' (now unlimited)';
  return { icon, html: `<b>${esc(a.role === 'admin' ? 'You' : a.username)}</b> ${esc(text)}${more}` };
}
const feedItem = (a) => {
  const d = describe(a);
  return `<li><span class="dot ${a.role === 'admin' ? '' : 'user'}" aria-hidden="true">${d.icon}</span><span class="what">${d.html}</span><time datetime="${esc(a.at)}" title="${esc(fmtTime(a.at))}">${esc(ago(a.at))}</time></li>`;
};
const empty = (icon, title, text, action = '') => `<div class="empty"><i>${icon}</i><b>${esc(title)}</b><p>${esc(text)}</p>${action}</div>`;

// ---- layout: header, drawer, confirm --------------------------------------------------------------
function header(title, sub = '', actions = '') {
  $('#pageTitle').textContent = title;
  $('#pageSub').textContent = sub;
  $('#pageActions').innerHTML = actions;
  document.title = `${title} · Admin · unwrap me`;
}

function openDrawer(title, html) {
  const d = $('#drawer');
  $('#drawerTitle').textContent = title;
  $('#drawerBody').innerHTML = html;
  d.hidden = false;
  requestAnimationFrame(() => d.classList.add('in'));
  return $('#drawerBody');
}
function closeDrawer() {
  const d = $('#drawer');
  d.classList.remove('in');
  setTimeout(() => { d.hidden = true; $('#drawerBody').innerHTML = ''; }, 260);
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-close-drawer]')) closeDrawer(); });

function confirmBox({ title, text, yes = 'Delete' }) {
  return new Promise((resolve) => {
    const m = $('#confirm');
    $('#confirmTitle').textContent = title;
    $('#confirmText').textContent = text;
    $('#confirmYes').textContent = yes;
    m.hidden = false;
    requestAnimationFrame(() => m.classList.add('in'));
    $('#confirmNo').focus();
    const done = (v) => { m.classList.remove('in'); setTimeout(() => { m.hidden = true; }, 160); $('#confirmYes').onclick = $('#confirmNo').onclick = null; resolve(v); };
    $('#confirmYes').onclick = () => done(true);
    $('#confirmNo').onclick = () => done(false);
    m.onclick = (e) => { if (e.target === m) done(false); };
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#confirm').hidden) return $('#confirmNo').click();
  if (!$('#lightbox').hidden) return closePhoto();
  if (!$('#drawer').hidden) return closeDrawer();
  document.body.classList.remove('menu-open');
});

// mobile menu
$('#menuBtn').addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  $('#menuBtn').setAttribute('aria-expanded', String(open));
});
$('#scrim').addEventListener('click', () => document.body.classList.remove('menu-open'));

// ---- data -------------------------------------------------------------------------------------------
const data = { users: null, links: [], stale: false }; // stale: someone was changed since users was loaded
async function loadUsers() {
  data.stale = false;
  data.users = (await api('/api/admin/users')).users;
  $('#navPeople').textContent = data.users.length || '';
  return data.users;
}
/** For menus with everyone's name: the list from before is fine, until someone's changed. */
const knownUsers = async () => (data.users && !data.stale ? data.users : loadUsers());
async function loadLinks() {
  data.links = (await api('/api/admin/links')).links;
  $('#navLinks').textContent = data.links.filter((l) => l.active).length || '';
  return data.links;
}
/** The numbers in the sidebar, all with one request. */
async function loadStats() {
  const st = await api('/api/admin/stats');
  for (const [id, n] of [['navPeople', st.people], ['navLinks', st.activeLinks], ['navMedia', st.mediaCount], ['navMessages', st.unreadMessages], ['navOrders', st.unreadOrders]]) $(`#${id}`).textContent = n || '';
  return st;
}

// ---- pages ------------------------------------------------------------------------------------------
const views = {
  // OVERVIEW -------------------------------------------------------------------------------------
  async overview(root) {
    header('Overview', 'How your presents are doing', `<button class="btn btn-primary" data-add-person>${I.plus}Add person</button>`);
    root.innerHTML = `<div class="stack"><div class="stats">${'<div class="card stat"><div class="skeleton" style="width:60%"></div><div class="skeleton" style="width:40%;height:26px;margin-top:14px"></div></div>'.repeat(4)}</div></div>`;
    const [stats, users, { activity }] = await Promise.all([loadStats(), loadUsers(), api('/api/admin/activity?limit=8')]);
    const stat = (icon, label, value, foot) => `<div class="card stat"><div class="stat-label"><i>${icon}</i>${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`;
    root.innerHTML = `
      <div class="stack">
        <div class="stats">
          ${stat(I.users, 'People', stats.people, `${stats.peopleSeen} have opened it`)}
          ${stat(I.login, 'Logins', stats.logins7d, 'in the last 7 days')}
          ${stat(I.gift, 'Presents opened', stats.giftsOpened, `${stats.notesRead} note${stats.notesRead === 1 ? '' : 's'} read`)}
          ${stat(I.star, 'Average rating', stats.avgRating == null ? '–' : `${stats.avgRating}<small> / 5</small>`, `from ${stats.ratings} rating${stats.ratings === 1 ? '' : 's'}`)}
        </div>
        <div class="grid-2">
          <section class="card">
            <div class="card-head"><div><h2>Recent activity</h2><p>What people did most recently</p></div><a class="btn btn-ghost btn-sm" href="#/activity">View all</a></div>
            ${activity.length ? `<ul class="feed">${activity.map(feedItem).join('')}</ul>` : empty(I.pulse, 'Nothing yet', 'When people log in and open their present, it shows up here.')}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>People</h2><p>${users.length} ${users.length === 1 ? 'person' : 'people'} · ${stats.activeLinks} active gift link${stats.activeLinks === 1 ? '' : 's'}</p></div><a class="btn btn-ghost btn-sm" href="#/people">Manage</a></div>
            ${users.length ? `<ul class="feed">${users.slice(0, 6).map((u) => `
              <li style="cursor:pointer" data-open-person="${u.id}">${avatar(u.username)}<span class="what"><b>${esc(u.username)}</b><br><small class="muted">${u.lastSeenAt ? `Seen ${esc(ago(u.lastSeenAt)).toLowerCase()}` : 'Hasn’t opened it yet'}</small></span>
              ${u.linkCount ? '<span class="badge green">Link</span>' : ''}</li>`).join('')}</ul>`
              : empty(I.users, 'No one yet', 'Add the people you’re giving this to. You can write each of them their own note.', `<button class="btn btn-primary" data-add-person>${I.plus}Add your first person</button>`)}
          </section>
        </div>
      </div>`;
  },

  // PEOPLE -----------------------------------------------------------------------------------------
  async people(root) {
    header('People', 'Everyone who can open the app', `<button class="btn btn-primary" data-add-person>${I.plus}Add person</button>`);
    root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
    await loadUsers();
    const draw = (filter = '') => {
      const list = data.users.filter((u) => u.username.includes(filter.toLowerCase()) || (u.note.to || '').toLowerCase().includes(filter.toLowerCase()));
      $('#peopleRows').innerHTML = list.map((u) => `
        <tr data-open-person="${u.id}" style="cursor:pointer">
          <td><div class="who">${avatar(u.username)}<span><b>${esc(u.username)}${u.saveMedia ? ` <span class="badge green" title="Their photos and voice clips are saved" style="margin-left:4px">${u.mediaCount ? `${u.mediaCount} saved` : 'Saving'}</span>` : ''}${isLocked(u) ? ` <span class="badge amber" title="Their present stays shut until then" style="margin-left:4px">Opens ${esc(fmtTime(u.opensAt))}</span>` : ''}</b><small>Added ${esc(fmtDate(u.createdAt))}</small></span></div></td>
          <td class="hide-sm">${u.note.text ? '<span class="badge blue">Own note</span>' : '<span class="badge gray">Default note</span>'}${u.pages.length ? ` <span class="badge green" title="Their personal note, behind “are you sure?”">+ ${u.pages.length} page${u.pages.length === 1 ? '' : 's'}</span>` : ''}</td>
          <td class="hide-sm">${u.linkCount ? `<span class="badge green">${u.linkCount} active</span>` : '<span class="badge gray">None</span>'}</td>
          <td>${u.lastSeenAt ? esc(ago(u.lastSeenAt)) : '<span class="faint">Never</span>'}</td>
          <td class="num hide-sm">${u.activityCount}</td>
          <td class="actions">
            <button class="adm-icon" data-person-tab="${u.id}:links" title="Gift links" aria-label="Gift links for ${esc(u.username)}">${I.link}</button>
            <button class="adm-icon" data-person-tab="${u.id}:account" title="Edit" aria-label="Edit ${esc(u.username)}">${I.edit}</button>
            <button class="adm-icon danger" data-delete-person="${u.id}" title="Delete" aria-label="Delete ${esc(u.username)}">${I.trash}</button>
          </td>
        </tr>`).join('') || `<tr><td colspan="6">${empty(I.search, 'No matches', 'Try a different name.')}</td></tr>`;
    };
    root.innerHTML = data.users.length ? `
      <div class="card">
        <div class="toolbar"><div class="search">${I.search}<input class="input" id="peopleSearch" type="search" placeholder="Search people" aria-label="Search people"></div>
          <span class="muted" style="margin-left:auto">${data.users.length} ${data.users.length === 1 ? 'person' : 'people'}</span></div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>Person</th><th class="hide-sm">Note</th><th class="hide-sm">Gift link</th><th>Last seen</th><th class="num hide-sm">Activity</th><th></th></tr></thead>
          <tbody id="peopleRows"></tbody>
        </table></div>
      </div>` : `<div class="card">${empty(I.users, 'No one yet', 'Add the people you’re giving this to. Each gets a name and secret word, their own note, and a gift link that opens the app in one click.', `<button class="btn btn-primary" data-add-person>${I.plus}Add your first person</button>`)}</div>`;
    if (data.users.length) {
      draw();
      $('#peopleSearch').addEventListener('input', (e) => draw(e.target.value.trim()));
    }
  },

  // GIFT LINKS -------------------------------------------------------------------------------------
  async links(root) {
    header('Gift links', 'Links that open the app for someone, no login needed', `<button class="btn btn-primary" data-new-link>${I.plus}Create link</button>`);
    root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
    await Promise.all([loadLinks(), loadUsers()]);
    root.innerHTML = `
      <div class="stack">
        <div class="callout">${I.info}<span>Anyone with a gift link is logged in as that person, so send it only to them. Turn a link off at any time; deleting a person turns off all their links.</span></div>
        <div class="card">${data.links.length ? `
          <div class="table-wrap"><table class="tbl">
            <thead><tr><th>Person</th><th>Link</th><th class="hide-sm">Status</th><th class="num hide-md">Opened</th><th class="hide-md">Last opened</th><th></th></tr></thead>
            <tbody>${data.links.map(linkRow).join('')}</tbody>
          </table></div>` : empty(I.link, 'No gift links yet', data.users.length ? 'Create a link for someone and send it to them. Opening it logs them in and starts the app.' : 'Add a person first, then create their gift link.',
            data.users.length ? `<button class="btn btn-primary" data-new-link>${I.plus}Create link</button>` : `<button class="btn btn-primary" data-add-person>${I.plus}Add person</button>`)}
        </div>
      </div>`;
  },

  // DEFAULT NOTE ---------------------------------------------------------------------------------
  async note(root) {
    header('Default note', 'Shown in the bouquet to anyone without their own note (and to you)');
    const { defaultNote: n } = await api('/api/admin/settings');
    root.innerHTML = `
      <div class="grid-2">
        <section class="card">
          <div class="card-head"><div><h2>Message</h2><p>Line breaks are kept</p></div></div>
          <div class="card-body">
            <form class="form" id="defaultForm">
              <div class="row-2">
                <div class="field"><label for="dTo">To</label><input id="dTo" name="to" maxlength="60" value="${esc(n.to)}"><span class="hint">“you” becomes each person’s name</span></div>
                <div class="field"><label for="dFrom">From</label><input id="dFrom" name="from" maxlength="60" value="${esc(n.from)}"></div>
              </div>
              <div class="field"><label for="dText">Message</label><textarea id="dText" name="text" maxlength="2000" rows="9" required>${esc(n.text)}</textarea></div>
              <p class="form-error" role="alert"></p>
              <div class="form-foot"><button class="btn btn-primary" type="submit">Save note</button></div>
            </form>
          </div>
        </section>
        <section class="card">
          <div class="card-head"><div><h2>Preview</h2><p>How it looks in the app</p></div></div>
          <div class="card-body" style="padding:28px 26px 30px">${letter(n)}</div>
        </section>
      </div>`;
    livePreview($('#defaultForm'), root);
    $('#defaultForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      $('.form-error', f).textContent = '';
      try {
        await api('/api/admin/settings', { method: 'PUT', body: { defaultNote: { to: f.to.value, from: f.from.value, text: f.text.value } } });
        toast('Default note saved');
      } catch (err) {
        $('.form-error', f).textContent = err.message;
      }
    });
  },

  // ACTIVITY -----------------------------------------------------------------------------------------
  async activity(root) {
    header('Activity', 'Everything people did, newest first', `<button class="btn btn-secondary" id="actRefresh">${I.refresh}Refresh</button>`);
    root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
    await knownUsers();
    let limit = 100;
    root.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <select id="actWho" aria-label="Person"><option value="">Everyone</option>${data.users.map((u) => `<option value="${esc(u.username)}">${esc(u.username)}</option>`).join('')}</select>
          <select id="actType" aria-label="Kind of activity">${Object.entries(ACT_GROUPS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
          <span class="muted" id="actCount" style="margin-left:auto"></span>
        </div>
        <div id="actList"></div>
      </div>`;
    const draw = async () => {
      const who = $('#actWho').value, group = $('#actType').value;
      const { activity } = await api(`/api/admin/activity?limit=${limit}${who ? `&username=${encodeURIComponent(who)}` : ''}`);
      if (who !== $('#actWho').value || group !== $('#actType').value) return; // (they picked something else meanwhile)
      const list = activity.filter((a) => inGroup(a, group));
      $('#actCount').textContent = `${list.length} event${list.length === 1 ? '' : 's'}`;
      $('#actList').innerHTML = list.length
        ? `<ul class="feed">${list.map(feedItem).join('')}</ul>${activity.length >= limit && limit < 500 ? '<div class="load-more"><button class="btn btn-secondary btn-sm" id="actMore">Load more</button></div>' : ''}`
        : empty(I.pulse, 'Nothing here yet', 'Try another person or kind of activity.');
      $('#actMore')?.addEventListener('click', () => { limit = Math.min(500, limit + 150); safely(draw)(); });
    };
    $('#actWho').addEventListener('change', safely(draw));
    $('#actType').addEventListener('change', safely(draw));
    $('#actRefresh')?.addEventListener('click', safely(() => draw().then(() => toast('Up to date'))));
    await draw();
  },
};

function linkRow(l) {
  const status = `${linkBadge(l)}<div class="faint" style="font-size:12px;margin-top:3px;white-space:nowrap">${esc(opensText(l))}</div>${l.active ? `<div class="faint" style="font-size:12px">${esc(until(l.expiresAt))}</div>` : ''}`;
  return `<tr>
    <td><div class="who">${avatar(l.username)}<span><b>${esc(l.username)}</b><small>${esc(l.label || `Created ${fmtDate(l.createdAt)}`)}</small></span></div></td>
    <td>${l.url ? `<span class="mono ellipsis" title="${esc(l.url)}">${esc(l.url.replace(/^https?:\/\//, ''))}</span>` : '<span class="faint">Can’t be shown (secret changed)</span>'}</td>
    <td class="hide-sm">${status}</td>
    <td class="num hide-md">${l.useCount}${l.maxUses ? `<span class="faint"> / ${l.maxUses}</span>` : ''}</td>
    <td class="hide-md">${l.lastUsedAt ? esc(ago(l.lastUsedAt)) : '<span class="faint">Never</span>'}</td>
    <td class="actions">
      ${l.url && l.active ? `<button class="btn btn-secondary btn-sm" data-copy-link="${esc(l.url)}">${I.copy}Copy</button>` : ''}
      <button class="adm-icon danger" data-revoke-link="${l.id}" title="Turn off" aria-label="Turn off this link">${I.trash}</button>
    </td>
  </tr>`;
}

function letter(n) {
  return `<div class="letter"><div class="to">to: <span data-p="to">${esc(n.to || 'you')}</span></div><div class="body" data-p="text">${esc(n.text)}</div><div class="from">from: <span data-p="from">${esc(n.from || '')}</span></div></div>`;
}
function livePreview(form, scope) {
  const upd = () => {
    $('[data-p="to"]', scope).textContent = form.to.value || 'you';
    $('[data-p="from"]', scope).textContent = form.from.value;
    $('[data-p="text"]', scope).textContent = form.text.value || '(the default note)';
  };
  form.addEventListener('input', upd);
}

// ---- a person: the side panel ----------------------------------------------------------------------
const expiryPicker = (name) => `
  <div class="segmented" role="radiogroup" aria-label="Expires">
    ${[['', 'Never'], ['1', '1 day'], ['7', '7 days'], ['30', '30 days'], ['90', '90 days']].map(([v, t], i) => `<label><input type="radio" name="${name}" value="${v}" ${i === 0 ? 'checked' : ''}><span>${t}</span></label>`).join('')}
  </div>`;

// how many times a link can be opened
const usesPicker = (name = 'uses') => `
  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px">
    <div class="segmented" role="radiogroup" aria-label="Can be opened">
      ${[['', 'Unlimited'], ['1', '1×'], ['3', '3×'], ['5', '5×'], ['10', '10×'], ['custom', 'Custom']].map(([v, t], i) => `<label><input type="radio" name="${name}" value="${v}" ${i === 0 ? 'checked' : ''}><span>${t}</span></label>`).join('')}
    </div>
    <input class="input" type="number" name="${name}Custom" min="1" max="1000" step="1" placeholder="times" aria-label="Number of times" style="width:96px" hidden>
  </div>`;
function readUses(f, name = 'uses') {
  const v = f[name].value;
  if (v !== 'custom') return v ? Number(v) : null;
  const n = Number(f[`${name}Custom`].value);
  if (!Number.isInteger(n) || n < 1 || n > 1000) throw new Error('Enter how many times, from 1 to 1000');
  return n;
}
document.addEventListener('change', (e) => {
  const r = e.target;
  if (r.type !== 'radio' || r.name !== 'uses') return;
  const box = r.form?.querySelector('[name="usesCustom"]');
  if (!box) return;
  box.hidden = r.value !== 'custom';
  if (!box.hidden) box.focus();
});
const opensText = (l) => `Opened ${l.useCount}${l.maxUses ? ` of ${l.maxUses}` : ''} time${(l.maxUses || l.useCount) === 1 ? '' : 's'}`;
const isLocked = (u) => !!u.opensAt && new Date(u.opensAt) > new Date();
// a moment as <input type="datetime-local"> wants it: this computer's own time
const localInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function linkBadge(l) {
  if (l.expired) return '<span class="badge red">Expired</span>';
  if (l.usedUp) return '<span class="badge amber">Used up</span>';
  return '<span class="badge green">Active</span>';
}

function addPerson() {
  const body = openDrawer('Add person', `
    <form class="form" id="addForm" autocomplete="off">
      <div class="form-section">
        <h3>Login</h3>
        <div class="field"><label for="aUser">Name they log in with</label><input id="aUser" name="username" required minlength="3" maxlength="32" pattern="[A-Za-z0-9._\\-]+" autocapitalize="none" spellcheck="false" placeholder="e.g. riya"><span class="hint">3–32 letters, numbers, dots, dashes or underscores</span></div>
        <div class="field"><label for="aPass">Secret word</label><div class="input-group"><input id="aPass" name="password" required minlength="6" maxlength="128" spellcheck="false" autocomplete="new-password" value="${makePassword()}"><button class="btn btn-secondary" type="button" data-gen>${I.refresh}New</button></div><span class="hint">Only needed if they log in by hand. A gift link skips this.</span></div>
      </div>
      <div class="form-section">
        <h3>Their note</h3>
        <div class="row-2">
          <div class="field"><label for="aTo">To</label><input id="aTo" name="to" maxlength="60" placeholder="their name"></div>
          <div class="field"><label for="aFrom">From</label><input id="aFrom" name="from" maxlength="60" placeholder="you"></div>
        </div>
        <div class="field"><label for="aText">Message</label><textarea id="aText" name="text" maxlength="2000" rows="7" placeholder="Leave empty to use the default note"></textarea></div>
      </div>
      <div class="form-section">
        <h3>Memories</h3>
        ${saveSwitch(false)}
      </div>
      <div class="form-section">
        <h3>Gift link</h3>
        <label style="display:flex;gap:9px;align-items:center;font-weight:500"><input type="checkbox" name="makeLink" checked> Create a gift link that opens the app for them in one click</label>
        <div class="field"><span class="field-label">Expires</span>${expiryPicker('expiry')}</div>
        <div class="field"><span class="field-label">Can be opened</span>${usesPicker()}</div>
      </div>
      <p class="form-error" role="alert"></p>
      <div class="form-foot"><button class="btn btn-secondary" type="button" data-close-drawer>Cancel</button><button class="btn btn-primary" type="submit">Add person</button></div>
    </form>`);
  setTimeout(() => $('#aUser', body).focus(), 280);
  $('#addForm', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!f.reportValidity()) return;
    const btn = $('button[type=submit]', f);
    btn.disabled = true;
    $('.form-error', f).textContent = '';
    try {
      const uses = f.makeLink.checked ? readUses(f) : null; // checked first, so a bad number doesn't leave half a job
      const { user } = await api('/api/admin/users', { method: 'POST', body: { username: f.username.value, password: f.password.value, saveMedia: f.saveMedia.checked, note: { to: f.to.value, from: f.from.value, text: f.text.value } } });
      let link = null;
      if (f.makeLink.checked) {
        const v = f.expiry.value;
        link = (await api('/api/admin/links', { method: 'POST', body: { userId: user.id, expiresInDays: v ? Number(v) : null, maxUses: uses } })).link;
      }
      toast(`${user.username} added`);
      await refreshCurrent();
      openPerson(user.id, link ? 'links' : 'account', { created: true, password: f.password.value, link });
    } catch (err) {
      $('.form-error', f).textContent = err.message;
      btn.disabled = false;
    }
  });
}

async function openPerson(id, tab = 'account', extra = {}) {
  if (data.stale || !data.users?.find((u) => u.id === id)) await loadUsers();
  const u = data.users.find((x) => x.id === id);
  if (!u) return toast('That person no longer exists', 'error');
  const body = openDrawer(u.username, `
    <div class="who" style="margin-bottom:18px">${avatar(u.username, 'style="width:42px;height:42px;font-size:16px"')}<span><b style="font-size:16px">${esc(u.username)}</b><small>Added ${esc(fmtDate(u.createdAt))} · ${u.lastSeenAt ? `seen ${esc(ago(u.lastSeenAt)).toLowerCase()}` : 'hasn’t opened it yet'}</small></span></div>
    ${extra.created ? `<div class="callout success" style="margin-bottom:18px">${I.check}<span><b>${esc(u.username)} is ready.</b> ${extra.link ? 'Copy their gift link below and send it to them.' : 'Send them their login details, or create a gift link.'}</span></div>` : ''}
    <div class="tabs" role="tablist">
      ${[['account', 'Details'], ['note', 'Note'], ['links', 'Gift links'], ['media', 'Photos'], ['messages', 'Messages'], ['shop', 'Shop'], ['activity', 'Activity']].map(([k, t]) => `<button role="tab" type="button" data-tab="${k}" aria-selected="${k === tab}">${t}</button>`).join('')}
    </div>
    <div class="tab-panel" data-panel="account">
      ${extra.password ? `<div class="field" style="margin-bottom:18px"><span class="field-label">Login details (shown once)</span><div class="linkbox"><code>${esc(location.origin)}/login · ${esc(u.username)} · ${esc(extra.password)}</code><button class="btn btn-secondary btn-sm" type="button" data-copy-text="${esc(loginMessage(u.username, extra.password))}">${I.copy}Copy message</button></div></div>` : ''}
      <form class="form" id="accountForm" autocomplete="off">
        <div class="field"><label for="eUser">Name they log in with</label><input id="eUser" name="username" required minlength="3" maxlength="32" pattern="[A-Za-z0-9._\\-]+" autocapitalize="none" spellcheck="false" value="${esc(u.username)}"></div>
        <div class="field"><label for="ePass">New secret word</label><div class="input-group"><input id="ePass" name="password" minlength="6" maxlength="128" spellcheck="false" autocomplete="new-password" placeholder="Leave empty to keep the current one"><button class="btn btn-secondary" type="button" data-gen>${I.key}Generate</button></div><span class="hint">A new secret word logs them out everywhere (their gift links keep working).</span></div>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">Save</button></div>
      </form>
      <form class="form form-section" id="presentForm" style="margin-top:26px" novalidate>
        <h3>Their present</h3>
        <div class="field"><label for="eNick">Name on the wrapping</label><input id="eNick" name="nickname" maxlength="22" value="${esc(u.nickname)}" placeholder="${esc(u.username)}"><span class="hint">On the gift tag (“to: …”) and in the ta-da. Empty = the name they log in with. When they start, they can type another name for that visit.</span></div>
        <label class="switch"><input type="checkbox" name="lock" ${isLocked(u) ? 'checked' : ''}><span class="track" aria-hidden="true"></span><span><b>Keep it shut until a day you pick</b><small>If they come early they see a countdown. Nothing inside can be seen before then. Off = they can open it any time.</small></span></label>
        <div class="field" data-lock-when ${isLocked(u) ? '' : 'hidden'}><label for="eOpens">Opens on (your time)</label><input id="eOpens" name="opensAt" type="datetime-local" value="${isLocked(u) ? localInput(new Date(u.opensAt)) : ''}"></div>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">Save</button></div>
      </form>
      <div class="form form-section" style="margin-top:26px">
        <h3>Christmas extras</h3>
        <p class="muted" style="margin:0">Extra things to play with after the ta-da. All on by default; turn off any you don’t want ${esc(u.username)} to have. Nothing starts by itself: they pick what to use.</p>
        ${EXTRAS.map(([k, t, more]) => `<label class="switch"><input type="checkbox" data-extra="${k}" data-extra-for="${u.id}" ${u.extras?.[k] ? 'checked' : ''}><span class="track" aria-hidden="true"></span><span><b>${t}</b><small>${more}</small></span></label>`).join('')}
      </div>
      <div class="form-section" style="margin-top:26px">
        <h3>Danger zone</h3>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="muted">Remove ${esc(u.username)}, turn off their gift links and delete their saved photos, voice clips, messages, shop items and orders. Their activity stays.</span><button class="btn btn-danger btn-sm" type="button" data-delete-person="${u.id}">${I.trash}Delete</button></div>
      </div>
    </div>
    <div class="tab-panel" data-panel="note">
      <form class="form" id="noteForm">
        <div class="row-2">
          <div class="field"><label for="nTo">To</label><input id="nTo" name="to" maxlength="60" value="${esc(u.note.to)}" placeholder="${esc(u.username)}"></div>
          <div class="field"><label for="nFrom">From</label><input id="nFrom" name="from" maxlength="60" value="${esc(u.note.from)}"></div>
        </div>
        <div class="field"><label for="nText">Message</label><textarea id="nText" name="text" maxlength="2000" rows="8" placeholder="Empty = they see the default note">${esc(u.note.text)}</textarea></div>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">Save note</button></div>
      </form>
      <div style="margin-top:22px">${letter({ to: u.note.to || u.username, text: u.note.text || '(the default note)', from: u.note.from })}</div>
      <form class="form form-section" id="pagesForm" style="margin-top:26px" novalidate>
        <h3>Personal note</h3>
        <p class="muted" style="margin:0">A second, more private message. Under the note above they get a “personal note” button. It asks if they’re sure, then opens a little notebook they can flip through. No pages = no button.</p>
        <div class="pages" data-pages></div>
        <div><button class="btn" type="button" data-page-add>${I.plus}Add a page</button></div>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">Save pages</button></div>
      </form>
      <form class="form form-section" id="questionsForm" style="margin-top:26px" novalidate>
        <h3>Feedback questions</h3>
        <p class="muted" style="margin:0">After they read the personal note to its last page and close it, they’re asked if they’d like to say what they thought, then see these one at a time. They can skip any. Their answers arrive under Messages. No questions = nobody asks.</p>
        <p class="callout" data-no-pages ${u.pages.length ? 'hidden' : ''}>${esc(u.username)} has no personal note yet, so they won’t see these until you add a page above.</p>
        <div class="pages" data-questions></div>
        <div><button class="btn" type="button" data-q-add>${I.plus}Add a question</button></div>
        <p class="hint faint" style="margin:0;font-size:12.5px">Once they’ve sent their feedback, they aren’t asked the same questions again. Delete it under Messages to let them answer again.</p>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">Save questions</button></div>
      </form>
    </div>
    <div class="tab-panel" data-panel="links">
      <form class="form" id="linkForm" style="padding:16px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2)">
        <div class="field"><span class="field-label">New gift link</span><span class="hint">Opening it logs ${esc(u.username)} in and starts the app. No login needed.</span></div>
        <div class="field"><span class="field-label">Expires</span>${expiryPicker('expiry')}</div>
        <div class="field"><span class="field-label">Can be opened</span>${usesPicker()}</div>
        <div class="field"><label for="lLabel">Label (optional)</label><input id="lLabel" name="label" maxlength="60" placeholder="e.g. sent on WhatsApp"></div>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">${I.link}Create link</button></div>
      </form>
      <div id="personLinks" style="margin-top:18px"></div>
    </div>
    <div class="tab-panel" data-panel="media">
      <div class="save-box">${saveSwitch(u.saveMedia, u.id)}</div>
      <div id="personMedia" style="margin-top:18px"></div>
    </div>
    <div class="tab-panel" data-panel="messages"><div id="personMessages"></div></div>
    <div class="tab-panel" data-panel="shop"><div id="personShop"></div></div>
    <div class="tab-panel" data-panel="activity"><div id="personActivity"></div></div>`);

  const showTab = (k) => {
    $$('[role=tab]', body).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
    $$('.tab-panel', body).forEach((p) => { p.hidden = p.dataset.panel !== k; });
    const [draw, id] = {
      links: [() => drawPersonLinks(u, extra.link?.id), 'personLinks'], activity: [() => drawPersonActivity(u), 'personActivity'],
      media: [() => drawPersonMedia(u), 'personMedia'], messages: [() => drawPersonMessages(u), 'personMessages'], shop: [() => drawPersonShop(u), 'personShop'],
    }[k] ?? [];
    if (!draw) return;
    const host = $(`#${id}`, body);
    if (!host.innerHTML) host.innerHTML = '<div class="skeleton"></div>';
    draw().catch((err) => { host.innerHTML = failed(err, 'data-tab-retry'); $('[data-tab-retry]', host).onclick = () => showTab(k); });
  };
  $$('[role=tab]', body).forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  showTab(tab);

  $('#accountForm', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!f.reportValidity()) return;
    $('.form-error', f).textContent = '';
    try {
      const b = { id: u.id, username: f.username.value };
      if (f.password.value) b.password = f.password.value;
      const { user } = await api('/api/admin/users', { method: 'PATCH', body: b });
      toast('Saved');
      await refreshCurrent();
      openPerson(user.id, 'account', f.password.value ? { password: f.password.value } : {});
    } catch (err) {
      $('.form-error', f).textContent = err.message;
    }
  });
  const pf = $('#presentForm', body);
  pf.elements.lock.addEventListener('change', () => {
    $('[data-lock-when]', pf).hidden = !pf.elements.lock.checked;
    if (!pf.elements.lock.checked || pf.elements.opensAt.value) return;
    // a first guess: the coming Christmas morning
    const now = new Date(), xmas = new Date(now.getFullYear(), 11, 25);
    if (xmas <= now) xmas.setFullYear(xmas.getFullYear() + 1);
    pf.elements.opensAt.value = localInput(xmas);
  });
  pf.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('.form-error', pf).textContent = '';
    const on = pf.elements.lock.checked, v = pf.elements.opensAt.value;
    if (on && !v) { $('.form-error', pf).textContent = 'Pick a date and time'; return; }
    try {
      const was = isLocked(u) ? localInput(new Date(u.opensAt)) : '';
      const b = { id: u.id, nickname: pf.elements.nickname.value };
      if ((on ? v : '') !== was) b.opensAt = on ? new Date(v).toISOString() : null;
      const { user } = await api('/api/admin/users', { method: 'PATCH', body: b });
      Object.assign(u, { opensAt: user.opensAt, nickname: user.nickname });
      pf.elements.nickname.value = user.nickname;
      toast(isLocked(u) ? `Opens ${fmtTime(u.opensAt)}` : 'Saved. They can open it any time');
      refreshCurrent();
    } catch (err) { $('.form-error', pf).textContent = err.message; }
  });
  const nf = $('#noteForm', body);
  nf.addEventListener('input', () => {
    $('[data-p="to"]', body).textContent = nf.to.value || u.username;
    $('[data-p="from"]', body).textContent = nf.from.value;
    $('[data-p="text"]', body).textContent = nf.text.value || '(the default note)';
  });
  nf.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('.form-error', nf).textContent = '';
    try {
      await api('/api/admin/users', { method: 'PATCH', body: { id: u.id, note: { to: nf.to.value, from: nf.from.value, text: nf.text.value } } });
      toast('Note saved');
      await loadUsers();
      refreshCurrent();
    } catch (err) {
      $('.form-error', nf).textContent = err.message;
    }
  });
  // the personal note's pages: one box each, in order
  const pgf = $('#pagesForm', body), host = $('[data-pages]', pgf);
  const readPages = () => [...host.querySelectorAll('textarea')].map((t) => t.value);
  const drawPages = (list, focus = -1) => {
    host.innerHTML = list.map((t, i) => `
      <div class="field page-edit">
        <div class="page-head"><label for="pg${i}">Page ${i + 1}</label><span class="hint" data-count>${t.length} / 400</span>
          <button class="adm-icon" type="button" data-page-up="${i}" title="Move up" aria-label="Move page ${i + 1} up" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
          <button class="adm-icon" type="button" data-page-down="${i}" title="Move down" aria-label="Move page ${i + 1} down" ${i < list.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>
          <button class="adm-icon danger" type="button" data-page-del="${i}" title="Remove" aria-label="Remove page ${i + 1}">${I.trash}</button></div>
        <textarea id="pg${i}" rows="4" maxlength="400" placeholder="Write this page…">${esc(t)}</textarea>
      </div>`).join('');
    $('[data-page-add]', pgf).disabled = list.length >= 20;
    if (focus >= 0) $(`#pg${focus}`, host)?.focus();
  };
  drawPages(u.pages);
  host.addEventListener('input', (e) => { $('[data-count]', e.target.closest('.page-edit')).textContent = `${e.target.value.length} / 400`; });
  pgf.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page-add], [data-page-up], [data-page-down], [data-page-del]');
    if (!b) return;
    const list = readPages(), d = b.dataset;
    if ('pageAdd' in d) return drawPages([...list, ''], list.length);
    if ('pageDel' in d) { list.splice(Number(d.pageDel), 1); return drawPages(list); }
    const i = Number(d.pageUp ?? d.pageDown), j = 'pageUp' in d ? i - 1 : i + 1;
    [list[i], list[j]] = [list[j], list[i]];
    drawPages(list, j);
  });
  pgf.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('.form-error', pgf).textContent = '';
    try {
      const { user } = await api('/api/admin/users', { method: 'PATCH', body: { id: u.id, pages: readPages() } });
      u.pages = user.pages;
      drawPages(u.pages);
      $('[data-no-pages]', body).hidden = !!u.pages.length;
      toast(u.pages.length ? `Personal note saved (${u.pages.length} page${u.pages.length === 1 ? '' : 's'})` : 'Saved. They have no personal note now');
      await loadUsers();
      refreshCurrent();
    } catch (err) { $('.form-error', pgf).textContent = err.message; }
  });
  questionEditor($('#questionsForm', body), u);
  $('#linkForm', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    $('.form-error', f).textContent = '';
    try {
      const v = f.expiry.value;
      const { link } = await api('/api/admin/links', { method: 'POST', body: { userId: u.id, expiresInDays: v ? Number(v) : null, maxUses: readUses(f), label: f.label.value } });
      f.label.value = '';
      toast('Gift link created');
      await drawPersonLinks(u, link.id);
      loadLinks();
      refreshCurrent();
    } catch (err) {
      $('.form-error', f).textContent = err.message;
    }
  });
}

// the feedback questions after the personal note: the question, how it's answered, and its options (each as wide as its
// words, side by side, the way they'll see them)
const Q_TYPES = [['one', 'Pick one'], ['many', 'Pick any'], ['text', 'Write an answer']], MAX_Q = 10, MAX_OPT = 10;
function questionEditor(form, u) {
  const host = $('[data-questions]', form);
  const newId = () => [...crypto.getRandomValues(new Uint8Array(5))].map((n) => n.toString(16).padStart(2, '0')).join('');
  // (options are kept while the type is "write an answer", in case they change their mind)
  const read = () => $$('.q-edit', host).map((n) => ({ id: n.dataset.id, type: $('select', n).value, text: $('[data-q-text]', n).value, options: $$('[data-q-opt]', n).map((o) => o.value) }));
  const option = (o, i, j) => `<span class="q-opt"><span class="q-size"><i aria-hidden="true">${esc(o || `Option ${j + 1}`)}</i><input data-q-opt maxlength="80" value="${esc(o)}" placeholder="Option ${j + 1}" aria-label="Question ${i + 1}, option ${j + 1}"></span><button type="button" data-opt-del="${j}" title="Remove" aria-label="Remove option ${j + 1}">×</button></span>`;
  const draw = (list, focus) => {
    host.innerHTML = list.map((x, i) => `
      <div class="q-edit" data-id="${esc(x.id)}" data-at="${i}">
        <div class="page-head"><b>Question ${i + 1}</b>
          <select aria-label="How question ${i + 1} is answered">${Q_TYPES.map(([k, t]) => `<option value="${k}" ${k === x.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
          <button class="adm-icon" type="button" data-q-up title="Move up" aria-label="Move question ${i + 1} up" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
          <button class="adm-icon" type="button" data-q-down title="Move down" aria-label="Move question ${i + 1} down" ${i < list.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>
          <button class="adm-icon danger" type="button" data-q-del title="Remove" aria-label="Remove question ${i + 1}">${I.trash}</button></div>
        <div class="field"><input data-q-text maxlength="160" value="${esc(x.text)}" placeholder="e.g. ${x.type === 'text' ? 'what made you smile the most?' : 'how did it make you feel?'}" aria-label="Question ${i + 1}"></div>
        <div class="q-opts" ${x.type === 'text' ? 'hidden' : ''}>${x.options.map((o, j) => option(o, i, j)).join('')}<button class="btn btn-ghost btn-sm" type="button" data-opt-add ${x.options.length < MAX_OPT ? '' : 'disabled'}>${I.plus}Option</button></div>
        ${x.type === 'text' ? '<span class="hint faint" style="font-size:12.5px">They get a box to write in, up to 500 characters.</span>' : ''}
      </div>`).join('');
    $('[data-q-add]', form).disabled = list.length >= MAX_Q;
    if (focus) $(focus, host)?.focus();
  };
  const box = (i, s) => `.q-edit[data-at="${i}"] ${s}`, lastOption = (i, n) => box(i, `.q-opt:nth-child(${n}) input`);
  draw(u.questions);
  host.addEventListener('input', (e) => { if (e.target.matches('[data-q-opt]')) e.target.previousElementSibling.textContent = e.target.value || e.target.placeholder; });
  host.addEventListener('change', (e) => {
    if (!e.target.matches('select')) return;
    const list = read(), i = Number(e.target.closest('.q-edit').dataset.at);
    if (list[i].type !== 'text') while (list[i].options.length < 2) list[i].options.push('');
    draw(list, box(i, 'select'));
  });
  // Enter in an option goes to the next one, or adds one
  host.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches('[data-q-opt]')) return;
    e.preventDefault();
    const n = e.target.closest('.q-opt'), next = n.nextElementSibling;
    if (next.matches('.q-opt')) $('input', next).focus();
    else if (e.target.value.trim()) next.click();
  });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q-add], [data-q-up], [data-q-down], [data-q-del], [data-opt-add], [data-opt-del]');
    if (!b) return;
    const list = read(), d = b.dataset, i = Number(b.closest('.q-edit')?.dataset.at);
    if ('qAdd' in d) return draw([...list, { id: newId(), type: 'one', text: '', options: ['', ''] }], box(list.length, '[data-q-text]'));
    if ('qDel' in d) { list.splice(i, 1); return draw(list); }
    if ('optAdd' in d) { list[i].options.push(''); return draw(list, lastOption(i, list[i].options.length)); }
    if ('optDel' in d) { list[i].options.splice(Number(d.optDel), 1); return draw(list); }
    const j = 'qUp' in d ? i - 1 : i + 1;
    [list[i], list[j]] = [list[j], list[i]];
    draw(list, box(j, '[data-q-text]'));
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('.form-error', form).textContent = '';
    try {
      const { user } = await api('/api/admin/users', { method: 'PATCH', body: { id: u.id, questions: read() } });
      u.questions = user.questions;
      draw(u.questions);
      const n = u.questions.length;
      toast(n ? `Saved (${n} question${n === 1 ? '' : 's'})` : 'Saved. They won’t be asked for feedback');
      await loadUsers();
    } catch (err) { $('.form-error', form).textContent = err.message; }
  });
}

async function drawPersonLinks(u, highlightId) {
  const host = $('#personLinks');
  if (!host) return;
  const { links } = await api(`/api/admin/links?userId=${u.id}`);
  host.innerHTML = links.length ? `<div class="stack" style="gap:12px">${links.map((l) => `
    <div class="card" style="padding:14px;${l.id === highlightId ? 'border-color:var(--green);box-shadow:0 0 0 3px var(--green-soft)' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
        <span>${linkBadge(l)} <span class="faint" style="font-size:12.5px;margin-left:6px">${esc(until(l.expiresAt))} · ${l.maxUses ? `up to ${l.maxUses} open${l.maxUses === 1 ? '' : 's'}` : 'unlimited opens'}</span></span>
        <span style="display:flex;gap:2px">${l.expired ? '' : `<button class="btn btn-ghost btn-sm" type="button" data-edit-limit="${l.id}" data-limit="${l.maxUses ?? ''}">Change limit</button>`}
        <button class="adm-icon danger" data-revoke-link="${l.id}" title="Turn off" aria-label="Turn off this link">${I.trash}</button></span>
      </div>
      ${l.url ? `<div class="linkbox"><code title="${esc(l.url)}">${esc(l.url)}</code><button class="btn btn-secondary btn-sm" type="button" data-copy-link="${esc(l.url)}">${I.copy}Copy</button></div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap"><span class="faint" style="font-size:12.5px">${esc(l.label ? `${l.label} · ` : '')}${esc(opensText(l))}${l.lastUsedAt ? `, last ${esc(ago(l.lastUsedAt)).toLowerCase()}` : ''}</span>
        ${!l.active ? '' : `<span style="display:flex;gap:6px"><button class="btn btn-ghost btn-sm" type="button" data-copy-text="${esc(linkMessage(l.url))}">Copy as message</button><a class="btn btn-ghost btn-sm" href="${esc(l.url)}" target="_blank" rel="noopener" title="Opens in a new tab and logs this browser in as ${esc(u.username)}">${I.open}Try it</a></span>`}</div>`
        : '<span class="faint">This link can’t be shown any more (SESSION_SECRET changed). It still works; create a new one to copy.</span>'}
    </div>`).join('')}</div>` : empty(I.link, 'No gift links yet', `Create one above and send it to ${u.username}.`);
}

async function drawPersonActivity(u) {
  const host = $('#personActivity');
  const { activity } = await api(`/api/admin/activity?limit=100&username=${encodeURIComponent(u.username)}`);
  const mine = activity.filter((a) => a.role === 'user');
  host.innerHTML = mine.length ? `<ul class="feed" style="margin:0 -22px">${mine.map(feedItem).join('')}</ul>` : empty(I.pulse, 'Nothing yet', `${u.username} hasn’t opened their present yet.`);
}

function newLink() {
  if (!data.users?.length) return addPerson();
  const body = openDrawer('Create gift link', `
    <form class="form" id="newLinkForm">
      <div class="field"><label for="nlUser">Person</label><select id="nlUser" name="user">${data.users.map((u) => `<option value="${u.id}">${esc(u.username)}</option>`).join('')}</select></div>
      <div class="field"><span class="field-label">Expires</span>${expiryPicker('expiry')}</div>
      <div class="field"><span class="field-label">Can be opened</span>${usesPicker()}</div>
      <div class="field"><label for="nlLabel">Label (optional)</label><input id="nlLabel" name="label" maxlength="60" placeholder="e.g. sent on WhatsApp"></div>
      <p class="form-error" role="alert"></p>
      <div class="form-foot"><button class="btn btn-secondary" type="button" data-close-drawer>Cancel</button><button class="btn btn-primary" type="submit">${I.link}Create link</button></div>
    </form>`);
  $('#newLinkForm', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      const v = f.expiry.value;
      const { link } = await api('/api/admin/links', { method: 'POST', body: { userId: Number(f.user.value), expiresInDays: v ? Number(v) : null, maxUses: readUses(f), label: f.label.value } });
      toast('Gift link created');
      await refreshCurrent();
      openPerson(link.userId, 'links', { link });
    } catch (err) {
      $('.form-error', f).textContent = err.message;
    }
  });
}

// ---- messages people left -----------------------------------------------------------------------------
function setUnread(n) { $('#navMessages').textContent = n || ''; }
function messageItem(m, showWho = true) {
  const stars = m.stars ? ` <span class="stars" title="${m.stars} out of 5">${'★'.repeat(m.stars)}${'☆'.repeat(5 - m.stars)}</span>` : '';
  return `<div class="msg${m.readAt ? '' : ' unread'}" data-msg="${m.id}">
    ${showWho ? avatar(m.username) : ''}
    <div class="body">
      <div class="head">${showWho ? `<b>${esc(m.username)}</b>` : ''}${m.kind === 'wish' ? '<span class="wish-tag">🌠 Wish</span>' : m.kind === 'feedback' ? '<span class="wish-tag fb-tag">📝 Feedback</span>' : ''}${stars}<time datetime="${esc(m.createdAt)}" title="${esc(fmtTime(m.createdAt))}">${esc(ago(m.createdAt))}</time>${m.readAt ? '' : '<span class="new">New</span>'}</div>
      ${m.answers ? `<dl class="fb-answers">${m.answers.map((a) => `<dt>${esc(a.question)}</dt><dd>${!a.answer.length ? '<span class="faint">Skipped</span>' : a.type === 'text' ? `<p class="text">${esc(a.answer)}</p>` : a.answer.map((o) => `<span class="fb-pick">${esc(o)}</span>`).join('')}</dd>`).join('')}</dl>` : `<p class="text">${esc(m.text)}</p>`}
    </div>
    <div class="acts">
      <button class="adm-icon" type="button" data-copy-text="${esc(m.text)}" title="Copy" aria-label="Copy message">${I.copy}</button>
      <button class="adm-icon danger" type="button" data-delete-message="${m.id}" title="Delete" aria-label="Delete message">${I.trash}</button>
    </div>
  </div>`;
}
// shown = read: marks unread ones read a moment after they're on screen (the "New" tag stays until next visit)
function markShownRead(list) {
  const ids = list.filter((m) => !m.readAt).map((m) => m.id);
  if (!ids.length) return;
  setTimeout(() => api('/api/admin/messages', { method: 'PATCH', body: { ids } }).then((r) => setUnread(r.unread)).catch(() => {}), 1200);
}

views.messages = async function messagesView(root) {
  header('Messages', 'What people wrote back after opening their present');
  root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
  await knownUsers();
  root.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <select id="msgWho" aria-label="Person"><option value="">Everyone</option>${data.users.map((u) => `<option value="${u.id}">${esc(u.username)}</option>`).join('')}</select>
        <span class="muted" id="msgCount" style="margin-left:auto"></span>
      </div>
      <div id="msgList"></div>
    </div>`;
  const draw = async () => {
    const who = $('#msgWho').value;
    const { messages, unread } = await api(`/api/admin/messages?limit=300${who ? `&userId=${who}` : ''}`);
    if (who !== $('#msgWho').value) return;
    setUnread(unread);
    $('#msgCount').textContent = `${messages.length} message${messages.length === 1 ? '' : 's'}${unread ? ` · ${unread} new` : ''}`;
    $('#msgList').innerHTML = messages.length
      ? `<div class="msg-list">${messages.map((m) => messageItem(m)).join('')}</div>`
      : empty(I.mail, 'No messages yet', 'After someone opens their present, they can leave you a message. It shows up here.');
    markShownRead(messages);
  };
  $('#msgWho').addEventListener('change', safely(draw));
  await draw();
};

async function drawPersonMessages(u) {
  const host = $('#personMessages');
  if (!host) return;
  const { messages } = await api(`/api/admin/messages?limit=200&userId=${u.id}`);
  host.innerHTML = messages.length
    ? `<div class="card msg-list">${messages.map((m) => messageItem(m, false)).join('')}</div>`
    : empty(I.mail, 'No messages yet', `${u.username} hasn’t written back yet.`);
  markShownRead(messages);
}

// ---- the shop: each person's items, and what they checked out with ------------------------------------
const addressText = (a) => [a.name, a.line, [a.city, a.pin].filter(Boolean).join(' '), a.phone].filter(Boolean).join('\n');
function orderItem(o, showWho = true) {
  return `<div class="msg${o.readAt ? '' : ' unread'}">
    ${showWho ? avatar(o.username) : ''}
    <div class="body">
      <div class="head"><b>${showWho ? `${esc(o.username)} · ` : ''}No. ${String(o.id).padStart(4, '0')}</b><span class="wish-tag token-tag" title="The token on their bill">${esc(o.token)}</span><time datetime="${esc(o.createdAt)}" title="${esc(fmtTime(o.createdAt))}">${esc(ago(o.createdAt))}</time>${o.readAt ? '' : '<span class="new">New</span>'}</div>
      <ul class="order-lines">${o.items.map((i) => `<li><span>${i.emoji ? `${esc(i.emoji)} ` : ''}${esc(i.name)} <span class="faint">× ${esc(i.qty)}</span></span><span>${esc(money(i.price * i.qty))}</span></li>`).join('')}<li class="sum"><span>Total</span><span>${esc(money(o.total))}</span></li></ul>
      ${o.suggestion ? `<div class="order-wish"><b>They also suggested</b>${esc(o.suggestion)}</div>` : ''}
      <p class="order-to">${esc(addressText(o.address))}</p>
    </div>
    <div class="acts">
      <button class="adm-icon" type="button" data-copy-address="${esc(addressText(o.address))}" title="Copy address" aria-label="Copy address">${I.copy}</button>
      <button class="adm-icon danger" type="button" data-delete-order="${o.id}" title="Delete" aria-label="Delete order">${I.trash}</button>
    </div>
  </div>`;
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-copy-address]');
  if (c) copy(c.dataset.copyAddress, 'Address copied');
});
function markOrdersSeen(list) {
  const ids = list.filter((o) => !o.readAt).map((o) => o.id);
  if (ids.length) setTimeout(() => api('/api/admin/orders', { method: 'PATCH', body: { ids } }).then((r) => { $('#navOrders').textContent = r.unread || ''; }).catch(() => {}), 1200);
}

views.orders = async function ordersView(root) {
  header('Orders', 'What people checked out with, and where to send it');
  root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
  const { orders } = await api('/api/admin/orders?limit=300');
  root.innerHTML = `<div class="card">${orders.length
    ? `<div class="msg-list">${orders.map((o) => orderItem(o)).join('')}</div>`
    : empty(I.bag, 'No orders yet', 'Pick items for someone on the Shop items page. When they check out, it shows up here.', '<a class="btn btn-secondary" href="#/shop">Go to shop items</a>')}</div>`;
  markOrdersSeen(orders);
};

// a picture from their computer, made small (at most 800 px, JPEG) so it fits in the database
async function smallPicture(file) {
  const img = await createImageBitmap(file).catch(() => { throw new Error('That picture can’t be read. Try a JPEG or PNG.'); });
  const k = Math.min(1, 800 / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.width * k)), height: Math.max(1, Math.round(img.height * k)) });
  const c = cv.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, cv.width, cv.height);
  c.drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.82);
}

async function drawPersonShop(u, editing = null, host = $('#personShop')) {
  if (!host) return;
  const [{ on, items, message, paidBy }, { orders }] = await Promise.all([api(`/api/admin/shop?userId=${u.id}`), api(`/api/admin/orders?userId=${u.id}`)]);
  if (!host.isConnected) return;
  const it = items.find((i) => i.id === editing);
  const status = (isOn) => (!isOn ? `Off: ${u.username} can’t see any of this.` : items.length ? `On: ${u.username} sees it after opening their present.` : 'On, but it stays hidden until you add an item.');
  host.innerHTML = `
    <div class="save-box" style="margin-bottom:16px"><label class="switch"><input type="checkbox" name="shopOn" ${on ? 'checked' : ''}><span class="track"></span><span><b>Show the shop to ${esc(u.username)}</b><small data-shop-status>${esc(status(on))}</small></span></label></div>
    <form class="form shop-form" id="shopMsgForm" style="margin-bottom:16px">
      <div class="field"><label for="sMsg">Message before the shop</label><textarea id="sMsg" name="message" maxlength="1000" rows="4" style="min-height:96px" placeholder="${esc(SHOP.message.text)}">${esc(message)}</textarea><span class="hint">Shown after “are you sure?”, followed by “${esc(SHOP.message.ask)}”. Empty = the usual message, shown in grey.</span></div>
      <p class="form-error" role="alert"></p>
      <div class="form-foot"><button class="btn btn-primary" type="submit">Save message</button></div>
    </form>
    <form class="form shop-form" id="itemForm" autocomplete="off">
      <div class="field"><span class="field-label">${it ? `Edit ${esc(it.name)}` : 'Add an item'}</span><span class="hint">Only ${esc(u.username)} sees these, under “${esc(SHOP.button)}”, after opening their present.</span></div>
      <div class="field"><label for="iName">Name</label><input id="iName" name="name" required maxlength="80" value="${esc(it?.name)}" placeholder="e.g. chocolate box"></div>
      <div class="row-2">
        <div class="field"><label for="iPrice">Price (${esc(SHOP.currency)})</label><input id="iPrice" name="price" type="number" inputmode="decimal" required min="0" max="9999999" step="0.01" value="${esc(it?.price)}"></div>
        <div class="field"><label for="iEmoji">Emoji (if no picture)</label><input id="iEmoji" name="emoji" maxlength="16" value="${esc(it?.emoji)}" placeholder="🍫"></div>
      </div>
      <div class="field"><label for="iDesc">Description (optional)</label><input id="iDesc" name="description" maxlength="200" value="${esc(it?.description)}"></div>
      <div class="field"><label for="iPic">Picture (optional)</label><input id="iPic" name="picture" type="file" accept="image/*">${it?.image ? '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="noPicture" style="width:auto;height:auto"> Remove the current picture</label>' : ''}</div>
      <p class="form-error" role="alert"></p>
      <div class="form-foot">${it ? '<button class="btn btn-secondary" type="button" data-item-cancel>Cancel</button>' : ''}<button class="btn btn-primary" type="submit">${it ? 'Save item' : `${I.plus}Add item`}</button></div>
    </form>
    ${items.length ? `<div class="card shop-items">${items.map((i) => `
      <div class="shop-item"><span class="shop-pic">${i.image ? `<img src="${esc(i.image)}" alt="">` : esc(i.emoji || '🎁')}</span>
        <span class="shop-name"><b>${esc(i.name)}</b><small>${esc(money(i.price))}${i.description ? ` · ${esc(i.description)}` : ''}</small></span>
        <button class="adm-icon" type="button" data-item-edit="${i.id}" title="Edit" aria-label="Edit ${esc(i.name)}">${I.edit}</button>
        <button class="adm-icon danger" type="button" data-item-delete="${i.id}" title="Remove" aria-label="Remove ${esc(i.name)}">${I.trash}</button></div>`).join('')}</div>` : empty(I.bag, 'No items yet', `Add the first thing ${u.username} can pick.`)}
    ${orders.length ? `<h3 class="shop-h">Orders</h3><div class="card msg-list">${orders.map((o) => orderItem(o, false)).join('')}</div>` : ''}`;
  markOrdersSeen(orders);
  const paid = $('#paidBy'); // (on the Shop items page)
  if (paid && !paid.dataset.ready) { paid.dataset.ready = '1'; paid.value = paidBy; }
  $('[name=shopOn]', host).onchange = async (e) => {
    const box = e.target;
    box.disabled = true;
    try {
      const r = await api('/api/admin/shop', { method: 'PATCH', body: { userId: u.id, on: box.checked } });
      $('[data-shop-status]', host).textContent = status(r.on);
      toast(r.on ? `The shop is on for ${u.username}` : `The shop is off for ${u.username}`);
    } catch (err) { box.checked = !box.checked; toast(err.message, 'error'); }
    box.disabled = false;
  };
  const mf = $('#shopMsgForm', host);
  mf.onsubmit = async (e) => {
    e.preventDefault();
    $('.form-error', mf).textContent = '';
    try {
      const r = await api('/api/admin/shop', { method: 'PATCH', body: { userId: u.id, message: mf.elements.message.value } });
      mf.elements.message.value = r.message;
      toast('Message saved');
    } catch (err) { $('.form-error', mf).textContent = err.message; }
  };
  const f = $('#itemForm', host);
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const b = $('button[type=submit]', f);
    b.disabled = true;
    $('.form-error', f).textContent = '';
    try {
      const body = { name: f.elements.name.value, price: f.elements.price.value, emoji: f.elements.emoji.value, description: f.elements.description.value };
      const file = f.elements.picture.files[0];
      if (file) body.image = await smallPicture(file);
      else if (f.elements.noPicture?.checked) body.image = null;
      await api('/api/admin/shop', it ? { method: 'PATCH', body: { id: it.id, ...body } } : { method: 'POST', body: { userId: u.id, ...body } });
      toast(it ? 'Item saved' : 'Item added');
      await drawPersonShop(u, null, host);
    } catch (err) {
      $('.form-error', f).textContent = err.message;
      b.disabled = false;
    }
  };
  host.onclick = async (e) => {
    if (e.target.closest('[data-item-cancel]')) return drawPersonShop(u, null, host);
    const ed = e.target.closest('[data-item-edit]');
    if (ed) { await drawPersonShop(u, Number(ed.dataset.itemEdit), host); $('#iName', host)?.focus(); return; }
    const del = e.target.closest('[data-item-delete]');
    if (!del) return;
    const gone = items.find((i) => i.id === Number(del.dataset.itemDelete));
    if (!(await confirmBox({ title: `Remove ${gone.name}?`, text: `${u.username} won’t see it any more. Past orders keep it.`, yes: 'Remove' }))) return;
    try {
      await api('/api/admin/shop', { method: 'DELETE', body: { id: gone.id } });
      toast('Item removed');
      await drawPersonShop(u, null, host);
    } catch (err) { toast(err.message, 'error'); }
  };
}

// the same, as a page of its own: pick a person, then add what they can choose from
let shopFor = null;
views.shop = async function shopView(root) {
  header('Shop items', 'What each person can put in their cart, after “want to explore more?”');
  root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
  await knownUsers();
  if (!data.users.length) {
    root.innerHTML = `<div class="card">${empty(I.bag, 'Add a person first', 'Items are picked for one person at a time.', `<button class="btn btn-primary" type="button" data-add-person>${I.plus}Add person</button>`)}</div>`;
    return;
  }
  if (!data.users.some((u) => u.id === shopFor)) shopFor = data.users[0].id;
  root.innerHTML = `<div class="shop-page">
    <div class="field" style="margin-bottom:16px"><label for="shopWho">Items for</label><select id="shopWho">${data.users.map((u) => `<option value="${u.id}" ${u.id === shopFor ? 'selected' : ''}>${esc(u.username)}</option>`).join('')}</select></div>
    <div id="shopPage"></div>
    <form class="form shop-form" id="paidForm" style="margin-top:26px">
      <div class="field"><label for="paidBy">Bill is paid by</label><input id="paidBy" name="paidBy" maxlength="80"><span class="hint">Shown at the end of everyone’s bill as “paid by: …”. Empty = your smile.</span></div>
      <p class="form-error" role="alert"></p>
      <div class="form-foot"><button class="btn btn-primary" type="submit">Save</button></div>
    </form>
  </div>`;
  const pf = $('#paidForm');
  pf.onsubmit = async (e) => {
    e.preventDefault();
    $('.form-error', pf).textContent = '';
    try {
      pf.elements.paidBy.value = (await api('/api/admin/shop', { method: 'PATCH', body: { paidBy: pf.elements.paidBy.value } })).paidBy;
      toast('Saved');
    } catch (err) { $('.form-error', pf).textContent = err.message; }
  };
  const draw = async () => {
    shopFor = Number($('#shopWho').value);
    // a fresh box each time, so a slow answer for the last person can't land in this one
    const box = document.createElement('div');
    $('#shopPage').replaceChildren(box);
    try { await drawPersonShop(data.users.find((u) => u.id === shopFor), null, box); } catch (err) { box.innerHTML = failed(err, 'data-shop-retry'); $('[data-shop-retry]', box).onclick = draw; }
  };
  $('#shopWho').addEventListener('change', draw);
  await draw();
};

// ---- memories: saved photos and voice clips ------------------------------------------------------
function saveSwitch(on, userId) {
  return `<label class="switch">
    <input type="checkbox" name="saveMedia" ${on ? 'checked' : ''} ${userId ? `data-save-toggle="${userId}"` : ''}>
    <span class="track" aria-hidden="true"></span>
    <span><b>Save their photos and voice clips</b>
    <small>Every photo card and strip they make, their voice while they record a video, and two surprise photos of their face while they read their personal note (shown to them at the end), are saved here for you. Their start screen tells them so. Off by default.</small></span>
  </label>`;
}

const KIND_LABEL = { photo: 'Photo', strip: 'Strip', reading: 'While reading', voice: 'Voice' };
function mediaCard(m, showWho = true) {
  const when = `<time datetime="${esc(m.createdAt)}" title="${esc(fmtTime(m.createdAt))}">${esc(ago(m.createdAt))}</time>`;
  const top = m.kind === 'voice'
    ? `<div class="voice"><div class="wave" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="height:${8 + Math.round(26 * Math.abs(Math.sin(m.id * 1.7 + i * 0.9) * Math.cos(i * 0.37)))}px"></i>`).join('')}</div>
        <audio controls preload="none" src="${esc(m.url)}"></audio>${m.durationMs ? `<span class="dur">${fmtDur(m.durationMs)}</span>` : ''}</div>`
    : `<button class="thumb" type="button" data-view-photo="${esc(m.url)}" data-caption="${esc(`${m.username} · ${KIND_LABEL[m.kind]} · ${fmtTime(m.createdAt)}`)}" aria-label="View ${esc(KIND_LABEL[m.kind].toLowerCase())} from ${esc(m.username)}">
        <img src="${esc(m.url)}" alt="" loading="lazy"><span class="kind">${KIND_LABEL[m.kind]}</span></button>`;
  return `<div class="mcard">${top}
    <div class="meta"><span>${showWho ? `<b>${esc(m.username)}</b>` : `<b>${KIND_LABEL[m.kind]}</b>`}<small>${when} · ${fmtBytes(m.size)}</small></span>
      <span class="acts"><a class="adm-icon" href="${esc(m.url)}&download=1" title="Download" aria-label="Download">${I.download}</a>
      <button class="adm-icon danger" type="button" data-delete-media="${m.id}" title="Delete" aria-label="Delete">${I.trash}</button></span></div>
  </div>`;
}

views.media = async function media(root) {
  header('Memories', 'Photos and voice clips saved for people you turned saving on for');
  root.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton"></div></div></div>';
  await knownUsers();
  const savers = data.users.filter((u) => u.saveMedia);
  root.innerHTML = `
    <div class="stack">
      <div class="card" id="mediaUsage"></div>
      <div class="card">
        <div class="toolbar">
          <select id="mWho" aria-label="Person"><option value="">Everyone</option>${data.users.map((u) => `<option value="${u.id}">${esc(u.username)}${u.saveMedia ? '' : ' (saving off)'}</option>`).join('')}</select>
          <select id="mKind" aria-label="Kind"><option value="">Photos, strips & voice</option><option value="photo">Photos</option><option value="strip">Strips</option><option value="reading">While reading</option><option value="voice">Voice clips</option></select>
          <span class="muted" id="mCount" style="margin-left:auto"></span>
        </div>
        <div id="mList"></div>
      </div>
    </div>`;
  const draw = async () => {
    const who = $('#mWho').value, kind = $('#mKind').value;
    const { media: list, totals } = await api(`/api/admin/media?limit=300${who ? `&userId=${who}` : ''}${kind ? `&kind=${kind}` : ''}`);
    if (who !== $('#mWho').value || kind !== $('#mKind').value) return;
    $('#navMedia').textContent = totals.count || '';
    const pct = Math.min(100, (totals.bytes / totals.limit) * 100);
    $('#mediaUsage').innerHTML = `<div class="card-body" style="display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><b>${totals.count}</b> saved · <b>${fmtBytes(totals.bytes)}</b> of ${fmtBytes(totals.limit)} used</span>
      <span class="muted">Saving is on for ${savers.length ? savers.map((u) => `<b>${esc(u.username)}</b>`).join(', ') : 'no one yet'}</span></div>
      <div class="meter" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Storage used"><i style="width:${Math.max(pct, totals.bytes ? 1 : 0)}%"></i></div></div>`;
    $('#mCount').textContent = `${list.length} item${list.length === 1 ? '' : 's'}`;
    $('#mList').innerHTML = list.length
      ? `<div class="gallery">${list.map((m) => mediaCard(m)).join('')}</div>`
      : empty(I.image, savers.length ? 'Nothing saved yet' : 'Saving is off for everyone',
        savers.length ? 'Photos and voice clips appear here once they use the app.' : 'Open someone in People and turn on “Save their photos and voice clips” in the Photos tab.',
        savers.length ? '' : '<a class="btn btn-secondary" href="#/people">Go to People</a>');
  };
  $('#mWho').addEventListener('change', safely(draw));
  $('#mKind').addEventListener('change', safely(draw));
  await draw();
};

async function drawPersonMedia(u) {
  const host = $('#personMedia');
  if (!host) return;
  const { media: list } = await api(`/api/admin/media?limit=300&userId=${u.id}`);
  const bytes = list.reduce((n, m) => n + m.size, 0);
  host.innerHTML = list.length
    ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px"><span class="muted">${list.length} saved · ${fmtBytes(bytes)}</span>
        <button class="btn btn-ghost btn-sm" type="button" data-delete-all-media="${u.id}">${I.trash}Delete all</button></div>
       <div class="gallery narrow">${list.map((m) => mediaCard(m, false)).join('')}</div>`
    : empty(I.image, 'Nothing saved yet', u.saveMedia ? `${u.username}’s photos and voice clips will appear here once they use the app.` : `Turn saving on above to keep ${u.username}’s photos and voice clips.`);
}

function openPhoto(url, caption) {
  $('#lbImg').src = url;
  $('#lbCap').textContent = caption || '';
  $('#lightbox').hidden = false;
  $('#lbClose').focus();
}
function closePhoto() {
  $('#lightbox').hidden = true;
  $('#lbImg').removeAttribute('src');
}
$('#lightbox').addEventListener('click', (e) => { if (e.target.id !== 'lbImg') closePhoto(); });

const refreshMediaViews = safely(async () => {
  loadStats().catch(() => {});
  const open = !$('#drawer').hidden && $('#personMedia');
  if (open) {
    await loadUsers();
    const u = data.users.find((x) => x.username === $('#drawerTitle').textContent);
    if (u) await drawPersonMedia(u);
  }
  if (current === 'media' || current === 'people') refreshCurrent();
});

// turning a christmas extra on or off for someone
document.addEventListener('change', async (e) => {
  const t = e.target.closest('[data-extra]');
  if (!t) return;
  const [key, name] = EXTRAS.find((x) => x[0] === t.dataset.extra), id = Number(t.dataset.extraFor);
  t.disabled = true;
  try {
    const { user } = await api('/api/admin/users', { method: 'PATCH', body: { id, extras: { [key]: t.checked } } });
    const u = data.users.find((x) => x.id === id);
    if (u) u.extras = user.extras;
    toast(`${name}: ${t.checked ? 'on' : 'off'} for ${user.username}`);
  } catch (err) { t.checked = !t.checked; toast(err.message, 'error'); }
  t.disabled = false;
});
// turning saving on or off for someone
document.addEventListener('change', async (e) => {
  const t = e.target.closest('[data-save-toggle]');
  if (!t) return;
  const on = t.checked;
  t.disabled = true;
  try {
    await api('/api/admin/users', { method: 'PATCH', body: { id: Number(t.dataset.saveToggle), saveMedia: on } });
    toast(on ? 'Saving turned on. It starts the next time they open the app.' : 'Saving turned off. Already saved items stay until you delete them.');
    await loadUsers();
    const u = data.users.find((x) => x.id === Number(t.dataset.saveToggle));
    if (u) drawPersonMedia(u);
    if (current === 'people' || current === 'media') refreshCurrent();
  } catch (err) {
    t.checked = !on;
    toast(err.message, 'error');
  } finally {
    t.disabled = false;
  }
});

// ---- clicks anywhere -------------------------------------------------------------------------------
document.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.closest('[data-gen]')) {
    const input = t.closest('.input-group').querySelector('input');
    input.value = makePassword();
    input.focus();
    return;
  }
  if (t.closest('[data-add-person]')) return addPerson();
  if (t.closest('[data-new-link]')) return newLink();
  const copyLink = t.closest('[data-copy-link]');
  if (copyLink) return copy(copyLink.dataset.copyLink, 'Link copied. Send it to them');
  const copyText = t.closest('[data-copy-text]');
  if (copyText) return copy(copyText.dataset.copyText, 'Message copied');
  const photo = t.closest('[data-view-photo]');
  if (photo) return openPhoto(photo.dataset.viewPhoto, photo.dataset.caption);
  const delMedia = t.closest('[data-delete-media]');
  if (delMedia) {
    if (!(await confirmBox({ title: 'Delete this?', text: 'It’s removed from your saved memories for good.', yes: 'Delete' }))) return;
    try {
      await api('/api/admin/media', { method: 'DELETE', body: { id: Number(delMedia.dataset.deleteMedia) } });
      toast('Deleted');
      refreshMediaViews();
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const delAll = t.closest('[data-delete-all-media]');
  if (delAll) {
    const u = data.users.find((x) => x.id === Number(delAll.dataset.deleteAllMedia));
    if (!(await confirmBox({ title: `Delete everything saved for ${u?.username || 'them'}?`, text: 'All their saved photos, strips and voice clips are removed for good.', yes: 'Delete all' }))) return;
    try {
      const r = await api('/api/admin/media', { method: 'DELETE', body: { userId: Number(delAll.dataset.deleteAllMedia) } });
      toast(`Deleted ${r.deleted}`);
      refreshMediaViews();
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const tabBtn = t.closest('[data-person-tab]');
  if (tabBtn) {
    e.stopPropagation();
    const [id, tab] = tabBtn.dataset.personTab.split(':');
    return openPerson(Number(id), tab);
  }
  const del = t.closest('[data-delete-person]');
  if (del) {
    e.stopPropagation();
    const u = data.users.find((x) => x.id === Number(del.dataset.deletePerson));
    if (!u || !(await confirmBox({ title: `Delete ${u.username}?`, text: `They won’t be able to log in, and their gift links stop working.${u.mediaCount ? ` Their ${u.mediaCount} saved photo${u.mediaCount === 1 ? '' : 's'} and voice clips are deleted too.` : ''} Their past activity stays in the list.`, yes: 'Delete' }))) return;
    try {
      await api('/api/admin/users', { method: 'DELETE', body: { id: u.id } });
      toast(`${u.username} deleted`);
      if (!$('#drawer').hidden) closeDrawer();
      await loadLinks();
      refreshCurrent();
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const delMsg = t.closest('[data-delete-message]');
  if (delMsg) {
    if (!(await confirmBox({ title: 'Delete this message?', text: 'It’s removed for good.', yes: 'Delete' }))) return;
    try {
      await api('/api/admin/messages', { method: 'DELETE', body: { id: Number(delMsg.dataset.deleteMessage) } });
      toast('Message deleted');
      delMsg.closest('.msg')?.remove();
      loadStats().catch(() => {});
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const delOrder = t.closest('[data-delete-order]');
  if (delOrder) {
    if (!(await confirmBox({ title: 'Delete this order?', text: 'The items and the address are removed for good.', yes: 'Delete' }))) return;
    try {
      await api('/api/admin/orders', { method: 'DELETE', body: { id: Number(delOrder.dataset.deleteOrder) } });
      toast('Order deleted');
      delOrder.closest('.msg')?.remove();
      loadStats().catch(() => {});
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const lim = t.closest('[data-edit-limit]');
  if (lim) {
    const card = lim.closest('.card');
    if (card.querySelector('.limit-form')) return card.querySelector('.limit-form input').focus();
    const f = document.createElement('form');
    f.className = 'limit-form';
    f.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border)';
    f.innerHTML = `<label class="field-label" for="lim${lim.dataset.editLimit}">Can be opened</label>
      <input class="input" id="lim${lim.dataset.editLimit}" type="number" min="1" max="1000" step="1" value="${esc(lim.dataset.limit)}" placeholder="unlimited" style="width:110px">
      <span class="faint" style="font-size:12.5px">times (empty = unlimited)</span>
      <span style="margin-left:auto;display:flex;gap:6px"><button class="btn btn-ghost btn-sm" type="button" data-cancel>Cancel</button><button class="btn btn-primary btn-sm" type="submit">Save</button></span>`;
    card.appendChild(f);
    f.querySelector('input').focus();
    f.querySelector('[data-cancel]').onclick = () => f.remove();
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const raw = f.querySelector('input').value.trim();
      try {
        await api('/api/admin/links', { method: 'PATCH', body: { id: Number(lim.dataset.editLimit), maxUses: raw === '' ? null : Number(raw) } });
        toast(raw === '' ? 'No open limit now' : `Can now be opened ${raw} time${raw === '1' ? '' : 's'} in all`);
        await loadLinks();
        const u = data.users.find((x) => x.username === $('#drawerTitle').textContent);
        if (u) drawPersonLinks(u, Number(lim.dataset.editLimit));
        refreshCurrent();
      } catch (err) { toast(err.message, 'error'); }
    };
    return;
  }
  const rev = t.closest('[data-revoke-link]');
  if (rev) {
    e.stopPropagation();
    if (!(await confirmBox({ title: 'Turn off this link?', text: 'Anyone opening it will see the login page instead. You can create a new link at any time.', yes: 'Turn off' }))) return;
    try {
      await api('/api/admin/links', { method: 'DELETE', body: { id: Number(rev.dataset.revokeLink) } });
      toast('Link turned off');
      await loadLinks();
      const open = $('#personLinks');
      if (open && !$('#drawer').hidden) {
        const u = data.users.find((x) => x.username === $('#drawerTitle').textContent);
        if (u) drawPersonLinks(u);
      }
      refreshCurrent();
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const row = t.closest('[data-open-person]');
  if (row && !t.closest('button, a')) return openPerson(Number(row.dataset.openPerson));
});

// ---- routing -----------------------------------------------------------------------------------------
let current = null, runs = 0;
// each time a page is shown it gets a fresh box: a slow answer for the page before can't land in (or break) this one
async function show() {
  const run = ++runs, root = document.createElement('div');
  $('#view').replaceChildren(root);
  try {
    await views[current](root);
  } catch (err) {
    if (run !== runs) return; // they've moved on
    console.error(err);
    root.innerHTML = `<div class="card">${failed(err, 'data-retry')}</div>`;
    $('[data-retry]', root).onclick = show;
  }
}
function route() {
  const name = (location.hash.match(/^#\/(\w+)/) || [])[1];
  const view = Object.hasOwn(views, name) ? name : 'overview';
  if (view !== name) history.replaceState(null, '', '#/overview');
  current = view;
  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === view));
  document.body.classList.remove('menu-open');
  return show();
}
async function refreshCurrent() {
  if (current) await show();
}
addEventListener('hashchange', () => { closeDrawer(); route(); });

$('#logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' }).catch(() => {});
  location.replace('/login');
});

(async () => {
  let me;
  try {
    me = await api('/api/me');
  } catch (err) {
    document.body.hidden = false;
    $('#view').innerHTML = `<div class="card">${failed(err, 'onclick="location.reload()"')}</div>`;
    return;
  }
  if (me.role !== 'admin') return location.replace('/');
  $('#meName').textContent = me.username;
  $('.adm-me .adm-avatar').textContent = me.username[0] || 'A';
  document.body.hidden = false;
  // the sidebar numbers: now, and every minute while someone's looking (asking all day would keep the database awake)
  const news = () => { if (!document.hidden) loadStats().catch(() => {}); };
  setInterval(news, 60000);
  document.addEventListener('visibilitychange', news);
  if (!/^(#\/(overview)?)?$/.test(location.hash)) news(); // (the overview asks by itself)
  route();
})();
