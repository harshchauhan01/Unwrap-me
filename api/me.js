// GET /api/me  → { username, role, saveMedia } of whoever is logged in, or 401
import { json, route } from './_lib/http.js';
import { requireSession } from './_lib/auth.js';
import { q } from './_lib/db.js';

export const GET = route(async (request) => {
  const s = await requireSession(request);
  if (s.role === 'user') await q('UPDATE users SET last_seen_at = now() WHERE id = $1', [s.user.id]);
  return json({ username: s.username, role: s.role, saveMedia: s.role === 'user' && !!s.user.save_media });
});
