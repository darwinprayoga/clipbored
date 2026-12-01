-- 0005_push_reminders: Web Push reminders that arrive while the app is closed.
--
-- The browser stores its push subscription in push_subscriptions. The app
-- mirrors "what should I be reminded of, and when" into reminders (any
-- signed-in user, with or without cloud sync). Every minute pg_cron calls the
-- send-reminders Edge Function, which claims due rows and sends the pushes.
-- Idempotent: safe to re-run.

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  uid uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint push_subscriptions_endpoint_https check (endpoint ~ '^https://' and length(endpoint) <= 2048),
  constraint push_subscriptions_keys_len check (length(p256dh) between 20 and 200 and length(auth) between 8 and 100)
);
create index if not exists push_subscriptions_uid_idx on public.push_subscriptions (uid);

create table if not exists public.reminders (
  uid uuid not null references auth.users(id) on delete cascade,
  todo_id text not null,
  title text not null,
  body text not null,
  remind_at timestamptz not null,
  sent_at timestamptz,
  primary key (uid, todo_id),
  constraint reminders_text_len check (length(todo_id) <= 64 and length(title) <= 120 and length(body) <= 300)
);
create index if not exists reminders_due_idx on public.reminders (remind_at) where sent_at is null;

alter table public.push_subscriptions enable row level security;
alter table public.reminders enable row level security;

-- Owner-only access. The Edge Function uses the service role, which bypasses RLS.
drop policy if exists push_subscriptions_owner on public.push_subscriptions;
create policy push_subscriptions_owner on public.push_subscriptions
  for all to authenticated
  using (uid = auth.uid()) with check (uid = auth.uid());

drop policy if exists reminders_owner on public.reminders;
create policy reminders_owner on public.reminders
  for all to authenticated
  using (uid = auth.uid()) with check (uid = auth.uid());

revoke all on public.push_subscriptions, public.reminders from anon;
grant select, insert, update, delete on public.push_subscriptions, public.reminders to authenticated;

-- A device belongs to whoever is signed in on it now: saving a subscription
-- that another account registered earlier moves it instead of failing.
create or replace function public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  insert into public.push_subscriptions (endpoint, uid, p256dh, auth, user_agent)
  values (p_endpoint, me, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth,
        user_agent = excluded.user_agent;
  -- keep the newest 10 devices per account
  delete from public.push_subscriptions s
  where s.uid = me and s.endpoint not in (
    select endpoint from public.push_subscriptions where uid = me order by created_at desc limit 10
  );
end;
$$;
revoke all on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- Replace my reminders with the given list in one call:
--   [{ "todo_id": "...", "title": "Due soon", "body": "Send the invoice", "remind_at": "2026-12-02T09:00:00Z" }]
-- A reminder whose time did not change keeps its sent mark, so nothing is sent twice.
create or replace function public.sync_reminders(items jsonb)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  me uuid := auth.uid();
  n integer;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if items is null or jsonb_typeof(items) <> 'array' then raise exception 'items must be an array'; end if;
  if jsonb_array_length(items) > 200 then raise exception 'too many reminders'; end if;

  delete from public.reminders r
  where r.uid = me
    and r.todo_id not in (select i->>'todo_id' from jsonb_array_elements(items) i where i->>'todo_id' is not null);

  insert into public.reminders (uid, todo_id, title, body, remind_at)
  select distinct on (i->>'todo_id')
         me,
         i->>'todo_id',
         left(coalesce(nullif(i->>'title', ''), 'Reminder'), 120),
         left(coalesce(i->>'body', ''), 300),
         (i->>'remind_at')::timestamptz
  from jsonb_array_elements(items) i
  where i->>'todo_id' is not null and i->>'remind_at' is not null
  on conflict (uid, todo_id) do update
    set title = excluded.title,
        body = excluded.body,
        remind_at = excluded.remind_at,
        sent_at = case
          when public.reminders.remind_at is distinct from excluded.remind_at then null
          else public.reminders.sent_at
        end;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.sync_reminders(jsonb) from public, anon;
grant execute on function public.sync_reminders(jsonb) to authenticated;

-- Used by the Edge Function only: mark due reminders as sent and return them.
-- "skip locked" plus the sent mark means two overlapping runs never send twice.
-- Reminders more than 12 hours late are dropped silently rather than sent.
create or replace function public.claim_due_reminders(max_rows integer default 200)
returns table (uid uuid, todo_id text, title text, body text)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.reminders r
     set sent_at = now()
   where (r.uid, r.todo_id) in (
           select d.uid, d.todo_id
             from public.reminders d
            where d.sent_at is null
              and d.remind_at <= now()
              and d.remind_at > now() - interval '12 hours'
            order by d.remind_at
            limit greatest(1, least(max_rows, 1000))
              for update skip locked)
  returning r.uid, r.todo_id, r.title, r.body;
end;
$$;
revoke all on function public.claim_due_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;

-- Account deletion removes push data too (also covered by the cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  delete from public.reminders where uid = me;
  delete from public.push_subscriptions where uid = me;
  delete from public.todos where uid = me;
  delete from public.clipboard_history where uid = me;
  delete from public.custom_themes where uid = me;
  delete from public.user_favorites where uid = me;
  delete from public.user_settings where uid = me;
  delete from public.users where uid = me;
  delete from auth.users where id = me;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Schedule: call the Edge Function once a minute. Skipped where pg_cron/pg_net
-- are not available (local test databases). The key below is the project's
-- public anon key, the same one shipped in the web app.
do $$
declare
  fn_url text := 'https://vjkeryzuczeravjersto.supabase.co/functions/v1/send-reminders';
  anon_key text := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZqa2VyeXp1Y3plcmF2amVyc3RvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDgwMDQ5NDcsImV4cCI6MjA2MzU4MDk0N30.gsIHmSKnw32O0W8PingTIp07qSt-PnkEg7BVpKHEOjw';
begin
  begin
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
  exception when others then
    raise notice 'pg_cron/pg_net not available here: reminders are not scheduled (%).', sqlerrm;
    return;
  end;

  perform cron.unschedule(jobid) from cron.job where jobname = 'send-reminders';
  perform cron.schedule(
    'send-reminders',
    '* * * * *',
    format(
      $job$select net.http_post(url := %L, headers := %L::jsonb, body := '{}'::jsonb, timeout_milliseconds := 20000)$job$,
      fn_url,
      json_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || anon_key)::text
    )
  );
end $$;
