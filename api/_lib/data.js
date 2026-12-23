// Notes, users and activity: validation and the queries the routes share.
import { q } from './db.js';
import { HttpError } from './http.js';
import { adminName, normName } from './auth.js';

export const DEFAULT_NOTE = {
  to: 'you',
  text: 'merry christmas!\n\nthank you for being the best present this year.\nmay your days be full of warm lights, soft snow and people who make you smile.\n\nwith love ♡',
  from: 'the unwrap me elves',
};

const clip = (s, n) => String(s ?? '').trim().slice(0, n);

export function cleanNote(n = {}) {
  return { to: clip(n.to, 60), text: String(n.text ?? '').replace(/\r\n/g, '\n').trim().slice(0, 2000), from: clip(n.from, 60) };
}

export const MAX_PAGES = 20, PAGE_LENGTH = 400;
/** The pages of a personal note, from the admin: empty ones are dropped. */
export function cleanPages(v) {
  if (!Array.isArray(v) || v.some((p) => typeof p !== 'string')) throw new HttpError(400, 'bad pages');
  const pages = v.map((p) => p.replace(/\r\n/g, '\n').trim()).filter(Boolean);
  if (pages.length > MAX_PAGES) throw new HttpError(400, `up to ${MAX_PAGES} pages`);
  const long = pages.findIndex((p) => p.length > PAGE_LENGTH);
  if (long >= 0) throw new HttpError(400, `page ${long + 1} is too long: up to ${PAGE_LENGTH} characters`);
  return pages;
}

// the optional christmas extras: everyone has them, unless the admin turns one off for them
export const EXTRAS = ['filters', 'snow', 'wish', 'frames'];
export const extrasOf = (u) => Object.fromEntries(EXTRAS.map((k) => [k, u?.extras?.[k] !== false]));
/** The switches the admin changed, e.g. { snow: true }: only known ones, only on or off. */
export function cleanExtras(v) {
  const ok = v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([k, on]) => EXTRAS.includes(k) && typeof on === 'boolean');
  if (!ok) throw new HttpError(400, 'bad extras');
  return v;
}

export function checkUsername(raw) {
  const u = normName(raw);
  if (!/^[a-z0-9._-]{3,32}$/.test(u)) throw new HttpError(400, 'username: 3–32 letters, numbers, dots, dashes or underscores');
  if (u === adminName()) throw new HttpError(400, 'that username is taken by the admin');
  return u;
}

/** The day a present opens, from the admin: null (any time), or a moment from now up to two years ahead. */
export function checkOpensAt(v) {
  if (v == null || v === '') return null;
  const d = new Date(v);
  if (typeof v !== 'string' || Number.isNaN(d.getTime())) throw new HttpError(400, 'pick a date and time');
  if (d <= new Date()) throw new HttpError(400, 'pick a time that\'s still to come');
  if (d - Date.now() > 2 * 366 * 86400000) throw new HttpError(400, 'that\'s too far away: up to two years');
  return d.toISOString();
}

export function checkPassword(raw) {
  const p = String(raw ?? '');
  if (p.length < 6 || p.length > 128) throw new HttpError(400, 'password: 6–128 characters');
  return p;
}

export async function getDefaultNote() {
  const [row] = await q("SELECT value FROM settings WHERE key = 'default_note'");
  return { ...DEFAULT_NOTE, ...(row?.value || {}) };
}

/** The note a logged-in person sees: their own if the admin wrote one, else the default. */
export async function noteFor(session) {
  const u = session.user;
  if (u && u.note_text) return { to: u.note_to || u.username, text: u.note_text, from: u.note_from || DEFAULT_NOTE.from, personal: true };
  const d = await getDefaultNote();
  return { ...d, to: session.role === 'user' && d.to === DEFAULT_NOTE.to ? session.username : d.to, personal: false };
}

/** Notes it down. Best effort: what they did has already happened, so a missed line here must not turn it into an error. */
export async function logActivity(session, type, detail = null) {
  await q('INSERT INTO activity (username, role, type, detail) VALUES ($1, $2, $3, $4::jsonb)', [
    session.username, session.role, type, detail == null ? null : JSON.stringify(detail),
  ]).catch((err) => console.error('activity not saved:', type, err.message));
}

export function publicUser(u) {
  return {
    id: u.id, username: u.username, note: { to: u.note_to, text: u.note_text, from: u.note_from },
    createdAt: u.created_at, lastSeenAt: u.last_seen_at, lastActivity: u.last_activity ?? null, activityCount: Number(u.activity_count ?? 0), linkCount: Number(u.link_count ?? 0),
    opensAt: u.opens_at ?? null, nickname: u.nickname || '', pages: u.pages || [], extras: extrasOf(u),
    saveMedia: !!u.save_media, mediaCount: Number(u.media_count ?? 0), mediaBytes: Number(u.media_bytes ?? 0),
  };
}
