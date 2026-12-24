// Admin only. People who can log in.
//   GET    /api/admin/users                                   → { users: [...] }
//   POST   /api/admin/users  (also takes saveMedia: true)  { username, password, note }      → creates someone
//   PATCH  /api/admin/users  { id, username?, password?, note?, saveMedia?, opensAt?, nickname?, pages?, questions?, extras? } → changes them (a new password logs them out)
//   DELETE /api/admin/users  { id }                            → removes them (their activity stays)
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession, hashPassword } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { checkUsername, checkPassword, checkOpensAt, cleanNote, cleanPages, cleanQuestions, cleanExtras, publicUser, logActivity } from '../../_lib/data.js';

const LIST = `
  SELECT u.*, a.last_activity, COALESCE(a.n, 0) AS activity_count, COALESCE(l.n, 0) AS link_count,
    COALESCE(m.n, 0) AS media_count, COALESCE(m.bytes, 0) AS media_bytes
  FROM users u
  LEFT JOIN (SELECT username, max(created_at) AS last_activity, count(*) AS n FROM activity WHERE role = 'user' GROUP BY username) a
    ON a.username = u.username
  LEFT JOIN (SELECT user_id, count(*) AS n FROM magic_links WHERE (expires_at IS NULL OR expires_at > now()) AND (max_uses IS NULL OR use_count < max_uses) GROUP BY user_id) l
    ON l.user_id = u.id
  LEFT JOIN (SELECT user_id, count(*) AS n, sum(size) AS bytes FROM media GROUP BY user_id) m
    ON m.user_id = u.id
  ORDER BY u.created_at`;

async function one(id) {
  const [u] = await q('SELECT * FROM users WHERE id = $1', [id]);
  if (!u) throw new HttpError(404, 'no such person');
  return u;
}
const isTaken = (err) => err?.code === '23505' || /duplicate key|unique/i.test(err?.message || '');

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  return json({ users: (await q(LIST)).map(publicUser) });
});

export const POST = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request);
  const username = checkUsername(body.username);
  const hash = await hashPassword(checkPassword(body.password));
  const note = cleanNote(body.note);
  try {
    const [u] = await q('INSERT INTO users (username, password_hash, note_to, note_text, note_from, save_media) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [username, hash, note.to, note.text, note.from, body.saveMedia === true]);
    await logActivity(admin, 'admin_create_user', { username });
    if (body.saveMedia === true) await logActivity(admin, 'admin_media_on', { username });
    return json({ user: publicUser(u) }, 201);
  } catch (err) {
    if (isTaken(err)) throw new HttpError(409, 'someone already has that username');
    throw err;
  }
});

export const PATCH = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const body = await readJson(request, 40000);
  const u = await one(Number(body.id));
  const username = body.username != null ? checkUsername(body.username) : u.username;
  const hash = body.password ? await hashPassword(checkPassword(body.password)) : u.password_hash;
  const note = body.note ? cleanNote(body.note) : { to: u.note_to, text: u.note_text, from: u.note_from };
  const opensAt = body.opensAt !== undefined ? checkOpensAt(body.opensAt) : u.opens_at; // (null: open any time)
  const nickname = body.nickname !== undefined ? String(body.nickname ?? '').replace(/\s+/g, ' ').trim().slice(0, 22) : u.nickname;
  const pages = body.pages !== undefined ? cleanPages(body.pages) : u.pages;
  const questions = body.questions !== undefined ? cleanQuestions(body.questions) : u.questions;
  const extras = body.extras !== undefined ? cleanExtras(body.extras) : {}; // (only the switches that changed)
  const saveMedia = typeof body.saveMedia === 'boolean' ? body.saveMedia : !!u.save_media;
  try {
    const [nu] = await q('UPDATE users SET username = $2, password_hash = $3, note_to = $4, note_text = $5, note_from = $6, save_media = $7, opens_at = $8, nickname = $9, pages = $10::jsonb, extras = extras || $11::jsonb, questions = $12::jsonb WHERE id = $1 RETURNING *',
      [u.id, username, hash, note.to, note.text, note.from, saveMedia, opensAt, nickname, JSON.stringify(pages), JSON.stringify(extras), JSON.stringify(questions)]);
    for (const [extra, on] of Object.entries(extras)) await logActivity(admin, on ? 'admin_extra_on' : 'admin_extra_off', { username, extra });
    if (body.pages !== undefined) await logActivity(admin, 'admin_pages', { username, pages: pages.length });
    if (body.questions !== undefined) await logActivity(admin, 'admin_questions', { username, questions: questions.length });
    if (body.opensAt !== undefined) await logActivity(admin, opensAt ? 'admin_lock' : 'admin_unlock', { username, opensAt });
    if (username !== u.username) await q('UPDATE activity SET username = $2 WHERE username = $1 AND role = $3', [u.username, username, 'user']);
    if (saveMedia !== !!u.save_media) await logActivity(admin, saveMedia ? 'admin_media_on' : 'admin_media_off', { username });
    if (body.username != null || body.password || body.note) await logActivity(admin, 'admin_update_user', { username, password: !!body.password, note: !!body.note });
    return json({ user: publicUser(nu) });
  } catch (err) {
    if (isTaken(err)) throw new HttpError(409, 'someone already has that username');
    throw err;
  }
});

export const DELETE = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const u = await one(Number((await readJson(request)).id));
  await q('DELETE FROM users WHERE id = $1', [u.id]);
  await logActivity(admin, 'admin_delete_user', { username: u.username });
  return json({ ok: true });
});
