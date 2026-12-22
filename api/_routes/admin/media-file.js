// Admin only. GET /api/admin/media-file?id=<id>[&download=1]  → the photo or voice clip itself
import { route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/aac': 'aac' };

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const p = new URL(request.url).searchParams;
  const id = Number(p.get('id'));
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'bad id');
  const [m] = await q(
    `SELECT m.kind, m.mime, m.created_at, encode(m.data, 'base64') AS b64, u.username
     FROM media m JOIN users u ON u.id = m.user_id WHERE m.id = $1`, [id]);
  if (!m) throw new HttpError(404, 'not found');
  const body = Buffer.from(m.b64, 'base64');
  const d = new Date(m.created_at);
  const stamp = d.toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const name = `${m.username}-${m.kind}-${stamp}.${EXT[m.mime] || 'bin'}`;
  return new Response(body, {
    headers: {
      'content-type': m.mime,
      'content-length': String(body.length),
      'cache-control': 'private, max-age=86400',
      'x-content-type-options': 'nosniff',
      'content-disposition': `${p.get('download') ? 'attachment' : 'inline'}; filename="${name}"`,
    },
  });
});
