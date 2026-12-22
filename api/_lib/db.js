// The database. On Vercel: Neon Postgres (DATABASE_URL). Locally without DATABASE_URL: the same SQL on an
// embedded Postgres (PGlite) kept in .data/pglite, so everything works before you have a Neon account.
// Tables are created on first use.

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
];

async function connect() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    return { query: (text, params = []) => sql.query(text, params) };
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set: add a Neon database to this Vercel project');
  // a variable name so Vercel's bundler doesn't pack the local-only database into the functions
  const local = '@electric-sql/pglite';
  const { PGlite } = await import(local);
  const dir = process.env.PGLITE_DIR || '.data/pglite';
  (await import('node:fs')).mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  return { query: async (text, params = []) => (await pg.query(text, params)).rows };
}

let ready = null;
async function db() {
  ready ||= (async () => {
    const c = await connect();
    for (const s of SCHEMA) await c.query(s);
    return c;
  })();
  try {
    return await ready;
  } catch (err) {
    ready = null;
    throw err;
  }
}

/** Run one SQL statement with $1, $2… parameters; returns the rows. */
export async function q(text, params = []) {
  return (await db()).query(text, params);
}
