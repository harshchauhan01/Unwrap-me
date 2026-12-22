// The admin panel: a sidebar and pages (overview, people, gift links, default note, activity),
// a side panel for each person, and gift links that log someone in with one click.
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
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
};

// ---- talking to the server ---------------------------------------------------------------------
async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(path, {
    method, credentials: 'same-origin',
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) { location.replace('/login'); throw new Error('Please log in again'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(cap(data.error) || `Something went wrong (${r.status})`);
  return data;
}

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
const loginMessage = (username, password) => `🎁 You've got a present!\n\nOpen: ${location.origin}/login\nName: ${username}\nSecret word: ${password}`;
const linkMessage = (url) => `🎁 You've got a present!\n\nJust open this link: ${url}`;

function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = `toast${type === 'error' ? ' error' : ''}`;
  t.innerHTML = `${type === 'error' ? I.alert : I.check}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, 2600);
}

const ACT = {
  login: ['🔑', 'logged in'],
  camera_on: ['📷', 'turned on the camera'],
  tada: ['✨', 'got unwrapped'],
  record: ['🎬', 'recorded a video'],
  save_card: ['🖼️', 'saved their photo card'],
  save_strip: ['🎞️', 'saved a photo strip'],
  rating: ['⭐', 'rated it'],
  rating_later: ['⏭️', 'said maybe later to the rating'],
  gift_open: ['🎁', 'opened the present'],
  gift_skip: ['🙈', 'said no thanks to the present'],
  note_read: ['💌', 'read their note'],
  message_open: ['✏️', 'started writing a message'],
  message_sent: ['💬', 'left you a message'],
  admin_delete_message: ['🗑️', 'deleted a message from'],
  saved_photo: ['📸', 'had a photo saved'],
  saved_strip: ['🎞️', 'had a photo strip saved'],
  saved_voice: ['🎙️', 'had a voice clip saved'],
  admin_media_on: ['🟢', 'turned on saving photos & voice for'],
  admin_media_off: ['⚪', 'turned off saving photos & voice for'],
  admin_delete_media: ['🗑️', 'deleted saved memories of'],
  admin_create_user: ['➕', 'added'],
  admin_update_user: ['✏️', 'edited'],
  admin_delete_user: ['🗑️', 'removed'],
  admin_update_default_note: ['💌', 'changed the default note'],
  admin_create_link: ['🔗', 'created a gift link for'],
  admin_revoke_link: ['⛔', 'turned off a gift link for'],
  admin_update_link: ['🔢', 'changed the open limit of a gift link for'],
};
const ACT_GROUPS = {
  '': 'All activity',
  logins: 'Logins', ratings: 'Ratings', gifts: 'Presents & notes', messages: 'Messages', app: 'In the app', memories: 'Saved memories', admin: 'Your changes',
};
const inGroup = (a, g) => !g
  || (g === 'logins' && a.type === 'login')
  || (g === 'ratings' && a.type.startsWith('rating'))
  || (g === 'gifts' && ['gift_open', 'gift_skip', 'note_read'].includes(a.type))
  || (g === 'app' && ['camera_on', 'tada', 'record', 'save_card', 'save_strip'].includes(a.type))
  || (g === 'memories' && a.type.startsWith('saved_'))
  || (g === 'messages' && a.type.startsWith('message_'))
  || (g === 'admin' && a.role === 'admin');
function describe(a) {
  const [icon, text] = ACT[a.type] || ['•', a.type.replace(/_/g, ' ')];
  const d = a.detail || {};
  let more = '';
  if (a.type === 'login' && d.via === 'link') more = ` with their gift link${d.of ? ` (open ${d.open} of ${d.of})` : d.open ? ` (open ${d.open})` : ''}`;
  if (a.type === 'rating' && d.stars) more = ` <span class="stars">${'★'.repeat(d.stars)}${'☆'.repeat(5 - d.stars)}</span>`;
  if (a.role === 'admin' && d.username) more = ` <b>${esc(d.username)}</b>`;
  if (a.type === 'admin_update_user') more += [d.password && ' (new secret word)', d.note && ' (note)'].filter(Boolean).join('');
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
const data = { users: [], links: [] };
async function loadUsers() {
  data.users = (await api('/api/admin/users')).users;
  $('#navPeople').textContent = data.users.length || '';
  return data.users;
}
async function loadMediaTotals() {
  const { totals } = await api('/api/admin/media?limit=1');
  $('#navMedia').textContent = totals.count || '';
  return totals;
}
async function loadLinks() {
  data.links = (await api('/api/admin/links')).links;
  $('#navLinks').textContent = data.links.filter((l) => l.active).length || '';
  return data.links;
}

// ---- pages ------------------------------------------------------------------------------------------
const views = {
  // OVERVIEW -------------------------------------------------------------------------------------
  async overview(root) {
    header('Overview', 'How your presents are doing', `<button class="btn btn-primary" data-add-person>${I.plus}Add person</button>`);
    root.innerHTML = `<div class="stack"><div class="stats">${'<div class="card stat"><div class="skeleton" style="width:60%"></div><div class="skeleton" style="width:40%;height:26px;margin-top:14px"></div></div>'.repeat(4)}</div></div>`;
    const [stats, users, { activity }] = await Promise.all([api('/api/admin/stats'), loadUsers(), api('/api/admin/activity?limit=8'), loadLinks()]);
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
          <td><div class="who">${avatar(u.username)}<span><b>${esc(u.username)}${u.saveMedia ? ` <span class="badge green" title="Their photos and voice clips are saved" style="margin-left:4px">${u.mediaCount ? `${u.mediaCount} saved` : 'Saving'}</span>` : ''}</b><small>Added ${esc(fmtDate(u.createdAt))}</small></span></div></td>
          <td class="hide-sm">${u.note.text ? '<span class="badge blue">Personal note</span>' : '<span class="badge gray">Default note</span>'}</td>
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
    header('Default note', 'Shown in the bouquet to anyone without a personal note (and to you)');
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
    await loadUsers();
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
      const list = activity.filter((a) => inGroup(a, group));
      $('#actCount').textContent = `${list.length} event${list.length === 1 ? '' : 's'}`;
      $('#actList').innerHTML = list.length
        ? `<ul class="feed">${list.map(feedItem).join('')}</ul>${activity.length >= limit && limit < 500 ? '<div class="load-more"><button class="btn btn-secondary btn-sm" id="actMore">Load more</button></div>' : ''}`
        : empty(I.pulse, 'Nothing here yet', 'Try another person or kind of activity.');
      $('#actMore')?.addEventListener('click', () => { limit = Math.min(500, limit + 150); draw(); });
    };
    $('#actWho').addEventListener('change', draw);
    $('#actType').addEventListener('change', draw);
    $('#actRefresh').addEventListener('click', () => draw().then(() => toast('Up to date')));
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
  if (!data.users.find((u) => u.id === id)) await loadUsers();
  const u = data.users.find((x) => x.id === id);
  if (!u) return toast('That person no longer exists', 'error');
  const body = openDrawer(u.username, `
    <div class="who" style="margin-bottom:18px">${avatar(u.username, 'style="width:42px;height:42px;font-size:16px"')}<span><b style="font-size:16px">${esc(u.username)}</b><small>Added ${esc(fmtDate(u.createdAt))} · ${u.lastSeenAt ? `seen ${esc(ago(u.lastSeenAt)).toLowerCase()}` : 'hasn’t opened it yet'}</small></span></div>
    ${extra.created ? `<div class="callout success" style="margin-bottom:18px">${I.check}<span><b>${esc(u.username)} is ready.</b> ${extra.link ? 'Copy their gift link below and send it to them.' : 'Send them their login details, or create a gift link.'}</span></div>` : ''}
    <div class="tabs" role="tablist">
      ${[['account', 'Login'], ['note', 'Note'], ['links', 'Gift links'], ['media', 'Photos & voice'], ['messages', 'Messages'], ['activity', 'Activity']].map(([k, t]) => `<button role="tab" type="button" data-tab="${k}" aria-selected="${k === tab}">${t}</button>`).join('')}
    </div>
    <div class="tab-panel" data-panel="account">
      ${extra.password ? `<div class="field" style="margin-bottom:18px"><span class="field-label">Login details (shown once)</span><div class="linkbox"><code>${esc(location.origin)}/login · ${esc(u.username)} · ${esc(extra.password)}</code><button class="btn btn-secondary btn-sm" type="button" data-copy-text="${esc(loginMessage(u.username, extra.password))}">${I.copy}Copy message</button></div></div>` : ''}
      <form class="form" id="accountForm" autocomplete="off">
        <div class="field"><label for="eUser">Name they log in with</label><input id="eUser" name="username" required minlength="3" maxlength="32" pattern="[A-Za-z0-9._\\-]+" autocapitalize="none" spellcheck="false" value="${esc(u.username)}"></div>
        <div class="field"><label for="ePass">New secret word</label><div class="input-group"><input id="ePass" name="password" minlength="6" maxlength="128" spellcheck="false" autocomplete="new-password" placeholder="Leave empty to keep the current one"><button class="btn btn-secondary" type="button" data-gen>${I.key}Generate</button></div><span class="hint">A new secret word logs them out everywhere (their gift links keep working).</span></div>
        <p class="form-error" role="alert"></p>
        <div class="form-foot"><button class="btn btn-primary" type="submit">Save</button></div>
      </form>
      <div class="form-section" style="margin-top:26px">
        <h3>Danger zone</h3>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span class="muted">Remove ${esc(u.username)}, turn off their gift links and delete their saved photos and voice clips. Their activity stays.</span><button class="btn btn-danger btn-sm" type="button" data-delete-person="${u.id}">${I.trash}Delete</button></div>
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
    <div class="tab-panel" data-panel="activity"><div id="personActivity"></div></div>`);

  const showTab = (k) => {
    $$('[role=tab]', body).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
    $$('.tab-panel', body).forEach((p) => { p.hidden = p.dataset.panel !== k; });
    if (k === 'links') drawPersonLinks(u, extra.link?.id);
    if (k === 'activity') drawPersonActivity(u);
    if (k === 'media') drawPersonMedia(u);
    if (k === 'messages') drawPersonMessages(u);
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
      loadUsers().then(refreshCurrent);
    } catch (err) {
      $('.form-error', f).textContent = err.message;
    }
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
  if (!data.users.length) return addPerson();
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
async function loadUnread() {
  const { unread } = await api('/api/admin/messages?limit=1');
  setUnread(unread);
  return unread;
}
function messageItem(m, showWho = true) {
  const stars = m.stars ? ` <span class="stars" title="${m.stars} out of 5">${'★'.repeat(m.stars)}${'☆'.repeat(5 - m.stars)}</span>` : '';
  return `<div class="msg${m.readAt ? '' : ' unread'}" data-msg="${m.id}">
    ${showWho ? avatar(m.username) : ''}
    <div class="body">
      <div class="head">${showWho ? `<b>${esc(m.username)}</b>` : ''}${stars}<time datetime="${esc(m.createdAt)}" title="${esc(fmtTime(m.createdAt))}">${esc(ago(m.createdAt))}</time>${m.readAt ? '' : '<span class="new">New</span>'}</div>
      <p class="text">${esc(m.text)}</p>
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
  await loadUsers();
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
    setUnread(unread);
    $('#msgCount').textContent = `${messages.length} message${messages.length === 1 ? '' : 's'}${unread ? ` · ${unread} new` : ''}`;
    $('#msgList').innerHTML = messages.length
      ? `<div class="msg-list">${messages.map((m) => messageItem(m)).join('')}</div>`
      : empty(I.mail, 'No messages yet', 'After someone opens their present, they can leave you a message. It shows up here.');
    markShownRead(messages);
  };
  $('#msgWho').addEventListener('change', draw);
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

// ---- memories: saved photos and voice clips ------------------------------------------------------
function saveSwitch(on, userId) {
  return `<label class="switch">
    <input type="checkbox" name="saveMedia" ${on ? 'checked' : ''} ${userId ? `data-save-toggle="${userId}"` : ''}>
    <span class="track" aria-hidden="true"></span>
    <span><b>Save their photos and voice clips</b>
    <small>Every photo card and strip they make, and their voice while they record a video, is saved here for you. Their start screen tells them so. Off by default.</small></span>
  </label>`;
}

const KIND_LABEL = { photo: 'Photo', strip: 'Strip', voice: 'Voice' };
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
  await loadUsers();
  const savers = data.users.filter((u) => u.saveMedia);
  root.innerHTML = `
    <div class="stack">
      <div class="card" id="mediaUsage"></div>
      <div class="card">
        <div class="toolbar">
          <select id="mWho" aria-label="Person"><option value="">Everyone</option>${data.users.map((u) => `<option value="${u.id}">${esc(u.username)}${u.saveMedia ? '' : ' (saving off)'}</option>`).join('')}</select>
          <select id="mKind" aria-label="Kind"><option value="">Photos, strips & voice</option><option value="photo">Photos</option><option value="strip">Strips</option><option value="voice">Voice clips</option></select>
          <span class="muted" id="mCount" style="margin-left:auto"></span>
        </div>
        <div id="mList"></div>
      </div>
    </div>`;
  const draw = async () => {
    const who = $('#mWho').value, kind = $('#mKind').value;
    const { media: list, totals } = await api(`/api/admin/media?limit=300${who ? `&userId=${who}` : ''}${kind ? `&kind=${kind}` : ''}`);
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
        savers.length ? 'Photos and voice clips appear here once they use the app.' : 'Open someone in People and turn on “Save their photos and voice clips” in the Photos & voice tab.',
        savers.length ? '' : '<a class="btn btn-secondary" href="#/people">Go to People</a>');
  };
  $('#mWho').addEventListener('change', draw);
  $('#mKind').addEventListener('change', draw);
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

