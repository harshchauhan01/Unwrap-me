// POST /api/media?kind=photo|strip|reading|voice[&duration=ms]   body: the file itself (image/* or audio/*)
// Saves a photo or voice clip, only for a logged-in person the admin turned saving on for; for everyone
// else it saves nothing ({ saved: false }). The x-unwrap-upload header can't be sent by another site
// without a CORS preflight, which blocks cross-site uploads.
import { json, route, HttpError } from '../_lib/http.js';
import { requireOpen } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { KINDS, MAX_FILE, totalLimit, baseMime } from '../_lib/media.js';
import { logActivity } from '../_lib/data.js';

export const POST = route(async (request) => {
  if (request.headers.get('x-unwrap-upload') !== '1') throw new HttpError(400, 'missing upload header');
  const s = await requireOpen(request);
  if (s.role !== 'user' || !s.user.save_media) return json({ saved: false });
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  const mime = baseMime(request.headers.get('content-type'));
  if (!KINDS[kind]) throw new HttpError(400, 'unknown kind');
  if (!KINDS[kind].includes(mime)) throw new HttpError(415, `can't save ${mime || 'that'} as a ${kind}`);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_FILE) throw new HttpError(413, 'that file is too big');
  const buf = Buffer.from(await request.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'empty file');
  if (buf.length > MAX_FILE) throw new HttpError(413, 'that file is too big');
  const [{ used }] = await q('SELECT COALESCE(sum(size), 0) AS used FROM media');
  if (Number(used) + buf.length > totalLimit()) throw new HttpError(507, 'storage is full');
  const dur = Math.round(Number(url.searchParams.get('duration')));
  const duration = Number.isFinite(dur) && dur > 0 && dur < 3_600_000 ? dur : null;
  // sent as base64 text and decoded by Postgres, which works the same on Neon and the local database
  const [row] = await q(
    `INSERT INTO media (user_id, kind, mime, size, duration_ms, data) VALUES ($1, $2, $3, $4, $5, decode($6, 'base64')) RETURNING id`,
    [s.user.id, kind, mime, buf.length, duration, buf.toString('base64')]);
  await logActivity(s, `saved_${kind}`, { id: Number(row.id), size: buf.length });
  return json({ saved: true, id: Number(row.id) }, 201);
});
