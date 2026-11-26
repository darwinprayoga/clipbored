-- 0002_hardening: idempotent; safe to re-run.

-- (a) Users can no longer list every user row.
drop policy if exists "Allow read of usernames for public check" on public.users;
drop policy if exists "Users can read own row" on public.users;
-- (c) users.datas holds the email, so only the owner may read the row.
create policy "Users can read own row" on public.users
  for select using (uid = auth.uid());

-- (b) Username checks go through a function that returns only a boolean.
create or replace function public.username_available(name text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select not exists (
    select 1 from public.users
    where lower(username) = lower(name) and uid is distinct from auth.uid()
  );
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- (d) users.has_premium is currently an OPT-IN sync flag that users toggle
-- themselves, so it stays writable. It MUST be moved behind billing (server-side
-- only writes) before the app starts charging for cloud sync.
comment on column public.users.has_premium is
  'Opt-in cloud sync flag, user-writable. Move behind billing before charging.';

-- (e) Realtime publication, guarded so reruns do not fail.
do $$
declare t text;
begin
  foreach t in array array['todos','clipboard_history','user_settings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- (f) Create profile rows on sign-up so registration never depends on client code.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  uname text;
  n int := 0;
begin
  base := regexp_replace(lower(coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'user')), '[^a-z0-9._]', '', 'g');
  if length(base) < 3 then base := base || 'user'; end if;
  base := left(base, 24);
  uname := base;
  while exists (select 1 from public.users where lower(username) = uname) loop
    n := n + 1;
    uname := base || n::text;
  end loop;

  insert into public.users (uid, username, datas, is_drawer_open, has_premium, storage_type)
  values (
    new.id, uname,
    jsonb_build_object('uid', new.id, 'email', new.email, 'username', uname,
      'image', coalesce(new.raw_user_meta_data->>'avatar_url', ''), 'has_premium', false),
    false, false, 'localStorage')
  on conflict (uid) do nothing;

  insert into public.user_settings (uid) values (new.id) on conflict (uid) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- (g) Self-service account deletion.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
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
