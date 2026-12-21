# Login, admin panel and per-user notes — design

## Why
"unwrap me" is a personal gift for a few (2–3) people. Each recipient gets their own login and their
own note in the bouquet at the end. Only the admin (the gift-giver) creates accounts; there is no sign-up.

## Goals
- One **admin**, whose username and password come from `.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`).
- **Users** exist only when the admin creates them in the admin panel, which sets their username, password
  and personal note. The admin can edit or delete them and reset their passwords.
- Nobody can use the app without logging in. The login page matches the app's wrapping-paper look.
- The bouquet note comes from the server: the user's own note, else a default note the admin sets.
- An activity log (logged in, camera on, unwrapped, rated N stars, opened the gift, read the note, saved
  a card…) the admin can read.

## Non-goals (for now)
- Saving photos or videos (later: Vercel Blob or Cloudflare R2; the DB will keep links to the files).
- Password reset by email, sign-up, several admins.

## Approaches considered
1. **Vercel + Vercel Functions + Neon Postgres (chosen).** Free (Vercel Hobby is fine for a personal,
   non-commercial gift), 100 GB/month bandwidth for the ~40 MB first visit, Neon free 1 GB never pauses.
2. Netlify + Functions + Neon: same shape, but the free plan's 300 credits/month would run out quickly with
   this app's bandwidth and deploys, and the site pauses when they do.
3. Node server + SQLite: simplest, but only reachable on your own machine.

## How it's built
- **Server code**: `api/*.js` (Vercel Functions, Web `Request`/`Response` style), shared code in `lib/`.
- **Database**: Postgres through `@neondatabase/serverless` when `DATABASE_URL` is set. Without it (local
  dev), the same SQL runs on an embedded Postgres (PGlite) stored in `.data/`. Tables are created on first use.
- **Passwords**: users' passwords are hashed with scrypt (Node's built-in crypto). The admin password is
  compared in constant time against `.env`.
- **Sessions**: an HttpOnly, SameSite=Lax cookie holding a token signed with `SESSION_SECRET`, valid 7 days.
  Changing a user's password or deleting them ends their sessions. Changes need a JSON request
  (blocks cross-site form posts). Failed logins wait ~0.6 s.
- **Pages**: `/login`, `/admin` (admin only), `/` (the app, any logged-in person). The pages are static; the
  app checks `/api/me` on load and sends logged-out visitors to `/login`. The data (notes, users,
  activity) is only ever served to the right logged-in person by the server.
- **Local**: `./run.sh` installs packages once and starts `dev.mjs`, which serves the files and the same
  `api/` handlers, reading `.env`.

## Calls made by the builder (correct any)
- Each user gets their own note (to / text / from); users without one see the default note.
- The admin can also use the app; they see the default note.
- Activity reuses the app's existing usage hooks (camera_on, tada, record, save_card, save_strip) plus the
  ending's events (rating, gift_open, note_read) and logins.
- Static files (code, models) aren't secret: the code is public on GitHub anyway.
