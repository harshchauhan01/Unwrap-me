# unwrap me

A webcam gift: you're the present. Tear the wrapping paper with your hands, untie the bow, blow the tissue
away, then rate it, open a present, and read a personal note tucked into a bouquet.

Before the start page a short film plays (about 17 seconds): the camera comes down through the clouds, under northern
lights, to a village in the snow; a falling star writes "Merry Christmas"; Santa crosses the moon, comes past and lets a
present go in slow motion; the wood lights up where it lands; and the camera pushes in until its wrapping paper is the start
page. It plays each time the page is opened, with **skip** (or Escape) and **sound on**. People whose device asks for less
motion get a still picture of it for a moment, and nobody sees it before the day their present opens. The words and
timing are at the top of `src/film.js`; `?nofilm` leaves it out. Its sound is on by default. Browsers keep a page silent until
the first tap, so where that applies it waits above the clouds with *tap to begin* (8 seconds, then it goes on quietly).

"Maybe later" on the rating goes on to the present too. From the ta-da on, **rate it ★** (until they've rated)
and **see the gift** sit at the end of the bottom buttons; they hide while wrapped up again (on phones they wait behind **more**, with the other less used buttons). Once the present is open, it goes straight to the bouquet.

Once the present has been opened, **want to explore more?** appears in the top right corner (only for people the
admin turned the shop on for, and picked items for): are you sure? (three times) → your message and "do you
want to proceed?" → *pick your christmas present from your secret santa* → cart → address → santa has fallen asleep over the bill, and three knocks on his door wake him → a christmas bill, with a green PAID stamp and, at the end, *paid by: your smile* (your words). The bill has a token, the same one you see under **Orders**, and buttons to share it (the phone's share menu: WhatsApp, Instagram…) or download it as a picture. The picture leaves out their address and phone number.
Nothing is charged. The other words and the currency are in `src/shop-config.js`.

## Who can use it

- **Admin**: one account, set in `.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`). Logs in at `/login` and lands on
  `/admin`.
- **People**: created only by the admin in the admin panel (no sign-up). Each gets a username, a secret word
  and their own note in the bouquet (or the default note).

The admin panel (`/admin`) has a sidebar with these pages:

- **Overview**: people, logins this week, presents opened, average rating, recent activity.
- **People**: add, edit and delete people. Click someone to open their panel (login, note, gift links,
  activity). A new secret word logs them out everywhere.
  Under **Details → Their present** you can set the name on the wrapping (the gift tag and the ta-da). When they press
  start they're asked what to call them: a name they type is used until they close the tab, otherwise it's yours. And,
  if you want, **a day it opens**. Until then they only see a countdown, and the server gives out nothing (note,
  shop…). Opening a gift link early doesn't use up one of its opens. Off by default.
