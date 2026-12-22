// GET /g/<token>  (rewritten to /api/magic?t=<token>)  → logs that person in and opens the app.
// A bad, expired, used-up or turned-off link goes to the login page with a message. Each open counts once
// toward the link's open limit, if it has one (except before their day: that only shows the countdown).
import { route } from '../_lib/http.js';
import { sessionCookie, opensIn } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { hashToken, looksLikeToken } from '../_lib/links.js';
import { logActivity } from '../_lib/data.js';

const go = (location, headers = {}) => new Response(null, {
  status: 302,
  headers: { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', ...headers },
});

export const GET = route(async (request) => {
  const token = new URL(request.url).searchParams.get('t');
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
