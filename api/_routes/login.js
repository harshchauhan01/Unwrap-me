// POST /api/login  { username, password }  → sets the session cookie
import { json, readJson, route, sleep, HttpError } from '../_lib/http.js';
import { isAdminLogin, adminName, normName, verifyPassword, sessionCookie } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { logActivity } from '../_lib/data.js';

export const POST = route(async (request) => {
  const { username, password } = await readJson(request);
  const name = normName(username);
  if (!name || !password) throw new HttpError(400, 'type your name and secret word');

  if (isAdminLogin(name, password)) {
    const who = { username: adminName(), role: 'admin' };
    await logActivity(who, 'login');
    return json(who, 200, { 'set-cookie': sessionCookie(request, who) });
  }

  const [user] = await q('SELECT * FROM users WHERE username = $1', [name]);
  if (!user || !(await verifyPassword(String(password), user.password_hash))) {
    await sleep(600); // slows down guessing
    throw new HttpError(401, 'hmm, that\'s not the right secret word');
  }
  await q('UPDATE users SET last_seen_at = now() WHERE id = $1', [user.id]);
  const who = { username: user.username, role: 'user' };
  await logActivity(who, 'login');
  return json(who, 200, { 'set-cookie': sessionCookie(request, { ...who, passwordHash: user.password_hash }) });
});
