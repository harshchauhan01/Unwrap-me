// Admin only. GET /api/admin/activity?username=&limit=  → { activity: [...] }, newest first
import { json, route } from '../../_lib/http.js';
import { requireSession, normName } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const url = new URL(request.url);
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 200));
  const who = normName(url.searchParams.get('username'));
  const rows = who
    ? await q('SELECT * FROM activity WHERE username = $1 ORDER BY created_at DESC LIMIT $2', [who, limit])
    : await q('SELECT * FROM activity ORDER BY created_at DESC LIMIT $1', [limit]);
  return json({
    activity: rows.map((r) => ({ id: Number(r.id), username: r.username, role: r.role, type: r.type, detail: r.detail, at: r.created_at })),
  });
});
