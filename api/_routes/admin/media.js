// Admin only. Saved photos and voice clips.
//   GET    /api/admin/media[?userId=&kind=&limit=]  → { media: [...], totals: { count, bytes, limit } }  (newest first, no file data)
//   DELETE /api/admin/media  { id }  or  { userId }  → deletes one, or everything saved for that person
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { logActivity } from '../../_lib/data.js';
import { KINDS, publicMedia, totalLimit } from '../../_lib/media.js';

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const p = new URL(request.url).searchParams;
  const where = [], params = [];
  const userId = Number(p.get('userId')) || null;
  if (userId) { params.push(userId); where.push(`m.user_id = $${params.length}`); }
  const kind = p.get('kind');
  if (kind && KINDS[kind]) { params.push(kind); where.push(`m.kind = $${params.length}`); }
  const limit = Math.min(500, Math.max(1, Number(p.get('limit')) || 200));
  const [rows, [t]] = await Promise.all([q(
    `SELECT m.id, m.user_id, m.kind, m.mime, m.size, m.duration_ms, m.created_at, u.username
     FROM media m JOIN users u ON u.id = m.user_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY m.created_at DESC LIMIT ${limit}`, params), q('SELECT count(*) AS n, COALESCE(sum(size), 0) AS bytes FROM media')]);
  return json({ media: rows.map(publicMedia), totals: { count: Number(t.n), bytes: Number(t.bytes), limit: totalLimit() } });
});

export const DELETE = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request);
  if (body.userId != null) {
    const rows = await q('DELETE FROM media m USING users u WHERE m.user_id = $1 AND u.id = m.user_id RETURNING u.username', [Number(body.userId)]);
    if (rows.length) await logActivity(admin, 'admin_delete_media', { username: rows[0].username, count: rows.length });
    return json({ ok: true, deleted: rows.length });
  }
  const [row] = await q('DELETE FROM media m USING users u WHERE m.id = $1 AND u.id = m.user_id RETURNING u.username, m.kind', [Number(body.id)]);
  if (!row) throw new HttpError(404, 'not found');
  await logActivity(admin, 'admin_delete_media', { username: row.username, kind: row.kind, count: 1 });
  return json({ ok: true, deleted: 1 });
});
