// Gift links, /g/<token> (rewritten to /api/magic?t=<token>).
//   GET                → a tiny page with the link's preview (title, picture). It logs nobody in and counts nothing:
//                        WhatsApp, iMessage and co. open links by themselves to draw that preview.
//   POST { token }     → what that page sends once a person is looking at it: logs them in → { to: '/' }
// A bad, expired, used-up or turned-off link goes to the login page with a message. Each open counts once
// toward the link's open limit, if it has one (except before their day: that only shows the countdown).
import { json, readJson, route } from '../_lib/http.js';
import { sessionCookie, opensIn } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { hashToken, looksLikeToken, siteOrigin } from '../_lib/links.js';
import { logActivity } from '../_lib/data.js';

const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The page reads the token from its own address, so the token is never written into the HTML.
const page = (site) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>a present for you ♡</title>
  <meta name="description" content="someone wrapped this up for you. open it to see what’s inside.">
  <meta name="robots" content="noindex">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="unwrap me">
  <meta property="og:title" content="a present for you ♡">
  <meta property="og:description" content="someone wrapped this up for you. open it to see what’s inside.">
  <meta property="og:image" content="${esc(site)}/assets/og.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#f5ecda">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <style>
    body { margin: 0; min-height: 100vh; min-height: 100dvh; display: grid; place-content: center; justify-items: center; gap: 18px; padding: 24px; box-sizing: border-box; background: #f5ecda; color: #4a2c22; font: italic 20px/1.4 Georgia, serif; text-align: center; }
    p { margin: 0; animation: in .4s .5s both; }
    button { font: inherit; color: #fff; background: #c3303a; border: 0; border-radius: 4px; padding: 12px 22px; cursor: pointer; }
    button:focus-visible { outline: 3px solid #4a2c22; outline-offset: 3px; }
    [hidden] { display: none; }
    @keyframes in { from { opacity: 0; } }
  </style>
</head>
<body>
  <p id="say" role="status">getting your present ready ♡</p>
  <button id="open" type="button" hidden>open my present ♡</button>
  <noscript>please turn on JavaScript to open your present</noscript>
  <script>
    const say = document.getElementById('say'), button = document.getElementById('open');
    // these draw previews; if one is really a person after all, they get the button
    const robot = /^WhatsApp\\/|facebookexternalhit|facebot|twitterbot|telegrambot|slackbot|discordbot|linkedinbot|skypeuripreview|googlebot|bingbot|applebot/i.test(navigator.userAgent);
    let busy = false;
    async function open() {
      if (busy) return;
      busy = true;
      button.hidden = true;
      say.textContent = 'getting your present ready ♡';
      try {
        const r = await fetch('/api/magic', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: location.pathname.split('/')[2] }) });
        if (!r.ok) throw new Error();
        location.replace((await r.json()).to);
      } catch {
        busy = false;
        ask('hmm, that didn’t work. try again?');
      }
    }
    function ask(text) { say.textContent = text; button.hidden = false; }
    button.addEventListener('click', open);
    // only once someone can see it: a preview or a page loaded ahead of time stays hidden
    const seen = () => !document.prerendering && document.visibilityState === 'visible';
    if (robot) ask('a present for you ♡');
    else if (seen()) open();
    else for (const e of ['visibilitychange', 'prerenderingchange']) document.addEventListener(e, () => { if (seen()) open(); });
  </script>
</body>
</html>`;

export const GET = route(async (request) => {
  const token = new URL(request.url).searchParams.get('t');
  const headers = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' };
  if (!looksLikeToken(token)) return new Response(null, { status: 302, headers: { ...headers, location: '/login?link=invalid' } });
  return new Response(page(siteOrigin(request)), { headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } });
});

export const POST = route(async (request) => {
  const { token } = await readJson(request);
  const go = (to, headers) => json({ to }, 200, headers);
  if (!looksLikeToken(token)) return go('/login?link=invalid');
  const [row] = await q(
    `SELECT l.id AS link_id, l.expires_at, l.max_uses, l.use_count, u.*
     FROM magic_links l JOIN users u ON u.id = l.user_id
     WHERE l.token_hash = $1`, [hashToken(token)]);
  if (!row) return go('/login?link=invalid');
  if (row.expires_at && new Date(row.expires_at) <= new Date()) return go('/login?link=expired');
  // counts this open, only while there are opens left (one statement, so two opens at once can't both slip in)
  const early = opensIn(row) > 0;
  const [used] = await q(
    `UPDATE magic_links SET last_used_at = now(), use_count = use_count + $2
     WHERE id = $1 AND (max_uses IS NULL OR use_count < max_uses) RETURNING use_count, max_uses`, [row.link_id, early ? 0 : 1]);
  if (!used) return go('/login?link=used');
  await q('UPDATE users SET last_seen_at = now() WHERE id = $1', [row.id]);
  const who = { username: row.username, role: 'user' };
  await logActivity(who, 'login', { via: 'link', early, link: row.link_id, open: Number(used.use_count), of: used.max_uses == null ? null : Number(used.max_uses) });
  return go('/', { 'set-cookie': sessionCookie(request, { ...who, passwordHash: row.password_hash }) });
});
