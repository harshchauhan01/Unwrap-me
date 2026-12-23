// Admin only. The shop items each person sees.
//   GET    /api/admin/shop?userId=<id>  → { on, items: [...], message, paidBy }
//   POST   /api/admin/shop  { userId, name, price, description?, emoji?, image? }  → adds an item
//   PATCH  /api/admin/shop  { id, …same }  → changes one (image: null removes the picture; left out = keep it)
//   PATCH  /api/admin/shop  { userId, message }  → the message they see before the items ('' = the usual one)
//   PATCH  /api/admin/shop  { userId, on }  → turns the shop on or off for them (off to begin with)
//   PATCH  /api/admin/shop  { paidBy }  → "paid by: …" on everyone's bill ('' = the usual words)
//   DELETE /api/admin/shop  { id }
// image is a data URL (JPEG, PNG or WebP), made small in the browser first.
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { logActivity } from '../../_lib/data.js';
import { ITEM_COLS, publicItem, getPaidBy, DEFAULT_PAID_BY } from '../../_lib/shop.js';

const MAX_ITEMS = 60;
const MAX_IMAGE = 600 * 1024;
const BODY = 900 * 1024;

function clean(b) {
  const name = String(b.name ?? '').trim().slice(0, 80);
  if (!name) throw new HttpError(400, 'give it a name');
  const price = b.price === '' || b.price == null ? NaN : Math.round(Number(b.price) * 100) / 100;
  if (!Number.isFinite(price) || price < 0 || price > 9999999) throw new HttpError(400, 'price: a number from 0 up');
  return { name, price, description: String(b.description ?? '').trim().slice(0, 200), emoji: [...String(b.emoji ?? '').trim()].slice(0, 8).join('') };
}
function picture(v) {
  if (!v) return { mime: null, b64: null };
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/.exec(String(v));
  if (!m) throw new HttpError(400, 'the picture should be a JPEG, PNG or WebP');
  if (m[2].length * 0.75 > MAX_IMAGE) throw new HttpError(413, 'that picture is too big');
  return { mime: m[1], b64: m[2] };
}

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const userId = Number(new URL(request.url).searchParams.get('userId'));
  if (!Number.isInteger(userId) || userId < 1) throw new HttpError(400, 'whose items?');
  const [[u], paidBy, items] = await Promise.all([
    q('SELECT shop_message, shop_on FROM users WHERE id = $1', [userId]), getPaidBy(),
    q(`SELECT ${ITEM_COLS} FROM shop_items WHERE user_id = $1 ORDER BY id`, [userId]),
  ]);
  if (!u) throw new HttpError(404, 'no such person');
  return json({ on: !!u.shop_on, message: u.shop_message, paidBy, items: items.map(publicItem) });
});

export const POST = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request, BODY);
  const it = clean(body), pic = picture(body.image);
  const [u] = await q('SELECT id, username, (SELECT count(*) FROM shop_items WHERE user_id = users.id) AS n FROM users WHERE id = $1', [Number(body.userId) || 0]);
  if (!u) throw new HttpError(404, 'no such person');
  if (Number(u.n) >= MAX_ITEMS) throw new HttpError(400, `up to ${MAX_ITEMS} items each`);
  const [row] = await q(
    `INSERT INTO shop_items (user_id, name, description, price, emoji, image_mime, image)
     VALUES ($1, $2, $3, $4, $5, $6, decode($7, 'base64')) RETURNING ${ITEM_COLS}`,
    [u.id, it.name, it.description, it.price, it.emoji, pic.mime, pic.b64]);
  await logActivity(admin, 'admin_add_item', { username: u.username, name: it.name });
  return json({ item: publicItem(row) }, 201);
});

export const PATCH = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request, BODY);
  if (typeof body.on === 'boolean') {
    const [u] = await q('UPDATE users SET shop_on = $2 WHERE id = $1 RETURNING username', [Number(body.userId) || 0, body.on]);
    if (!u) throw new HttpError(404, 'no such person');
    await logActivity(admin, body.on ? 'admin_shop_on' : 'admin_shop_off', { username: u.username });
    return json({ on: body.on });
  }
  if (body.paidBy !== undefined) {
    const paidBy = String(body.paidBy ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || DEFAULT_PAID_BY;
    await q("INSERT INTO settings (key, value) VALUES ('shop', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = excluded.value", [JSON.stringify({ paidBy })]);
    await logActivity(admin, 'admin_paid_by', { text: paidBy });
    return json({ paidBy });
  }
  if (body.message !== undefined) {
    const message = String(body.message ?? '').replace(/\r\n/g, '\n').trim().slice(0, 1000);
    const [u] = await q('UPDATE users SET shop_message = $2 WHERE id = $1 RETURNING username', [Number(body.userId) || 0, message]);
    if (!u) throw new HttpError(404, 'no such person');
    await logActivity(admin, 'admin_shop_message', { username: u.username });
    return json({ message });
  }
  const it = clean(body);
  const id = Number(body.id) || 0;
  let [row] = await q(`UPDATE shop_items SET name = $2, description = $3, price = $4, emoji = $5 WHERE id = $1 RETURNING ${ITEM_COLS}`,
    [id, it.name, it.description, it.price, it.emoji]);
  if (!row) throw new HttpError(404, 'no such item');
  if (body.image !== undefined) {
    const pic = picture(body.image);
    [row] = await q(`UPDATE shop_items SET image_mime = $2, image = decode($3, 'base64'), version = version + 1 WHERE id = $1 RETURNING ${ITEM_COLS}`, [id, pic.mime, pic.b64]);
  }
  return json({ item: publicItem(row) });
});

export const DELETE = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const { id } = await readJson(request);
  const [row] = await q('DELETE FROM shop_items i USING users u WHERE i.id = $1 AND u.id = i.user_id RETURNING u.username, i.name', [Number(id) || 0]);
  if (!row) throw new HttpError(404, 'no such item');
  await logActivity(admin, 'admin_delete_item', { username: row.username, name: row.name });
  return json({ ok: true });
});
