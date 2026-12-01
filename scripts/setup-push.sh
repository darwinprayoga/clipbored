#!/usr/bin/env bash
# One-time server setup for push reminders (the part that runs while the app is closed).
#
#   SUPABASE_DB_PASSWORD=... scripts/setup-push.sh
#
# It 1) stores the VAPID keys from .env.local as Supabase secrets,
#    2) deploys the send-reminders Edge Function,
#    3) applies the database migration (tables, RPCs and the once-a-minute schedule),
#    4) calls the function once to check it answers.
# Every step is safe to repeat.
set -euo pipefail
cd "$(dirname "$0")/.."

REF="$(cat supabase/.temp/project-ref)"
get() { grep "^$1=" .env.local | head -1 | cut -d= -f2- | tr -d '"'; }
PUB="$(get VAPID_PUBLIC_KEY)"; PRIV="$(get VAPID_PRIVATE_KEY)"
ANON="$(get NEXT_PUBLIC_SUPABASE_ANON_KEY)"; URL="$(get NEXT_PUBLIC_SUPABASE_URL)"
[ -n "$PUB" ] && [ -n "$PRIV" ] || { echo "VAPID keys are missing from .env.local"; exit 1; }
grep -q "$PUB" lib/push.ts || { echo "lib/push.ts does not contain this public key: the app and server would not match"; exit 1; }
: "${SUPABASE_DB_PASSWORD:?Set SUPABASE_DB_PASSWORD (Supabase dashboard > Project Settings > Database)}"

echo "1/4 secrets";   supabase secrets set --project-ref "$REF" VAPID_PUBLIC_KEY="$PUB" VAPID_PRIVATE_KEY="$PRIV" VAPID_SUBJECT="https://clip.prionation.io" >/dev/null
echo "2/4 function";  supabase functions deploy send-reminders --project-ref "$REF" --use-api
echo "3/4 database";  supabase db push --linked
echo "4/4 check";     curl -sS -X POST "$URL/functions/v1/send-reminders" -H "Authorization: Bearer $ANON" -H "Content-Type: application/json" -d '{}'; echo
echo 'Done. Expected answer above: {"due":0,"sent":0}'
