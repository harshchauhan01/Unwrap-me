// The database. On Vercel: Neon Postgres (DATABASE_URL). Locally without DATABASE_URL: the same SQL on an
// embedded Postgres (PGlite) kept in .data/pglite, so everything works before you have a Neon account.
// Tables are created on first use, in one go, and only when SCHEMA has changed since the last time.
import { createHash } from 'node:crypto';
import { HttpError, sleep } from './http.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id SERIAL PRIMARY KEY,
     username TEXT UNIQUE NOT NULL,
     password_hash TEXT NOT NULL,
     note_to TEXT NOT NULL DEFAULT '',
     note_text TEXT NOT NULL DEFAULT '',
     note_from TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     last_seen_at TIMESTAMPTZ
   )`,
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY,
     value JSONB NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS activity (
     id BIGSERIAL PRIMARY KEY,
     username TEXT NOT NULL,
     role TEXT NOT NULL,
     type TEXT NOT NULL,
     detail JSONB,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS activity_created_idx ON activity (created_at DESC)`,
  // gift links: open one and you're logged in as that person. The token itself isn't stored: only its hash
  // (to find it) and an encrypted copy (so the admin can copy the link again), locked with SESSION_SECRET.
  `CREATE TABLE IF NOT EXISTS magic_links (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     token_hash TEXT UNIQUE NOT NULL,
     token_enc TEXT NOT NULL,
     label TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     expires_at TIMESTAMPTZ,
     last_used_at TIMESTAMPTZ,
     use_count INTEGER NOT NULL DEFAULT 0
   )`,
  // photos and voice clips, saved only for people the admin turned saving on for. Kept in the database
  // (small files: JPEG photos, Opus voice clips), so there's no extra storage service to set up.
  // how many times a gift link may be opened (NULL = no limit)
  `ALTER TABLE magic_links ADD COLUMN IF NOT EXISTS max_uses INTEGER`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS save_media BOOLEAN NOT NULL DEFAULT false`,
  `CREATE TABLE IF NOT EXISTS media (
     id BIGSERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     kind TEXT NOT NULL,
     mime TEXT NOT NULL,
     size INTEGER NOT NULL,
     duration_ms INTEGER,
     data BYTEA NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS media_user_idx ON media (user_id, created_at DESC)`,
  // messages people leave back after opening their present
  `CREATE TABLE IF NOT EXISTS messages (
     id BIGSERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     text TEXT NOT NULL,
     stars INTEGER,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     read_at TIMESTAMPTZ
   )`,
  `CREATE INDEX IF NOT EXISTS messages_created_idx ON messages (created_at DESC)`,
  // "want to explore more?": the items the admin picked for each person, and what they checked out with
  `CREATE TABLE IF NOT EXISTS shop_items (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '',
     price NUMERIC(10, 2) NOT NULL,
     emoji TEXT NOT NULL DEFAULT '',
     image_mime TEXT,
     image BYTEA,
     version INTEGER NOT NULL DEFAULT 1
   )`,
  `CREATE INDEX IF NOT EXISTS shop_items_user_idx ON shop_items (user_id)`,
  // the admin's message before the shop opens (empty = the one in src/shop-config.js)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS shop_message TEXT NOT NULL DEFAULT ''`,
  // the shop is only for the people the admin turns it on for
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS shop_on BOOLEAN NOT NULL DEFAULT false`,
  // optional: the present stays shut until this moment (NULL = open any time)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS opens_at TIMESTAMPTZ`,
  // what they're called on the wrapping ('' = their username)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS nickname TEXT NOT NULL DEFAULT ''`,
  // the personal note: a list of pages, ["…", "…"] (empty = they don't see the button)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS pages JSONB NOT NULL DEFAULT '[]'`,
  // the optional christmas extras: { filters, snow, wish, frames } (missing = on, false = the admin turned it off)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS extras JSONB NOT NULL DEFAULT '{}'`,
  // 'message', 'wish' (from "make a wish") or 'feedback' (about the personal note)
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'message'`,
  // the feedback questions after the personal note: [{ id, type, text, options }] (empty = they aren't asked)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS questions JSONB NOT NULL DEFAULT '[]'`,
  // kind 'feedback': what they were asked and answered, a copy, so it stays the same when the questions change
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS answers JSONB`,
  // items is a copy, so a bill stays the same when the admin changes the shop later
  `CREATE TABLE IF NOT EXISTS orders (
     id BIGSERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     items JSONB NOT NULL,
     total NUMERIC(12, 2) NOT NULL,
     address JSONB NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     read_at TIMESTAMPTZ
   )`,
  // something they'd like that isn't in the shop
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS suggestion TEXT NOT NULL DEFAULT ''`,
  `CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC)`,
];

