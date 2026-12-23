// Admin only. What people checked out with, and where to send it.
//   GET    /api/admin/orders[?userId=&limit=]  → { orders: [...], unread }   newest first
//   PATCH  /api/admin/orders  { ids: [..] }    → marks them seen
//   DELETE /api/admin/orders  { id }           → deletes one, address and all
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { logActivity } from '../../_lib/data.js';
import { publicOrder } from '../../_lib/shop.js';

const unread = async () => Number((await q('SELECT count(*) AS n FROM orders WHERE read_at IS NULL'))[0].n);

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const p = new URL(request.url).searchParams;
  const userId = Number(p.get('userId')) || null;
  const limit = Math.min(500, Math.max(1, Math.floor(Number(p.get('limit'))) || 200));
  const [rows, n] = await Promise.all([q(
    `SELECT o.*, u.username FROM orders o JOIN users u ON u.id = o.user_id
     ${userId ? 'WHERE o.user_id = $1' : ''} ORDER BY o.created_at DESC LIMIT ${limit}`, userId ? [userId] : []), unread()]);
  return json({ orders: rows.map(publicOrder), unread: n });
});

export const PATCH = route(async (request) => {
  await requireSession(request, 'admin');
  const body = await readJson(request);
  const ids = (Array.isArray(body.ids) ? body.ids : []).map(Number).filter((x) => Number.isInteger(x) && x > 0).slice(0, 500);
  if (!ids.length) throw new HttpError(400, 'no orders given');
  await q('UPDATE orders SET read_at = now() WHERE read_at IS NULL AND id = ANY($1::bigint[])', [ids]);
  return json({ ok: true, unread: await unread() });
});

export const DELETE = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const { id } = await readJson(request);
  const [row] = await q('DELETE FROM orders o USING users u WHERE o.id = $1 AND u.id = o.user_id RETURNING u.username', [Number(id) || 0]);
  if (!row) throw new HttpError(404, 'no such order');
  await logActivity(admin, 'admin_delete_order', { username: row.username });
  return json({ ok: true });
});