- **Gift links**: a private link per person, like `https://your-site/g/k3J9…`. Opening it logs them in and
  starts the app, with no login form. Pick when it expires (never, 1, 7, 30 or 90 days), copy it again any
  time, or turn it off. You can also limit how many times it can be opened (1, 3, 5, 10 or any number up to
  1000); every open is counted ("Opened 2 of 5 times"; the preview WhatsApp or iMessage draws isn't one), a used-up link shows the login page, and you can raise,
  lower or remove the limit later. Deleting a person turns off their links. Only a hash and an encrypted copy (locked
  with `SESSION_SECRET`) are stored, so a copy of the database alone can't use them. Changing
  `SESSION_SECRET` keeps old links working but they can't be shown again.
- **Memories**: photos and voice clips, saved only for people you turn saving on for (a switch in their
  panel's Photos tab, or when adding them; off by default). When it's on, every photo card and photo
  strip they make is saved, and their voice while they record a video. While they read
  their personal note, a plain photo of them (nothing drawn on top) is quietly taken in the middle and at the end, and
  saved too; when the note closes, *surprise!* shows them. Their start screen tells them their photos, surprise ones
  included, and voice clips are saved: keep that line, it's the only place that does. Their full videos stay on their device (too big for the free setup).
  Files live in the database (JPEG photos ~250 KB, voice ~6 KB a second); uploads stop at `MEDIA_LIMIT_MB`
  (default 350) so the free Neon database never fills up. View, play, download or delete them; deleting a
  person deletes their files.
- **Messages**: what people write back. After opening their present they can tap "leave a message" (or
  "write back" on the note) and send you up to 1000 characters; it's saved with their rating. Unread ones
  show a count in the sidebar.
- **Shop items**: pick a person, turn the shop on for them (it's off for everyone to begin with), then add what they can put in their cart (also in their panel's **Shop** tab).
  "Paid by: …" on the bill is set here too, for everyone.
- **Orders**: what people checked out with in the little shop, anything they suggested that wasn't in it, and the address they gave. Add each person's items
  (name, price, emoji or picture, description), and the message shown before them, in their panel's **Shop** tab. Addresses are only shown to you, and
  are deleted with the order or the person.
- **Personal note** (a person's Note tab): a second, private message in up to 20 short pages. A "personal note"
  button in their note asks if they're sure, then opens a little notebook to flip through. The first page they turn
  asks "did you get bored?" (*keep reading* or *close it*; words at the top of `src/pages.js`). No pages, no button.
- **Feedback questions** (same tab): up to 10 questions for after the personal note, each *pick one*, *pick any* or
  *write an answer*. Once they've read to the last page and closed it, a card asks if they'd like to say what they
  thought, then the questions open one at a time (next and back); they can skip any. Answers arrive under **Messages**. After they send it they
  aren't asked the same questions again (delete it under Messages to let them).
- **Christmas extras** (a person's **Details** tab): four switches per person, all on by default: face filters
  (nod to swap), falling snow, make a wish, and christmas frames for the photo card. The first three are in a
  **christmas** button from the ta-da on; nothing starts until they pick it. Wishes ("tell the stars" or
  "tell only santa") arrive under **Messages** and show in **Activity**; "never mind" sends nothing.
  As admin you have them all when you try the app.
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

The server runs in Vercel's `cle1` region (`regions` in `vercel.json`), next to a Neon database in us-east-2 (Ohio). If
yours is somewhere else, change it to the closest one: every page waits for the trip between the two.

Vercel's free Hobby plan is for personal, non-commercial use, which a personal gift is.

## How it's put together

| Path | What |
|---|---|
| `index.html`, `styles.css`, `src/app.js` … | the app (static files) |
| `src/gift.js`, `gift.css`, `src/gift-config.js` | the rating → present → bouquet → note ending, and its words |
| `src/coach.js`, `coach.css` | the little helper that acts out a gesture when you're stuck |
| `src/timer.js`, `timer.css` | "right now, or with a timer?" for photos and videos (1 to 60 seconds) |
| `src/christmas.js`, `christmas.css` | the christmas panel, and the styles for the four extras |
| `src/filters.js`, `src/snow.js`, `src/wish.js`, `src/frames.js` | face filters, snow, make a wish, the card frames |
| `src/gallery.js`, `gallery.css` | the gallery (top left, or G): the photos of this session, to look at and save; gone after a reload |
| `src/candid.js` | the photos taken while they read their personal note |
| `src/pages.js`, `pages.css` | the personal note: the envelope and the flipping pages |
| `src/feedback.js`, `feedback.css` | the feedback questions after the personal note |
| `src/lock.js`, `lock.css` | the countdown before someone's day |
| `src/shop.js`, `shop.css`, `src/shop-config.js` | the little shop: items, cart, address, bill |
| `login.html`, `src/login.js`, `auth.css` | the login page |
| `admin.html`, `src/admin.js`, `admin.css` | the admin panel |
| `src/bill.js` | the bill as a picture, to share or download |
| `src/santa.js`, `src/santa-art.js`, `santa.css` | santa's nap before the bill: story and knocking, its pictures, its styles (words in `src/shop-config.js`) |
| `src/film.js`, `src/film-art.js`, `film.css` | the opening film: story and camera, its pictures, its buttons |
| `src/session.js` | sends logged-out visitors to `/login`, records activity |
| `api/index.js` | the server as one Vercel Function (the free plan allows 12, counted per file); picks the route |
| `api/_routes/` | the routes: login, logout, me, note, activity, `magic` (gift links at `/g/…`), `media` (uploads), `admin/users`, `admin/links`, `admin/media`, `admin/media-file`, `admin/stats`, `admin/settings`, `admin/activity`, `messages`, `admin/messages`, `shop`, `admin/shop`, `admin/orders` |
| `api/_lib/` | database, sessions and passwords (scrypt), shared queries |
| `dev.mjs`, `run.sh` | the local server, which runs the same `api/` code |
| `docs/` | design notes |

Passwords are stored hashed (scrypt). The login cookie is HttpOnly and signed with `SESSION_SECRET`.
Never commit `.env`.