// Neon answers over the internet, so now and then a connection drops. A read is simply asked again. A change is only
// sent again when it surely never ran (else it could happen twice). The free database also sleeps when nobody is
// here and needs a few seconds to start, so the waits add up to about five; nothing new is tried after GIVE_UP_MS.
const WAIT = [150, 600, 1500, 3000], READ_MS = 12000, WRITE_MS = 20000, GIVE_UP_MS = 20000;
const UNSENT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ENETDOWN', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT']);
// what Postgres says when it's starting (57P03), full (53300) or not reachable (08001, 08004): the query never ran.
// Stopped or cut off halfway (57P01, 57P02, 08000, 08003, 08006): it might have
const NOT_YET = new Set(['57P03', '53300', '08001', '08004']), CUT_OFF = new Set(['57P01', '57P02', '08000', '08003', '08006']);
const isRead = (text) => /^\s*SELECT\b/i.test(text);
function trouble(err) {
  const e = err?.sourceError ?? err;
  if (UNSENT.has(e?.cause?.code ?? e?.code)) return 'unsent';
  if (NOT_YET.has(err?.code) || /couldn't connect to compute node/i.test(err?.message ?? '')) return 'unsent';
  // (Neon's own errors have no Postgres code)
  const lost = err?.sourceError || CUT_OFF.has(err?.code) || (err?.name === 'NeonDbError' && !err.code) || ['TimeoutError', 'AbortError'].includes(e?.name) || e instanceof TypeError || /^Server error \(HTTP status (429|5\d\d)\)/.test(e?.message ?? '');
  return lost ? 'lost' : null; // (null: the database answered, the query itself is wrong)
}
async function steady(run, read) {
  const start = Date.now();
  for (let n = 1; ; n++) {
    try {
      return await run({ fetchOptions: { signal: AbortSignal.timeout(read ? READ_MS : WRITE_MS) } });
    } catch (err) {
      const why = trouble(err);
      if (!why) throw err;
      if (n <= WAIT.length && Date.now() - start < GIVE_UP_MS && (read || why === 'unsent')) { await sleep(WAIT[n - 1]); continue; }
      console.error(`database: no answer (try ${n})`, (err.sourceError ?? err)?.cause?.code ?? err.message);
      throw new HttpError(503, 'the database didn’t answer. try again in a moment');
    }
  }
}

/** { query(text, params) → rows, batch(texts): all of them or none } */
async function connect() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    return {
      query: (text, params = []) => steady((o) => sql.query(text, params, o), isRead(text)),
      batch: (texts) => steady((o) => sql.transaction(texts.map((t) => sql.query(t)), o), true), // (safe to repeat: IF NOT EXISTS)
    };
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set: add a Neon database to this Vercel project');
  // a variable name so Vercel's bundler doesn't pack the local-only database into the functions
  const local = '@electric-sql/pglite';
  const { PGlite } = await import(local);
  const dir = process.env.PGLITE_DIR || '.data/pglite';
  (await import('node:fs')).mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  return {
    query: async (text, params = []) => (await pg.query(text, params)).rows,
    batch: (texts) => pg.transaction(async (tx) => { for (const t of texts) await tx.query(t); }),
  };
}

// the tables are up to date when settings holds this. Asking takes one trip; setting them up takes one more
const VERSION = createHash('sha256').update(SCHEMA.join('\n')).digest('hex').slice(0, 16);
async function setUp(c) {
  const [row] = await c.query("SELECT value FROM settings WHERE key = 'schema'").catch((err) => {
    if (err.code === '42P01') return []; // no tables at all yet
    throw err;
  });
  if (row?.value === VERSION) return;
  await c.batch([
    'SELECT pg_advisory_xact_lock(20261225)', // two servers starting at once take turns
    ...SCHEMA,
    `INSERT INTO settings (key, value) VALUES ('schema', '"${VERSION}"') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
  ]);
}

let ready = null;
async function db() {
  const mine = ready ||= connect().then(async (c) => { await setUp(c); return c; });
  try {
    return await mine;
  } catch (err) {
    if (ready === mine) ready = null; // the next request starts over
    throw err;
  }
}

/** Run one SQL statement with $1, $2… parameters; returns the rows. */
export async function q(text, params = []) {
  return (await db()).query(text, params);
}
