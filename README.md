# Clipbored

Clipboard + to-do in one local-first PWA. Data lives on the device (localStorage); signed-in
premium users can mirror it to Supabase.

## Develop

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck && npm run lint && npm test
npm run build
npx playwright test  # E2E on a production build (mobile + desktop, Chromium + WebKit)
supabase/tests/run.sh  # migration tests on a throwaway local Postgres
```

Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.local`).

## Premium (manual payment)

Request form (name, email, WhatsApp) → team sends payment instructions → user uploads receipt →
admin approves at `/admin`. The admin is hard-coded in `lib/admin.ts` and enforced in the database
(`public.is_admin()`). See `supabase/README.md` for migrations.

## Power features

- **Command palette**: `Ctrl/Cmd+K`. Typed text that is not a command can be added as a task or saved as a clip.
  Single keys outside text fields: `N` new task, `/` history, `1`/`2` switch pane, `?` palette.
- **Quick add**: "Call Evan tomorrow 4pm p1" becomes a task with a deadline and priority (`utils/quick-add.ts`).
- **History**: clip types (link, colour, email, image), tags, pins, retention and a "skip passwords and keys" rule
  (`utils/clip-utils.ts`). Pins and tags stay on the device; they are not synced.
- **Launch URLs**: `/?text=...&url=...` (Web Share Target) and `/?action=new-task|paste|history` (app-icon shortcuts).
- **Due badge**: tasks due today or overdue are counted on the to-do tab and the installed app icon.

## Themes

A theme is a palette plus an optional `style` (`retro`, `cards`, `blueprint`) and an optional pixel `mascot`
(`data/themes.ts`, `data/mascots.ts`); the looks are plain CSS in `app/globals.css`.

## Images

`npx playwright test -c playwright.images.config.ts` regenerates the store screenshots (`public/ss*.png`) and the
marketing images in `marketing/` from the real app. Convert `test-results/images/shots/og-1x.png` to
`public/opengraph-image.jpg` for the share thumbnail. `marketing/linkedin-thumbnail-1200x627.png` is the same picture at
LinkedIn's link-preview size.

## Distribution (landing pages, extension, stores)

- **Landing pages**: `/about` (English), `/id` (Bahasa Indonesia) and `/online-clipboard`, one component
  (`components/marketing/landing.tsx`) with the text in `data/landing.ts`. English is the default;
  `middleware.ts` sends a first-time visitor whose device asks for Indonesian from `/about` to `/id`, and the
  EN / ID switch stores the choice in the `landingLang` cookie. Landing images: `public/landing/`
  (`scripts/images/landing.gen.ts`).
- **Browser extension**: source in `extension/src` (plain JavaScript, no bundler). `node extension/build.mjs`
  writes the Chrome/Edge and Firefox builds and zips to `extension/dist/`. Tests:
  `npx playwright test -c playwright.extension.config.ts` (also produces the popup screenshots).
- **Store images**: `scripts/images/store.gen.ts` writes `marketing/store/` (run with the images config above,
  after the extension tests so the popup screenshots exist).
- **Store links**: fill `data/store-links.ts` when a listing is live; the landing pages then show it.
- **Google Play build**: inside the Android app (`io.prionation.clip`) the upgrade screens are hidden
  (`lib/store-build.ts`), as Play's payment rules require.
- Listing text for every store and launch site: `todo/listings-*.md`. Plan and checklist: `todo/distribute-plan.md`.

## Push reminders (app closed)

Signed-in users who turn reminders on get a Web Push 15 minutes before a deadline, even with the app closed.

- App: `lib/push.ts` subscribes the device and mirrors open tasks with a deadline to `public.reminders`;
  `public/sw.js` shows the notification.
- Server: migration `20261201000005_push_reminders.sql` (tables, RPCs, a pg_cron job every minute) and the
  Edge Function `supabase/functions/send-reminders`, which claims due rows and sends the pushes.
- One-time setup: `SUPABASE_DB_PASSWORD=... scripts/setup-push.sh`. Until it has run, the app falls back to
  reminders while it is open.
- The VAPID private key lives in `.env.local` (not committed) and in Supabase secrets. If it is lost, generate a new
  pair, update `VAPID_PUBLIC_KEY` in `lib/push.ts`, and users re-subscribe the next time they open the app.
- iOS delivers push only to the installed app (Add to Home Screen, iOS 16.4+).
