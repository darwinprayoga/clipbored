-- 0003_subscriptions: manual-payment premium flow + admin access. Idempotent.
--
-- Flow: user submits name/email/whatsapp (status pending_payment) -> the team
-- sends payment instructions -> user uploads a receipt (receipt_submitted) ->
-- admin approves (premium on) or rejects. Premium can NO LONGER be set by users.

-- ---------------------------------------------------------------------------
-- Admin identity (main admin is hard-coded; enforced here, not only in the UI)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and lower(u.email) = 'darwin.prayoga13@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Lock the entitlement: users may write profile fields, never has_premium.
-- ---------------------------------------------------------------------------
revoke insert, update on public.users from authenticated;
grant insert (uid, username, datas, is_drawer_open, storage_type) on public.users to authenticated;
grant update (username, datas, is_drawer_open, storage_type) on public.users to authenticated;

comment on column public.users.has_premium is
  'Entitlement. Only written by admin_review_request / admin_set_premium (security definer).';

-- Admin can read every user row (to manage access).
drop policy if exists "Admins read all users" on public.users;
create policy "Admins read all users" on public.users
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Requests
-- ---------------------------------------------------------------------------
create table if not exists public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 120 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{8,15}$'),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'receipt_submitted', 'approved', 'rejected', 'cancelled')),
  receipt_path text,
  receipt_submitted_at timestamptz,
  admin_note text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscription_requests_uid_idx on public.subscription_requests (uid);
create index if not exists subscription_requests_status_idx on public.subscription_requests (status, created_at desc);
-- A user can have only one open request at a time.
create unique index if not exists subscription_requests_one_open
  on public.subscription_requests (uid) where status in ('pending_payment', 'receipt_submitted');

alter table public.subscription_requests enable row level security;

drop policy if exists "Read own or admin requests" on public.subscription_requests;
create policy "Read own or admin requests" on public.subscription_requests
  for select using (uid = auth.uid() or public.is_admin());

drop policy if exists "Create own request" on public.subscription_requests;
create policy "Create own request" on public.subscription_requests
  for insert with check (
    uid = auth.uid()
    and status = 'pending_payment'
    and receipt_path is null and admin_note is null and reviewed_by is null
  );

-- No direct update/delete policies: every state change goes through the RPCs below.
revoke update, delete on public.subscription_requests from authenticated, anon;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists subscription_requests_touch on public.subscription_requests;
create trigger subscription_requests_touch before update on public.subscription_requests
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- User RPCs
-- ---------------------------------------------------------------------------
create or replace function public.submit_receipt(p_request uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  if p_path is null or left(p_path, 37) <> me::text || '/' then
    raise exception 'invalid receipt path';
  end if;
  update public.subscription_requests
     set receipt_path = p_path, receipt_submitted_at = now(), status = 'receipt_submitted'
   where id = p_request and uid = me and status in ('pending_payment', 'receipt_submitted');
  if not found then raise exception 'request not found or already closed'; end if;
end;
$$;

create or replace function public.cancel_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  update public.subscription_requests set status = 'cancelled'
   where id = p_request and uid = me and status in ('pending_payment', 'receipt_submitted');
  if not found then raise exception 'request not found or already closed'; end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin RPCs
-- ---------------------------------------------------------------------------
create or replace function public.admin_review_request(p_request uuid, p_status text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.subscription_requests;
  admin_email text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('approved', 'rejected', 'pending_payment') then
    raise exception 'invalid status';
  end if;

  select * into req from public.subscription_requests where id = p_request for update;
  if not found then raise exception 'request not found'; end if;

  select email into admin_email from auth.users where id = auth.uid();

  update public.subscription_requests
     set status = p_status, admin_note = nullif(trim(p_note), ''),
         reviewed_by = admin_email, reviewed_at = now()
   where id = p_request;

  if p_status = 'approved' then
    update public.users
       set has_premium = true, storage_type = 'cloud',
           datas = coalesce(datas, '{}'::jsonb) || jsonb_build_object('has_premium', true)
     where uid = req.uid;
  end if;
end;
$$;

create or replace function public.admin_set_premium(p_uid uuid, p_value boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.users
     set has_premium = p_value,
         storage_type = case when p_value then 'cloud' else 'localStorage' end,
         datas = coalesce(datas, '{}'::jsonb) || jsonb_build_object('has_premium', p_value)
   where uid = p_uid;
  if not found then raise exception 'user not found'; end if;
end;
$$;

revoke all on function public.submit_receipt(uuid, text) from public, anon;
revoke all on function public.cancel_request(uuid) from public, anon;
revoke all on function public.admin_review_request(uuid, text, text) from public, anon;
revoke all on function public.admin_set_premium(uuid, boolean) from public, anon;
grant execute on function public.submit_receipt(uuid, text) to authenticated;
grant execute on function public.cancel_request(uuid) to authenticated;
grant execute on function public.admin_review_request(uuid, text, text) to authenticated;
grant execute on function public.admin_set_premium(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Receipts bucket (private). Users write only inside their own folder.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "Users upload own receipts" on storage.objects;
create policy "Users upload own receipts" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users read own receipts or admin reads all" on storage.objects;
create policy "Users read own receipts or admin reads all" on storage.objects
  for select to authenticated
  using (bucket_id = 'receipts'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
