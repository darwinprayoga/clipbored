#!/usr/bin/env bash
# Applies all migrations to a throwaway local Postgres and runs the SQL tests.
# Usage: supabase/tests/run.sh   (needs postgres binaries on PATH)
set -euo pipefail
cd "$(dirname "$0")/../.."
TMP="$(mktemp -d)"; PORT=55432
trap 'pg_ctl -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
initdb -D "$TMP/data" -U postgres --auth=trust >/dev/null
pg_ctl -D "$TMP/data" -o "-p $PORT -k $TMP" -l "$TMP/log" -w start >/dev/null
P="psql -h $TMP -p $PORT -U postgres -v ON_ERROR_STOP=1 -q postgres"
$P -f supabase/tests/mock_supabase.sql
for f in supabase/migrations/*.sql; do echo "applying $f"; $P -f "$f"; done
echo "re-applying 0002-0005 (idempotency)"; $P -f supabase/migrations/20261126000002_hardening.sql; $P -f supabase/migrations/20261126000003_subscriptions.sql; $P -f supabase/migrations/20261126000004_live_alignment.sql; $P -f supabase/migrations/20261201000005_push_reminders.sql
$P -f supabase/tests/subscriptions.test.sql
$P -f supabase/tests/push_reminders.test.sql
echo "SQL tests passed"
