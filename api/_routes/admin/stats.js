// Admin only. GET /api/admin/stats  → the numbers on the Overview page and in the sidebar
import { json, route } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  const [r] = await q(`SELECT
    (SELECT count(*) FROM users) AS people,
    (SELECT count(*) FROM users WHERE last_seen_at IS NOT NULL) AS people_seen,
    (SELECT count(*) FROM activity WHERE role = 'user' AND type = 'login' AND created_at > now() - interval '7 days') AS logins_7d,
    (SELECT count(*) FROM activity WHERE role = 'user' AND type = 'gift_open') AS gifts_opened,
    (SELECT count(*) FROM activity WHERE role = 'user' AND type = 'note_read') AS notes_read,
    (SELECT count(*) FROM activity WHERE role = 'user' AND type = 'rating') AS ratings,
    (SELECT round(avg((detail->>'stars')::numeric), 1) FROM activity WHERE role = 'user' AND type = 'rating') AS avg_rating,
    (SELECT count(*) FROM magic_links WHERE (expires_at IS NULL OR expires_at > now()) AND (max_uses IS NULL OR use_count < max_uses)) AS active_links,
    (SELECT count(*) FROM media) AS media_count,
    (SELECT COALESCE(sum(size), 0) FROM media) AS media_bytes,
    (SELECT count(*) FROM messages) AS messages,
    (SELECT count(*) FROM messages WHERE read_at IS NULL) AS unread_messages,
    (SELECT count(*) FROM orders WHERE read_at IS NULL) AS unread_orders`);
  const n = (v) => (v == null ? null : Number(v));
  return json({
    people: n(r.people), peopleSeen: n(r.people_seen), logins7d: n(r.logins_7d), giftsOpened: n(r.gifts_opened),
    notesRead: n(r.notes_read), ratings: n(r.ratings), avgRating: n(r.avg_rating), activeLinks: n(r.active_links), mediaCount: n(r.media_count), mediaBytes: n(r.media_bytes),
    messages: n(r.messages), unreadMessages: n(r.unread_messages), unreadOrders: n(r.unread_orders),
  });
});
