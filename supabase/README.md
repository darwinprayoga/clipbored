# Supabase

Migrations are applied in order. They are idempotent, so re-running is safe.

1. `20261126000001_init.sql` – tables, constraints, indexes.
2. `20261126000002_hardening.sql` – owner-only RLS, `username_available()`, sign-up trigger, `delete_my_account()`, realtime publication.
3. `20261126000003_subscriptions.sql` – manual-payment premium: `subscription_requests`, receipts bucket, admin RPCs.
   4. `20261126000004_live_alignment.sql` – constraints/indexes for databases created from the old schema.
5. `20261201000005_push_reminders.sql` – push reminders: `push_subscriptions`, `reminders`, their RPCs and the
   once-a-minute schedule for the `send-reminders` Edge Function (see `scripts/setup-push.sh`).

Users can no longer write `users.has_premium`; only `admin_review_request` / `admin_set_premium` can.
   The main admin is hard-coded in `public.is_admin()` (and mirrored in `lib/admin.ts` for the UI).

## Apply to the project

```bash
supabase link --project-ref <ref>        # the project must be active (not paused)
export SUPABASE_DB_PASSWORD=...         # never commit this
supabase db push --linked --dry-run      # review what would run
supabase db push --linked                # applies new migrations
```

## Test the migrations locally (no Docker needed)

```bash
supabase/tests/run.sh   # throwaway Postgres + mock auth/storage, runs subscriptions.test.sql
```

## Admin

Sign in with the admin Google account and open `/admin`. Requests move through
`pending_payment → receipt_submitted → approved | rejected`; approving sets premium and cloud sync on.
