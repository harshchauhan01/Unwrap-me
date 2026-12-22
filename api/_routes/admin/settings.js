// Admin only. The default note, for anyone without a personal one.
//   GET /api/admin/settings                     → { defaultNote }
//   PUT /api/admin/settings  { defaultNote }    → saves it
import { json, readJson, route, HttpError } from '../../_lib/http.js';
import { requireSession } from '../../_lib/auth.js';
import { q } from '../../_lib/db.js';
import { cleanNote, getDefaultNote, logActivity } from '../../_lib/data.js';

export const GET = route(async (request) => {
  await requireSession(request, 'admin');
  return json({ defaultNote: await getDefaultNote() });
});

export const PUT = route(async (request) => {
  const admin = await requireSession(request, 'admin');
  const note = cleanNote((await readJson(request)).defaultNote);
  if (!note.text) throw new HttpError(400, 'the note needs some words');
  await q(`INSERT INTO settings (key, value) VALUES ('default_note', $1::jsonb)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(note)]);
  await logActivity(admin, 'admin_update_default_note');
  return json({ defaultNote: note });
});
