// GET /api/note  → the bouquet note for whoever is logged in: { to, text, from, personal, pages } (pages: how many
//                  their personal note has, 0 = none)
// GET /api/note?pages=1  → { pages: ["…", …], questions }, the personal note itself, asked for once they say they're
//                  sure, and the feedback questions for after it (only those they haven't been asked yet)
import { json, route } from '../_lib/http.js';
import { requireOpen } from '../_lib/auth.js';
import { noteFor, questionsFor } from '../_lib/data.js';

export const GET = route(async (request) => {
  const s = await requireOpen(request);
  const pages = s.user?.pages || [];
  if (new URL(request.url).searchParams.has('pages')) return json({ pages, questions: pages.length ? await questionsFor(s.user) : [] });
  return json({ ...(await noteFor(s)), pages: pages.length });
});
