// The whole server as one Vercel Function: Vercel's free plan allows 12 per deployment and counts every file
// in api/, so the routes live in api/_routes (folders starting with _ aren't counted) and this picks one.
// vercel.json sends /api/<path> here with the path in ?__path=; locally (dev.mjs) it comes from the address.
import * as activity from './_routes/activity.js';
import * as login from './_routes/login.js';
import * as logout from './_routes/logout.js';
import * as magic from './_routes/magic.js';
import * as me from './_routes/me.js';
import * as media from './_routes/media.js';
import * as messages from './_routes/messages.js';
import * as note from './_routes/note.js';
import * as shop from './_routes/shop.js';
import * as adminActivity from './_routes/admin/activity.js';
import * as adminLinks from './_routes/admin/links.js';
import * as adminMediaFile from './_routes/admin/media-file.js';
import * as adminMedia from './_routes/admin/media.js';
import * as adminMessages from './_routes/admin/messages.js';
import * as adminOrders from './_routes/admin/orders.js';
import * as adminSettings from './_routes/admin/settings.js';
import * as adminShop from './_routes/admin/shop.js';
import * as adminStats from './_routes/admin/stats.js';
import * as adminUsers from './_routes/admin/users.js';
import { json } from './_lib/http.js';

const ROUTES = new Map(Object.entries({
  activity, login, logout, magic, me, media, messages, note, shop,
  'admin/activity': adminActivity, 'admin/links': adminLinks, 'admin/media-file': adminMediaFile, 'admin/media': adminMedia,
  'admin/messages': adminMessages, 'admin/orders': adminOrders, 'admin/settings': adminSettings, 'admin/shop': adminShop,
  'admin/stats': adminStats, 'admin/users': adminUsers,
}));

function handle(request) {
  const url = new URL(request.url);
  const path = (url.searchParams.get('__path') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/+|\/+$/g, '');
  const mod = ROUTES.get(path);
  if (!mod) return json({ error: 'not found' }, 404);
  const handler = mod[request.method];
  if (!handler) return json({ error: 'method not allowed' }, 405);
  return handler(request);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
