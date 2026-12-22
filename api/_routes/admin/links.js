// Admin only. Gift links.
//   GET    /api/admin/links[?userId=]                     → { links: [...] }, newest first
//   POST   /api/admin/links  { userId, expiresInDays, maxUses?, label? } → { link }   (null = never / no limit)
//   PATCH  /api/admin/links  { id, maxUses }                   → { link }   changes the open limit (null = no limit)
//   DELETE /api/admin/links  { id }                        → turns the link off
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { logActivity } from '../../_lib/data.js';
import { newToken, hashToken, encryptToken, publicLink, checkMaxUses } from '../../_lib/links.js';

const limit = (v) => { try { return checkMaxUses(v); } catch (e) { throw new HttpError(400, e.message); } };

const DAYS = [1, 7, 30, 90];

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const userId = Number(new URL(request.url).searchParams.get('userId')) || null;
  const rows = await q(
    `SELECT l.*, u.username FROM magic_links l JOIN users u ON u.id = l.user_id
     ${userId ? 'WHERE l.user_id = $1' : ''} ORDER BY l.created_at DESC`, userId ? [userId] : []);
  return json({ links: rows.map((r) => publicLink(r, request)) });
});

export const POST = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request);
  const [user] = await q('SELECT id, username FROM users WHERE id = $1', [Number(body.userId)]);
  if (!user) throw new HttpError(404, 'no such person');
  const days = body.expiresInDays == null ? null : Number(body.expiresInDays);
  if (days !== null && !DAYS.includes(days)) throw new HttpError(400, 'expiry: never, 1, 7, 30 or 90 days');
  const label = String(body.label ?? '').trim().slice(0, 60);
  const maxUses = limit(body.maxUses);
  const token = newToken();
  const [row] = await q(
    `INSERT INTO magic_links (user_id, token_hash, token_enc, label, max_uses, expires_at)
     VALUES ($1, $2, $3, $4, $5, ${days ? `now() + make_interval(days => ${days})` : 'NULL'}) RETURNING *`,
    [user.id, hashToken(token), encryptToken(token), label, maxUses]);
  await logActivity(admin, 'admin_create_link', { username: user.username, days, maxUses });
  return json({ link: publicLink({ ...row, username: user.username }, request) }, 201);
});

export const PATCH = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request);
  const maxUses = limit(body.maxUses);
  const [row] = await q(
    `UPDATE magic_links l SET max_uses = $2 FROM users u WHERE l.id = $1 AND u.id = l.user_id RETURNING l.*, u.username`,
    [Number(body.id), maxUses]);
  if (!row) throw new HttpError(404, 'no such link');
  await logActivity(admin, 'admin_update_link', { username: row.username, maxUses });
  return json({ link: publicLink(row, request) });
});

export const DELETE = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const { id } = await readJson(request);
  const [row] = await q(
    'DELETE FROM magic_links l USING users u WHERE l.id = $1 AND u.id = l.user_id RETURNING u.username', [Number(id)]);
  if (!row) throw new HttpError(404, 'no such link');
  await logActivity(admin, 'admin_revoke_link', { username: row.username });
  return json({ ok: true });
});
