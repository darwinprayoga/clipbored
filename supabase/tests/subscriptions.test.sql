-- Behavioural tests for 0003_subscriptions (run against a mock Supabase schema).
\set ON_ERROR_STOP on
\set admin '''11111111-1111-1111-1111-111111111111'''
\set alice '''aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'''
\set bob   '''bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'''
\set fake  '''cccccccc-cccc-cccc-cccc-cccccccccccc'''

reset role;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:admin, 'darwin.prayoga13@gmail.com', now(), '{"full_name":"Darwin"}'),
  (:alice, 'alice@example.com', now(), '{"full_name":"Alice A"}'),
  (:bob,   'bob@example.com',   now(), '{"full_name":"Bob B"}'),
  (:fake,  'Darwin.Prayoga13@gmail.com', null, '{"full_name":"Imposter"}');

create schema if not exists tt;
grant usage on schema tt to public;
create or replace function tt.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid::text, false);
  execute 'set role authenticated';
end $$;

create or replace function tt.expect_fail(sql text, needle text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    if position(lower(needle) in lower(sqlerrm)) = 0 then
      raise exception 'wrong error for [%]: got "%", wanted "%"', sql, sqlerrm, needle;
    end if;
    return;
  end;
  raise exception 'expected failure but succeeded: %', sql;
end $$;

-- sign-up trigger created profile rows, premium off
do $$ begin
  assert (select count(*) from public.users) = 4, 'trigger should create 4 users';
  assert (select has_premium from public.users where uid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') is false, 'premium defaults off';
end $$;


-- === Alice (regular user) ===
select tt.act_as(:alice);

-- cannot self-grant premium: update and insert
select tt.expect_fail($q$update public.users set has_premium = true where uid = auth.uid()$q$, 'permission denied');
select tt.expect_fail($q$insert into public.users (uid, username, has_premium) values (auth.uid(), 'zzz', true)$q$, 'permission denied');
-- can edit profile fields
update public.users set username = 'alice.new' where uid = auth.uid();
do $$ begin assert (select username from public.users where uid = auth.uid()) = 'alice.new'; end $$;

-- request validation
select tt.expect_fail($q$insert into public.subscription_requests (uid, name, email, whatsapp) values (auth.uid(), 'A', 'alice@example.com', '+628123456789')$q$, 'check');
select tt.expect_fail($q$insert into public.subscription_requests (uid, name, email, whatsapp) values (auth.uid(), 'Alice A', 'not-an-email', '+628123456789')$q$, 'check');
select tt.expect_fail($q$insert into public.subscription_requests (uid, name, email, whatsapp) values (auth.uid(), 'Alice A', 'alice@example.com', '12ab')$q$, 'check');
-- cannot create a request for someone else or pre-approved
select tt.expect_fail($q$insert into public.subscription_requests (uid, name, email, whatsapp) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Alice A', 'alice@example.com', '+628123456789')$q$, 'row-level security');
select tt.expect_fail($q$insert into public.subscription_requests (uid, name, email, whatsapp, status) values (auth.uid(), 'Alice A', 'alice@example.com', '+628123456789', 'approved')$q$, 'row-level security');

insert into public.subscription_requests (id, uid, name, email, whatsapp)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', auth.uid(), 'Alice A', 'alice@example.com', '+628123456789');
-- one open request per user
select tt.expect_fail($q$insert into public.subscription_requests (uid, name, email, whatsapp) values (auth.uid(), 'Alice A', 'alice@example.com', '+628123456789')$q$, 'duplicate key');
-- no direct status edits
select tt.expect_fail($q$update public.subscription_requests set status = 'approved'$q$, 'permission denied');
-- receipt path must be inside her own folder
select tt.expect_fail($q$select public.submit_receipt('dddddddd-dddd-dddd-dddd-dddddddddddd', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/x.png')$q$, 'invalid receipt path');
select public.submit_receipt('dddddddd-dddd-dddd-dddd-dddddddddddd', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/r.png');
do $$ begin assert (select status from public.subscription_requests) = 'receipt_submitted'; end $$;
-- storage: can upload into own folder only
insert into storage.objects (bucket_id, name) values ('receipts', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/r.png');
select tt.expect_fail($q$insert into storage.objects (bucket_id, name) values ('receipts', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/x.png')$q$, 'row-level security');
-- not admin
select tt.expect_fail($q$select public.admin_review_request('dddddddd-dddd-dddd-dddd-dddddddddddd', 'approved', null)$q$, 'forbidden');
select tt.expect_fail($q$select public.admin_set_premium(auth.uid(), true)$q$, 'forbidden');
do $$ begin assert not public.is_admin(); end $$;

-- === Bob cannot see Alice's data ===
reset role; select tt.act_as(:bob);
do $$ begin
  assert (select count(*) from public.subscription_requests) = 0, 'bob sees no requests';
  assert (select count(*) from public.users) = 1, 'bob sees only himself';
  assert (select count(*) from storage.objects) = 0, 'bob sees no receipts';
end $$;

-- === Imposter with unconfirmed admin email is not admin ===
reset role; select tt.act_as(:fake);
do $$ begin assert not public.is_admin(), 'unconfirmed email must not be admin'; end $$;
select tt.expect_fail($q$select public.admin_set_premium('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true)$q$, 'forbidden');

-- === Admin ===
reset role; select tt.act_as(:admin);
do $$ begin
  assert public.is_admin(), 'admin recognised';
  assert (select count(*) from public.users) = 4, 'admin sees all users';
  assert (select count(*) from public.subscription_requests) = 1, 'admin sees requests';
  assert (select count(*) from storage.objects) = 1, 'admin reads receipts';
end $$;
select tt.expect_fail($q$select public.admin_review_request('dddddddd-dddd-dddd-dddd-dddddddddddd', 'bogus', null)$q$, 'invalid status');
select public.admin_review_request('dddddddd-dddd-dddd-dddd-dddddddddddd', 'approved', 'Paid, thanks');
do $$ begin
  assert (select status from public.subscription_requests) = 'approved';
  assert (select reviewed_by from public.subscription_requests) = 'darwin.prayoga13@gmail.com';
  assert (select has_premium from public.users where uid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') is true;
  assert (select storage_type from public.users where uid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = 'cloud';
end $$;

-- Alice now sees premium and her approved request; closed request frees the slot
reset role; select tt.act_as(:alice);
do $$ begin
  assert (select has_premium from public.users where uid = auth.uid()) is true;
  assert (select status from public.subscription_requests) = 'approved';
end $$;
select tt.expect_fail($q$select public.cancel_request('dddddddd-dddd-dddd-dddd-dddddddddddd')$q$, 'already closed');

-- Admin revokes
reset role; select tt.act_as(:admin);
select public.admin_set_premium('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false);
do $$ begin
  assert (select has_premium from public.users where uid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') is false;
  assert (select storage_type from public.users where uid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = 'localStorage';
end $$;

-- Alice can open a new request after the old one closed, and cancel it
reset role; select tt.act_as(:alice);
insert into public.subscription_requests (id, uid, name, email, whatsapp)
values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', auth.uid(), 'Alice A', 'alice@example.com', '08123456789');
select public.cancel_request('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');
do $$ begin assert (select status from public.subscription_requests where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee') = 'cancelled'; end $$;
reset role;
select 'ok' as subscriptions_tests;
