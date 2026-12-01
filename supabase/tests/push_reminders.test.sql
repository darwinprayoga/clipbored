-- Behavioural tests for 0005_push_reminders. Runs after subscriptions.test.sql,
-- which creates the users and the tt helpers.
\set ON_ERROR_STOP on
\set alice '''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'''
\set bob   '''bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'''

-- === anonymous visitors get nothing ===
reset role;
set role anon;
select tt.expect_fail($q$select * from public.reminders$q$, 'permission denied');
select tt.expect_fail($q$select * from public.push_subscriptions$q$, 'permission denied');
select tt.expect_fail($q$select public.sync_reminders('[]'::jsonb)$q$, 'permission denied');
select tt.expect_fail($q$select * from public.claim_due_reminders(10)$q$, 'permission denied');
reset role;

-- === Alice registers a device and her reminders ===
select tt.act_as(:alice);
select public.save_push_subscription('https://push.example/alice-phone', repeat('p', 87), repeat('a', 22), 'TestBrowser');
select tt.expect_fail($q$select public.save_push_subscription('http://insecure.example/x', repeat('p', 87), repeat('a', 22))$q$, 'check');
select tt.expect_fail($q$insert into public.push_subscriptions (endpoint, uid, p256dh, auth) values ('https://push.example/forged', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', repeat('p', 87), repeat('a', 22))$q$, 'row-level security');

select public.sync_reminders(jsonb_build_array(
  jsonb_build_object('todo_id', 't-due',    'title', 'Due soon', 'body', 'Send the invoice', 'remind_at', now() - interval '1 minute'),
  jsonb_build_object('todo_id', 't-later',  'title', 'Due soon', 'body', 'Call Evan',        'remind_at', now() + interval '1 day'),
  jsonb_build_object('todo_id', 't-stale',  'title', 'Due soon', 'body', 'Ancient',          'remind_at', now() - interval '2 days')
));
do $$ begin assert (select count(*) from public.reminders) = 3, 'alice sees her 3 reminders'; end $$;
select tt.expect_fail($q$select public.sync_reminders('{"not":"an array"}'::jsonb)$q$, 'must be an array');
-- she may not claim (that is the sender's job)
select tt.expect_fail($q$select * from public.claim_due_reminders(10)$q$, 'permission denied');

-- === Bob cannot see or touch Alice's data ===
select tt.act_as(:bob);
do $$ begin
  assert (select count(*) from public.reminders) = 0, 'bob sees no reminders';
  assert (select count(*) from public.push_subscriptions) = 0, 'bob sees no subscriptions';
end $$;
select public.sync_reminders(jsonb_build_array(
  jsonb_build_object('todo_id', 't-due', 'title', 'Due soon', 'body', 'Bob task', 'remind_at', now() - interval '5 minutes')
));
delete from public.reminders where todo_id = 't-later'; -- no effect on alice
reset role;
do $$ begin assert (select count(*) from public.reminders) = 4, 'both users keep their own rows'; end $$;

-- === the sender claims what is due, once ===
set role service_role;
do $$
declare n int;
begin
  select count(*) into n from public.claim_due_reminders(50);
  assert n = 2, format('expected 2 due reminders (alice + bob), got %s', n);
  select count(*) into n from public.claim_due_reminders(50);
  assert n = 0, 'a second run must not send again';
end $$;
reset role;
do $$ begin
  assert (select sent_at from public.reminders where todo_id = 't-stale') is null, 'reminders older than 12h are never sent';
  assert (select sent_at from public.reminders where todo_id = 't-later') is null, 'future reminders wait';
end $$;

-- === re-syncing the same list does not re-arm; a changed time does ===
select tt.act_as(:alice);
select public.sync_reminders(jsonb_build_array(
  jsonb_build_object('todo_id', 't-due',   'title', 'Due soon', 'body', 'Send the invoice (edited)', 'remind_at', (select remind_at from public.reminders where todo_id = 't-due' and uid = auth.uid())),
  jsonb_build_object('todo_id', 't-later', 'title', 'Due soon', 'body', 'Call Evan', 'remind_at', now() - interval '10 seconds')
));
do $$ begin
  assert (select count(*) from public.reminders) = 2, 'items left out of the list are removed';
  assert (select sent_at from public.reminders where todo_id = 't-due') is not null, 'unchanged time keeps the sent mark';
  assert (select body from public.reminders where todo_id = 't-due') = 'Send the invoice (edited)', 'text is updated';
end $$;
reset role;
set role service_role;
do $$
declare n int;
begin
  select count(*) into n from public.claim_due_reminders(50);
  assert n = 1, format('only the rescheduled reminder is due, got %s', n);
end $$;
reset role;

-- === a device moves to whoever signs in on it ===
select tt.act_as(:bob);
select public.save_push_subscription('https://push.example/alice-phone', repeat('q', 87), repeat('b', 22), 'TestBrowser');
reset role;
do $$ begin
  assert (select uid from public.push_subscriptions where endpoint = 'https://push.example/alice-phone') = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'subscription moved to bob';
  assert (select count(*) from public.push_subscriptions) = 1;
end $$;

-- === deleting the account removes push data ===
select tt.act_as(:bob);
select public.delete_my_account();
reset role;
do $$ begin
  assert (select count(*) from public.push_subscriptions) = 0, 'subscriptions gone with the account';
  assert (select count(*) from public.reminders where uid = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') = 0, 'reminders gone with the account';
end $$;
select 'ok' as push_reminders_tests;
