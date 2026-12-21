// GET /api/note  → the bouquet note for whoever is logged in: { to, text, from, personal }
import { json, route } from './_lib/http.js';
import { requireSession } from './_lib/auth.js';
import { noteFor } from './_lib/data.js';

export const GET = route(async (request) => json(await noteFor(await requireSession(request))));
