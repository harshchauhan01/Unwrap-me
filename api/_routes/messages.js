// POST /api/messages  { text, stars?, kind? }  → { saved: true, id }
// A message someone leaves back after opening their present. Saved for people (not the admin, who only
// previews the app: { saved: false }). Up to 1000 characters, and at most 30 a day per person.
// kind 'feedback' answers the questions after the personal note: { answers: { question id: 'text' or ['option', …] } }.
// kind 'wish' is one from "make a wish" (up to 300 characters), unless the admin turned it off for them.
import { json, readJson, route, HttpError } from '../_lib/http.js';
import { requireOpen } from '../_lib/auth.js';
import { q } from '../_lib/db.js';
import { cleanAnswers, extrasOf, logActivity, questionsFor } from '../_lib/data.js';

const MAX_TEXT = 1000, MAX_WISH = 300;

async function notTooMany(id) {
  const [{ n }] = await q(`SELECT count(*) AS n FROM messages WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [id]);
  if (Number(n) >= 30) throw new HttpError(429, 'that’s a lot of messages for one day. try again tomorrow');
}

async function feedback(s, given) {
  const answers = cleanAnswers(await questionsFor(s.user), given);
  if (!answers.length) { // nothing left to ask: it got here the first time, or the questions were changed meanwhile
    if (Object.keys(given).some((id) => s.user.questions.some((x) => x.id === id))) return json({ saved: true });
    throw new HttpError(409, 'these questions have changed. close this and read the note again');
  }
  const said = answers.filter((a) => a.answer.length);
  if (!said.length) throw new HttpError(400, 'answer at least one first');
  await notTooMany(s.user.id);
  const text = said.map((a) => `${a.question}\n${[a.answer].flat().join(', ')}`).join('\n\n');
  const [row] = await q("INSERT INTO messages (user_id, text, kind, answers) VALUES ($1, $2, 'feedback', $3::jsonb) RETURNING id", [s.user.id, text, JSON.stringify(answers)]);
  await logActivity(s, 'feedback_sent', { id: Number(row.id), answered: said.length, of: answers.length });
  return json({ saved: true, id: Number(row.id) }, 201);
}

export const POST = route(async (request) => {
  const s = await requireOpen(request);
  const body = await readJson(request);
  if (body.kind === 'feedback') return s.role === 'user' ? feedback(s, body.answers) : json({ saved: false });
  const text = String(body.text ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) throw new HttpError(400, 'write something first');
  const wish = body.kind === 'wish', max = wish ? MAX_WISH : MAX_TEXT;
  if (text.length > max) throw new HttpError(400, `that's a bit long: up to ${max} characters`);
  const stars = Number.isInteger(body.stars) && body.stars >= 1 && body.stars <= 5 ? body.stars : null;
  if (s.role !== 'user') return json({ saved: false });
  if (wish && !extrasOf(s.user).wish) throw new HttpError(403, 'wishes are closed right now');
  await notTooMany(s.user.id);
  const [row] = await q('INSERT INTO messages (user_id, text, stars, kind) VALUES ($1, $2, $3, $4) RETURNING id', [s.user.id, text, wish ? null : stars, wish ? 'wish' : 'message']);
  await logActivity(s, wish ? 'wish_made' : 'message_sent', { id: Number(row.id), length: text.length });
  return json({ saved: true, id: Number(row.id) }, 201);
});
