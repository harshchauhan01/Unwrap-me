// Passwords, the session cookie and who's logged in.
import { scrypt, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';
import { q } from './db.js';
import { HttpError } from './http.js';

const COOKIE = 'uw_session';
const WEEK = 7 * 24 * 3600;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET must be set (at least 16 characters)');
  return s;
}
const hmac = (data) => createHmac('sha256', secret()).update(data).digest('base64url');
const sha = (s) => createHash('sha256').update(String(s)).digest();
const sameText = (a, b) => timingSafeEqual(sha(a), sha(b)); // constant time, any lengths

// ---- passwords (scrypt, built into Node) -------------------------------------------------
const scryptAsync = (pw, salt, keylen, opts) => new Promise((res, rej) => scrypt(pw, salt, keylen, opts, (e, k) => (e ? rej(e) : res(k))));
const N = 16384, R = 8, P = 1, KEYLEN = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [kind, n, r, p, salt, hash] = String(stored).split('$');
  if (kind !== 'scrypt') return false;
  const want = Buffer.from(hash, 'base64');
  const got = await scryptAsync(password, Buffer.from(salt, 'base64'), want.length, { N: +n, r: +r, p: +p });
  return got.length === want.length && timingSafeEqual(got, want);
}

// ---- the admin, from .env ----------------------------------------------------------------
export const normName = (s) => String(s ?? '').trim().toLowerCase();
export function adminName() {
  const u = normName(process.env.ADMIN_USERNAME);
  if (!u || !process.env.ADMIN_PASSWORD) throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be set');
  return u;
}
export function isAdminLogin(username, password) {
  const ok = sameText(normName(username), adminName());
  const okPw = sameText(String(password ?? ''), process.env.ADMIN_PASSWORD);
  return ok && okPw;
}
// changes when ADMIN_PASSWORD changes, so a new password logs the admin out everywhere
const adminVersion = () => hmac(`admin:${process.env.ADMIN_PASSWORD}`).slice(0, 12);
// changes when a user's password changes, so a reset logs them out everywhere
const userVersion = (hash) => hmac(`user:${hash}`).slice(0, 12);

// ---- the session cookie ------------------------------------------------------------------
function makeToken(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + WEEK })).toString('base64url');
  return `${body}.${hmac(body)}`;
}
function readToken(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !sameText(sig, hmac(body))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}

function cookieFlags(request) {
  const https = request.headers.get('x-forwarded-proto') === 'https' || new URL(request.url).protocol === 'https:';
  return `Path=/; HttpOnly; SameSite=Lax${https ? '; Secure' : ''}`;
}
export function sessionCookie(request, who) {
  const token = who.role === 'admin'
    ? makeToken({ u: who.username, r: 'admin', v: adminVersion() })
    : makeToken({ u: who.username, r: 'user', v: userVersion(who.passwordHash) });
  return `${COOKIE}=${token}; Max-Age=${WEEK}; ${cookieFlags(request)}`;
}
export function clearCookie(request) {
  return `${COOKIE}=; Max-Age=0; ${cookieFlags(request)}`;
}

function cookieValue(request) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return null;
}

/** Who's logged in: { username, role, user? } or null. */
export async function getSession(request) {
  const p = readToken(cookieValue(request));
  if (!p) return null;
  if (p.r === 'admin') {
    return p.u === adminName() && sameText(p.v, adminVersion()) ? { username: p.u, role: 'admin' } : null;
  }
  const [user] = await q('SELECT * FROM users WHERE username = $1', [p.u]);
  if (!user || !sameText(p.v, userVersion(user.password_hash))) return null;
  return { username: user.username, role: 'user', user };
}

/** How long until this person may open their present, in ms (0 = now). */
export const opensIn = (user) => (user?.opens_at ? Math.max(0, new Date(user.opens_at) - Date.now()) : 0);

/** The session, if their present may be opened already; else a 423, so nothing can be seen early. */
export async function requireOpen(request) {
  const s = await requireSession(request);
  if (opensIn(s.user) > 0) throw new HttpError(423, 'not yet! your present opens soon ♡');
  return s;
}

/** The session, or a 401 (or 403 when a role is required and it's someone else). */
export async function requireSession(request, role) {
  const s = await getSession(request);
  if (!s) throw new HttpError(401, 'please log in');
  if (role && s.role !== role) throw new HttpError(403, 'not allowed');
  return s;
}
