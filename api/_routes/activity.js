// POST /api/activity  { type, detail? }  → records something the logged-in person did
import { json, readJson, route, HttpError } from '../_lib/http.js';
import { requireSession } from '../_lib/auth.js';
import { logActivity } from '../_lib/data.js';

export const POST = route(async (request) => {
  const s = await requireSession(request);
  const { type, detail } = await readJson(request);
  if (typeof type !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(type) || type === 'login') throw new HttpError(400, 'bad activity type');
  let d = null;
  if (detail != null) {
    if (typeof detail !== 'object' || Array.isArray(detail) || JSON.stringify(detail).length > 500) throw new HttpError(400, 'bad detail');
    d = detail;
  }
  await logActivity(s, type, d);
  return json({ ok: true });
});
