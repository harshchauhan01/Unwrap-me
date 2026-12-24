// Admin only. Messages people left.
//   GET    /api/admin/messages[?userId=&limit=]  → { messages: [...], unread }   newest first
//   PATCH  /api/admin/messages  { ids: [..] } or { all: true }  → marks them read
//   DELETE /api/admin/messages  { id }  → deletes one
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { logActivity } from '../../_lib/data.js';

const pub = (m) => ({
  id: Number(m.id), userId: m.user_id, username: m.username, kind: m.kind, text: m.text, answers: m.answers ?? null, stars: m.stars == null ? null : Number(m.stars),
  createdAt: m.created_at, readAt: m.read_at,
});

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const p = new URL(request.url).searchParams;
  const userId = Number(p.get('userId')) || null;
  const limit = Math.min(500, Math.max(1, Number(p.get('limit')) || 200));
  const [rows, [{ n }]] = await Promise.all([q(
    `SELECT m.*, u.username FROM messages m JOIN users u ON u.id = m.user_id
     ${userId ? 'WHERE m.user_id = $1' : ''} ORDER BY m.created_at DESC LIMIT ${limit}`, userId ? [userId] : []), q('SELECT count(*) AS n FROM messages WHERE read_at IS NULL')]);
  return json({ messages: rows.map(pub), unread: Number(n) });
});

export const PATCH = route(async (request) => {
  await requireSession(request, 'admin');
  const body = await readJson(request);
  if (body.all === true) await q('UPDATE messages SET read_at = now() WHERE read_at IS NULL');
  else {
    const ids = (Array.isArray(body.ids) ? body.ids : []).map(Number).filter((x) => Number.isInteger(x) && x > 0).slice(0, 500);
    if (!ids.length) throw new HttpError(400, 'no messages given');
    await q('UPDATE messages SET read_at = now() WHERE read_at IS NULL AND id = ANY($1::bigint[])', [ids]);
  }
  const [{ n }] = await q('SELECT count(*) AS n FROM messages WHERE read_at IS NULL');
  return json({ ok: true, unread: Number(n) });
});

export const DELETE = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const { id } = await readJson(request);
  const [row] = await q('DELETE FROM messages m USING users u WHERE m.id = $1 AND u.id = m.user_id RETURNING u.username', [Number(id)]);
  if (!row) throw new HttpError(404, 'no such message');
  await logActivity(admin, 'admin_delete_message', { username: row.username });
  return json({ ok: true });
});
