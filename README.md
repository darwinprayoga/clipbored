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
