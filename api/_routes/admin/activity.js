// Admin only. GET /api/admin/activity?username=&limit=  → { activity: [...] }, newest first
// A wish comes with its text, read from the message itself: delete the message and it's gone from here too.
import { json, route } from '../../_lib/http.js';
import { requireSession, normName } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const url = new URL(request.url);
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 200));
  const who = normName(url.searchParams.get('username'));
  const rows = await q(
    `SELECT a.*, m.text AS wish FROM activity a LEFT JOIN messages m ON a.type = 'wish_made' AND m.kind = 'wish' AND m.id = (a.detail->>'id')::bigint
     ${who ? 'WHERE a.username = $2' : ''} ORDER BY a.created_at DESC LIMIT $1`, who ? [limit, who] : [limit]);
  return json({
    activity: rows.map((r) => ({ id: Number(r.id), username: r.username, role: r.role, type: r.type, detail: r.wish ? { ...r.detail, text: r.wish } : r.detail, at: r.created_at })),
  });
});
