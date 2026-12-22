# unwrap me ♡

A webcam gift: you're the present. Tear the wrapping paper with your hands, untie the bow, blow the tissue
away, then rate it, open a present, and read a personal note tucked into a bouquet.

Based on "unwrap me" by Stella Zhu (https://unwrap-me-by-stella-zhu.netlify.app). Added here: the rating →
gift → bouquet → note ending, a login, an admin panel and per-person notes.

"Maybe later" on the rating goes on to the present too. From the ta-da on, **rate it ★** (until they've rated)
and **see the gift ♡** sit at the end of the bottom buttons; they hide while wrapped up again. Once the present is open, it goes straight to the bouquet.

## Who can use it

- **Admin**: one account, set in `.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`). Logs in at `/login` and lands on
  `/admin`.
- **People**: created only by the admin in the admin panel (no sign-up). Each gets a username, a secret word
  and their own note in the bouquet (or the default note).

The admin panel (`/admin`) has a sidebar with five pages:

- **Overview**: people, logins this week, presents opened, average rating, recent activity.
- **People**: add, edit and delete people. Click someone to open their panel (login, note, gift links,
  activity). A new secret word logs them out everywhere.
- **Gift links**: a private link per person, like `https://your-site/g/k3J9…`. Opening it logs them in and
  starts the app, with no login form. Pick when it expires (never, 1, 7, 30 or 90 days), copy it again any
  time, or turn it off. You can also limit how many times it can be opened (1, 3, 5, 10 or any number up to
  1000); every open is counted ("Opened 2 of 5 times"), a used-up link shows the login page, and you can raise,
  lower or remove the limit later. Deleting a person turns off their links. Only a hash and an encrypted copy (locked
  with `SESSION_SECRET`) are stored, so a copy of the database alone can't use them. Changing
  `SESSION_SECRET` keeps old links working but they can't be shown again.
- **Memories**: photos and voice clips, saved only for people you turn saving on for (a switch in their
  panel's Photos & voice tab, or when adding them; off by default). When it's on, every photo card and photo
  strip they make is saved, and their voice while they record a video. Their start screen tells them their
  photos and voice clips are saved. Their full videos stay on their device (too big for the free setup).
  Files live in the database (JPEG photos ~250 KB, voice ~6 KB a second); uploads stop at `MEDIA_LIMIT_MB`
  (default 350) so the free Neon database never fills up. View, play, download or delete them; deleting a
  person deletes their files.
- **Messages**: what people write back. After opening their present they can tap "leave a message ♡" (or
  "write back ♡" on the note) and send you up to 1000 characters; it's saved with their rating. Unread ones
  show a count in the sidebar.
- **Default note**: the note for anyone without their own, with a live preview.
- **Activity**: everything people did, filterable by person and kind.

## Run it on your computer

Needs Node 22 or newer.

```bash
cp .env.example .env      # then edit .env: admin username, password, a long random SESSION_SECRET
./run.sh                  # installs packages the first time, then serves http://localhost:5173
```

With `DATABASE_URL` empty, it uses a local database in `.data/` (created automatically, not committed).
Put a Neon connection string in `DATABASE_URL` to use Neon instead.

Handy: `http://localhost:5173/?gift` jumps straight to the rating and present (once logged in),
`?fake` uses a pretend camera.

## Put it online (Vercel + Neon, both free)

1. On [vercel.com](https://vercel.com), **Add New → Project** and import this GitHub repo.
   Framework preset: **Other**. No build command is needed.
2. In the project, **Storage → Create Database → Neon** (from the Marketplace). It adds `DATABASE_URL` to the
   project for you. (Or paste the connection string from your own Neon project as `DATABASE_URL`.)
3. **Settings → Environment Variables**: add `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SESSION_SECRET`
   (any long random text, e.g. from `openssl rand -base64 32`).
4. Redeploy. Open `https://<your-project>.vercel.app/login`, log in as admin, add the people you're giving
   it to, and use **copy login details** to send each one their link, name and secret word.

Vercel's free Hobby plan is for personal, non-commercial use, which a personal gift is.

## How it's put together

| Path | What |
|---|---|
| `index.html`, `styles.css`, `src/app.js` … | the app (static files) |
| `src/gift.js`, `gift.css`, `src/gift-config.js` | the rating → present → bouquet → note ending, and its words |
| `login.html`, `src/login.js`, `auth.css` | the login page |
| `admin.html`, `src/admin.js`, `admin.css` | the admin panel |
| `src/session.js` | sends logged-out visitors to `/login`, records activity |
| `api/*.js` | the server (Vercel Functions): login, logout, me, note, activity, `magic` (gift links at `/g/…`), `media` (uploads), `admin/users`, `admin/links`, `admin/media`, `admin/media-file`, `admin/stats`, `admin/settings`, `admin/activity` |
| `api/_lib/` | database, sessions and passwords (scrypt), shared queries |
| `dev.mjs`, `run.sh` | the local server, which runs the same `api/` code |
| `docs/` | design notes |

Passwords are stored hashed (scrypt). The login cookie is HttpOnly and signed with `SESSION_SECRET`.
Never commit `.env`.
