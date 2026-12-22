// POST /api/logout  → clears the session cookie
import { json, route } from '../_lib/http.js';
import { clearCookie } from '../_lib/auth.js';

export const POST = route(async (request) => json({ ok: true }, 200, { 'set-cookie': clearCookie(request) }));
