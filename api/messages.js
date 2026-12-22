// POST /api/messages  { text, stars? }  → { saved: true, id }
// A message someone leaves back after opening their present. Saved for people (not the admin, who only
// previews the app: { saved: false }). Up to 1000 characters, and at most 30 a day per person.
import { json, readJson, route, HttpError } from './_lib/http.js';
import { requireSession } from './_lib/auth.js';
import { q } from './_lib/db.js';
import { logActivity } from './_lib/data.js';

const MAX_TEXT = 1000;

export const POST = route(async (request) => {
  const s = await requireSession(request);
  const body = await readJson(request);
  const text = String(body.text ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) throw new HttpError(400, 'write something first');
  if (text.length > MAX_TEXT) throw new HttpError(400, `that's a bit long: up to ${MAX_TEXT} characters`);
  const stars = Number.isInteger(body.stars) && body.stars >= 1 && body.stars <= 5 ? body.stars : null;
  if (s.role !== 'user') return json({ saved: false });
  const [{ n }] = await q(`SELECT count(*) AS n FROM messages WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [s.user.id]);
  if (Number(n) >= 30) throw new HttpError(429, 'that’s a lot of messages for one day ♡ try again tomorrow');
  const [row] = await q('INSERT INTO messages (user_id, text, stars) VALUES ($1, $2, $3) RETURNING id', [s.user.id, text, stars]);
  await logActivity(s, 'message_sent', { id: Number(row.id), length: text.length });
  return json({ saved: true, id: Number(row.id) }, 201);
});
