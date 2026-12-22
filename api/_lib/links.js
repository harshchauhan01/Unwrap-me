// Gift links (/g/<token>): random tokens, stored as a hash (for lookup) and AES-GCM encrypted with a key
// derived from SESSION_SECRET (so the admin can copy the link again; a database copy alone can't use them).
import { randomBytes, createHash, createCipheriv, createDecipheriv } from 'node:crypto';

const key = () => createHash('sha256').update(`gift-links:${process.env.SESSION_SECRET}`).digest();

export const newToken = () => randomBytes(24).toString('base64url'); // 32 characters
export const hashToken = (t) => createHash('sha256').update(String(t)).digest('hex');
export const looksLikeToken = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{32}$/.test(t);

export function encryptToken(token) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([c.update(token, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url');
}

export function decryptToken(enc) {
  try {
    const b = Buffer.from(enc, 'base64url');
    const d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch {
    return null; // SESSION_SECRET changed: the link still works, it just can't be shown again
  }
}

/** A link's open limit from the admin: null (no limit) or a whole number from 1 to 1000. */
export function checkMaxUses(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 1000) throw Object.assign(new Error('open limit: 1 to 1000 times, or no limit'), { status: 400 });
  return n;
}

export function siteOrigin(request) {
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host;
  const proto = request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
  return `${proto}://${host}`;
}

export function publicLink(row, request) {
  const token = decryptToken(row.token_enc);
  const expired = !!row.expires_at && new Date(row.expires_at) <= new Date();
  const useCount = Number(row.use_count || 0);
  const maxUses = row.max_uses == null ? null : Number(row.max_uses);
  const usedUp = maxUses != null && useCount >= maxUses;
  return {
    id: row.id, userId: row.user_id, username: row.username, label: row.label,
    url: token ? `${siteOrigin(request)}/g/${token}` : null,
    createdAt: row.created_at, expiresAt: row.expires_at, lastUsedAt: row.last_used_at, useCount, maxUses, expired, usedUp,
    active: !expired && !usedUp,
  };
}
