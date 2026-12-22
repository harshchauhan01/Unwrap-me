// "want to explore more?": the little shop. Only for people the admin turned it on for; each
// sees only the items picked for them.
//   GET  /api/shop              → { items: [...], message }   message: the admin's words before the shop ('' = the usual ones)
//   GET  /api/shop?image=<id>   → an item's picture (theirs only; the admin can see all)
//   POST /api/shop  { items: [{ id, qty }], suggestion?, address: { name, phone, line, city, pin } }  → { order, paidBy } the bill
// suggestion: something they'd like that isn't in the shop (fine on its own, with no items).
// Nothing is charged. Prices always come from the database, never from the browser.
import { json, readJson, route, HttpError } from '../_lib/http.js';
import { requireOpen } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { logActivity } from '../_lib/data.js';
import { ITEM_COLS, publicItem, publicOrder, getPaidBy } from '../_lib/shop.js';

const MAX_QTY = 10;

export const GET = route(async (request) => {
  const s = await requireOpen(request);
  const image = new URL(request.url).searchParams.get('image');
  if (image != null) {
    const id = Number(image);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'bad id');
    const [row] = await q(`SELECT user_id, image_mime, encode(image, 'base64') AS b64 FROM shop_items WHERE id = $1 AND image IS NOT NULL`, [id]);
    if (!row || (s.role !== 'admin' && (row.user_id !== s.user.id || !s.user.shop_on))) throw new HttpError(404, 'not found');
    return new Response(Buffer.from(row.b64, 'base64'), {
      headers: { 'content-type': row.image_mime, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' },
    });
  }
  if (s.role !== 'user' || !s.user.shop_on) return json({ items: [], message: '' });
  return json({ items: (await q(`SELECT ${ITEM_COLS} FROM shop_items WHERE user_id = $1 ORDER BY id`, [s.user.id])).map(publicItem), message: s.user.shop_message || '' });
});

const line = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export const POST = route(async (request) => {
  const s = await requireOpen(request);
  if (s.role !== 'user') throw new HttpError(403, 'only the people you made this for can check out');
  if (!s.user.shop_on) throw new HttpError(403, 'the shop is closed right now');
  const body = await readJson(request);

  const a = body.address || {};
  const address = { name: line(a.name, 80), phone: line(a.phone, 24), line: line(a.line, 300), city: line(a.city, 80), pin: line(a.pin, 16) };
  if (!address.name) throw new HttpError(400, 'who is it for? add a name');
  if (!address.line) throw new HttpError(400, 'add an address');
  if (!address.city) throw new HttpError(400, 'add a city');
  if (!address.pin) throw new HttpError(400, 'add a PIN code');

  const suggestion = String(body.suggestion ?? '').replace(/\r\n/g, '\n').trim().slice(0, 500);
  const want = new Map();
  for (const x of (Array.isArray(body.items) ? body.items : []).slice(0, 100)) {
    const id = Number(x?.id), qty = Number(x?.qty);
    if (!Number.isInteger(id) || id < 1 || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY || want.has(id)) throw new HttpError(400, 'something in the cart isn’t right');
    want.set(id, qty);
  }
  if (!want.size && !suggestion) throw new HttpError(400, 'your cart is empty');
  const rows = !want.size ? [] : await q(`SELECT ${ITEM_COLS} FROM shop_items WHERE user_id = $1 AND id = ANY($2::int[]) ORDER BY id`, [s.user.id, [...want.keys()]]);
  if (rows.length !== want.size) throw new HttpError(409, 'something in your cart isn’t there any more. have another look?');

  const [{ n }] = await q(`SELECT count(*) AS n FROM orders WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [s.user.id]);
  if (Number(n) >= 20) throw new HttpError(429, 'that’s a lot of shopping for one day ♡ try again tomorrow');

  const items = rows.map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, price: Number(r.price), qty: want.get(r.id) }));
  const total = items.reduce((t, i) => t + Math.round(i.price * 100) * i.qty, 0) / 100;
  const [o] = await q('INSERT INTO orders (user_id, items, total, address, suggestion) VALUES ($1, $2::jsonb, $3, $4::jsonb, $5) RETURNING *',
    [s.user.id, JSON.stringify(items), total, JSON.stringify(address), suggestion]);
  await logActivity(s, 'shop_order', { id: Number(o.id), count: items.reduce((t, i) => t + i.qty, 0), total, suggested: !!suggestion }); // (never the address)
  return json({ order: publicOrder(o), paidBy: await getPaidBy() }, 201);
});
