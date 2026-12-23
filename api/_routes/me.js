// GET /api/me  → { username, role, saveMedia, name, opensIn, extras } of whoever is logged in, or 401
import { json, route } from '../_lib/http.js';
import { requireSession, opensIn } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { EXTRAS, extrasOf } from '../_lib/data.js';

export const GET = route(async (request) => {
  const s = await requireSession(request);
  if (s.role === 'user') await q('UPDATE users SET last_seen_at = now() WHERE id = $1', [s.user.id]).catch(() => {}); // (not worth failing for)
  // name: what they're called on the wrapping. opensIn: ms until their present may be opened (0 = now)
  // extras: the christmas extras they have (the admin, who's only trying the app, has them all)
  const extras = s.role === 'user' ? extrasOf(s.user) : Object.fromEntries(EXTRAS.map((k) => [k, true]));
  return json({ username: s.username, role: s.role, name: s.role === 'user' ? s.user.nickname || s.username : '', opensIn: opensIn(s.user), extras, saveMedia: s.role === 'user' && !!s.user.save_media });
});