async function refreshMediaViews() {
  loadMediaTotals().catch(() => {});
  const open = !$('#drawer').hidden && $('#personMedia');
  if (open) {
    await loadUsers();
    const u = data.users.find((x) => x.username === $('#drawerTitle').textContent);
    if (u) drawPersonMedia(u);
  }
  if (current === 'media' || current === 'people') refreshCurrent();
}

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
  if (copyLink) return copy(copyLink.dataset.copyLink, 'Link copied. Send it to them ♡');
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
      loadUnread().catch(() => {});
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
        loadUsers().then(refreshCurrent);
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
      loadUsers().then(refreshCurrent);
    } catch (err) { toast(err.message, 'error'); }
    return;
  }
  const row = t.closest('[data-open-person]');
  if (row && !t.closest('button, a')) return openPerson(Number(row.dataset.openPerson));
});

// ---- routing -----------------------------------------------------------------------------------------
let current = null;
async function route() {
  const name = (location.hash.match(/^#\/(\w+)/) || [])[1];
  const view = views[name] ? name : 'overview';
  if (!views[name]) history.replaceState(null, '', '#/overview');
  current = view;
  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === view));
  document.body.classList.remove('menu-open');
  const root = $('#view');
  try {
    await views[view](root);
  } catch (err) {
    root.innerHTML = `<div class="card">${empty(I.alert, 'Couldn’t load this page', err.message, '<button class="btn btn-secondary" onclick="location.reload()">Try again</button>')}</div>`;
  }
}
async function refreshCurrent() {
  if (current) await views[current]($('#view')).catch(() => {});
}
addEventListener('hashchange', () => { closeDrawer(); route(); });

$('#logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' }).catch(() => {});
  location.replace('/login');
});

(async () => {
  const r = await fetch('/api/me', { credentials: 'same-origin' }).catch(() => null);
  if (!r || !r.ok) return location.replace('/login');
  const me = await r.json();
  if (me.role !== 'admin') return location.replace('/');
  $('#meName').textContent = me.username;
  $('.adm-me .adm-avatar').textContent = me.username[0] || 'A';
  document.body.hidden = false;
  loadLinks().catch(() => {});
  loadMediaTotals().catch(() => {});
  loadUnread().catch(() => {});
  setInterval(() => loadUnread().catch(() => {}), 60000);
  route();
})();
