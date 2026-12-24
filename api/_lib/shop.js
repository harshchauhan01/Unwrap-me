// What a shop item and an order look like to the browser, and who "pays" the bill.
import { createHash } from 'node:crypto';
import { q } from './db.js';

/** "paid by: …" at the end of every bill: the admin's words, or the usual ones. */
export const DEFAULT_PAID_BY = 'your smile';
export async function getPaidBy() {
  const [row] = await q("SELECT value FROM settings WHERE key = 'shop'");
  return row?.value?.paidBy || DEFAULT_PAID_BY;
}

export const ITEM_COLS = 'id, user_id, name, description, price, emoji, image_mime, version';

export const publicItem = (i) => ({
  id: i.id, userId: i.user_id, name: i.name, description: i.description, price: Number(i.price), emoji: i.emoji,
  image: i.image_mime ? `/api/shop?image=${i.id}&v=${i.version}` : null,
});

// The token on a bill, the same one the admin sees with the order: made from the order itself, so it never changes.
// No letters or numbers that look alike
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const tokenOf = (o) => `SANTA-${[...createHash('sha256').update(`${Number(o.id)}|${new Date(o.created_at).toISOString()}`).digest().subarray(0, 5)].map((n) => LETTERS[n % LETTERS.length]).join('')}`;

export const publicOrder = (o) => ({
  id: Number(o.id), token: tokenOf(o), userId: o.user_id, username: o.username, items: o.items, total: Number(o.total), suggestion: o.suggestion, address: o.address,
  createdAt: o.created_at, readAt: o.read_at,
});
