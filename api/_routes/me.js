// GET /api/me  → { username, role, saveMedia, name, opensIn } of whoever is logged in, or 401
import { json, route } from '../_lib/http.js';
import { requireSession, opensIn } from '../_lib/auth.js';
import { q } from '../_lib/db.js';

export const GET = route(async (request) => {
  const s = await requireSession(request);
  if (s.role === 'user') await q('UPDATE users SET last_seen_at = now() WHERE id = $1', [s.user.id]);
  // name: what they're called on the wrapping. opensIn: ms until their present may be opened (0 = now)
  return json({ username: s.username, role: s.role, name: s.role === 'user' ? s.user.nickname || s.username : '', opensIn: opensIn(s.user), saveMedia: s.role === 'user' && !!s.user.save_media });
});
