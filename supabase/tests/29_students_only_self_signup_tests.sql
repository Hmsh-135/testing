-- Migration 0039: only students can sign themselves up; work accounts must be
-- provisioned by an administrator (app_metadata.provisioned_by = "admin").
\set ON_ERROR_STOP on
reset role;

-- T1: a self sign-up that asks for a work account becomes a student.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('e9e9e9e9-0000-0000-0000-000000000001', 'sneaky@corp.test',
   '{"account_kind":"work","full_name":"Sneaky","organization_name":"Fake Co","designation":"CEO"}'::jsonb,
   '{"provider":"email","providers":["email"]}'::jsonb);
do $$ begin
  assert (select account_kind from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000001') = 'personal', 'T1 self sign-up is personal';
  assert (select account_status from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000001') = 'active', 'T1 student active';
  assert (select role from public.user_roles where user_id = 'e9e9e9e9-0000-0000-0000-000000000001') = 'student', 'T1 role student';
  assert (select signup_org_name from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000001') is null, 'T1 org name not copied';
end $$;

-- T2: claiming provisioning in user_metadata (browser-writable) changes nothing.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('e9e9e9e9-0000-0000-0000-000000000002', 'sneaky2@corp.test',
   '{"account_kind":"work","provisioned_by":"admin"}'::jsonb, '{}'::jsonb);
do $$ begin
  assert (select role from public.user_roles where user_id = 'e9e9e9e9-0000-0000-0000-000000000002') = 'student', 'T2 user metadata cannot provision';
end $$;

-- T3: an administrator-provisioned company login is a pending work account with the company role.
insert into auth.users (id, email, phone, phone_confirmed_at, raw_user_meta_data, raw_app_meta_data) values
  ('e9e9e9e9-0000-0000-0000-000000000003', 'owner@realco.test', '+919800000003', now(),
   '{"account_kind":"work","full_name":"Real Owner","designation":"Founder","organization_name":"Real Co","contact_phone":"+919800000003"}'::jsonb,
   '{"provider":"email","providers":["email"],"provisioned_by":"admin"}'::jsonb);
do $$ begin
  assert (select account_kind from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000003') = 'work', 'T3 work account';
  assert (select account_status from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000003') = 'pending', 'T3 pending until verified';
  assert (select role from public.user_roles where user_id = 'e9e9e9e9-0000-0000-0000-000000000003') = 'company', 'T3 company role';
  assert (select signup_org_name from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000003') = 'Real Co', 'T3 org name kept';
end $$;

-- T4: a provisioned personal login (interviewer before its role is set) starts as a student.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('e9e9e9e9-0000-0000-0000-000000000004', 'expert@interview.test', '{"full_name":"An Expert"}'::jsonb,
   '{"provisioned_by":"admin"}'::jsonb);
do $$ begin
  assert (select role from public.user_roles where user_id = 'e9e9e9e9-0000-0000-0000-000000000004') = 'student', 'T4 role assigned later by the function';
  assert (select account_kind from public.profiles where id = 'e9e9e9e9-0000-0000-0000-000000000004') = 'personal', 'T4 personal';
end $$;

-- T5: the trigger function cannot be called directly by app roles.
do $$ begin
  assert not has_function_privilege('anon', 'public.handle_new_user()', 'execute'), 'T5 anon cannot execute';
  assert not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'), 'T5 authenticated cannot execute';
end $$;

select 'students-only self sign-up tests passed' as result;
