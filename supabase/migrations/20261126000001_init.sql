-- 0001_init: original schema, corrected.
-- Note: todos.id and clipboard_history.id are `text` but the app generates uuids.

create table if not exists users (
  uid uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  datas jsonb,
  is_drawer_open boolean,
  has_premium boolean,
  storage_type text,
  constraint users_username_format
    check (username is null or lower(username) ~ '^[a-z0-9._]{3,30}$')
);
-- case-insensitive uniqueness
create unique index if not exists users_username_lower_key on users (lower(username));

create table if not exists custom_themes (
  uid uuid primary key references users(uid) on delete cascade,
  timestamp bigint,
  contents jsonb
);

create table if not exists user_settings (
  uid uuid primary key references users(uid) on delete cascade,
  app_language text,
  app_font jsonb,
  current_theme jsonb,
  clipboard_text text,
  active_tab text,
  todo_active_tab text,
  settings_drawer_open boolean,
  share_drawer_open boolean,
  info_drawer_open boolean
);

create table if not exists clipboard_history (
  id text primary key,
  uid uuid references users(uid) on delete cascade,
  content text,
  timestamp bigint,
  type text
);
create index if not exists clipboard_history_uid_idx on clipboard_history (uid);

create table if not exists todos (
  id text primary key,
  uid uuid references users(uid) on delete cascade,
  text text,
  description text,
  completed boolean,
  archived boolean,
  priority text,
  created_at bigint,
  deadline bigint default 0
);
create index if not exists todos_uid_idx on todos (uid);

create table if not exists user_favorites (
  uid uuid primary key references users(uid) on delete cascade,
  favorite_theme jsonb,
  favorite_font jsonb
);

alter table users enable row level security;
alter table custom_themes enable row level security;
alter table user_settings enable row level security;
alter table clipboard_history enable row level security;
alter table todos enable row level security;
alter table user_favorites enable row level security;

do $$
declare t text;
begin
  foreach t in array array['custom_themes','user_settings','clipboard_history','todos','user_favorites'] loop
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname='own rows') then
      execute format(
        'create policy "own rows" on %I for all using (auth.uid() = uid) with check (auth.uid() = uid)', t);
    end if;
  end loop;
end $$;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='Allow users to insert their own user row') then
    create policy "Allow users to insert their own user row" on users for insert with check (uid = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='Allow users to update their own user row') then
    create policy "Allow users to update their own user row" on users for update using (uid = auth.uid()) with check (uid = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='Allow users to delete their own user row') then
    create policy "Allow users to delete their own user row" on users for delete using (uid = auth.uid());
  end if;
end $$;
