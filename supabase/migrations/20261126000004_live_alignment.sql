-- 0004_live_alignment: bring a database created from the OLD schema in line with 0001.
-- (0001 uses "create table if not exists", so constraints never reached existing tables.)
-- Idempotent. Aborts if existing rows violate the rule, instead of changing data.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'users_username_format' and conrelid = 'public.users'::regclass) then
    alter table public.users
      add constraint users_username_format
      check (username is null or lower(username) ~ '^[a-z0-9._]{3,30}$');
  end if;
end $$;

create index if not exists todos_uid_idx on public.todos (uid);
create index if not exists clipboard_history_uid_idx on public.clipboard_history (uid);
create unique index if not exists users_username_lower_key on public.users (lower(username));
