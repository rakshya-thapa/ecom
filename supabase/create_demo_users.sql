-- ============================================================
--  HAMRO POSHAK — create the two demo login accounts
--  Run this in the Supabase dashboard → SQL Editor.
--  It is safe to run more than once.
--
--  Creates / repairs:
--    admin@hamroposhak.com  / Admin@12345  (role = admin)
--    sita@example.com       / Sita@12345   (role = customer)
--
--  Why SQL? The website can only sign users up while
--  "Allow new users to sign up" is enabled, and the browser is
--  never allowed to make itself an admin (protect_profile_role).
--  The SQL Editor runs with full rights, so it can do both.
--
--  Alternative: Authentication → Users → "Add user" (tick
--  "Auto Confirm User"), then run step 6 of the README to promote
--  the admin.
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

do $$
declare
  v_admin    uuid;
  v_customer uuid;
begin
  -- ---------------------------------------------------------
  --  1. admin@hamroposhak.com
  -- ---------------------------------------------------------
  select id into v_admin from auth.users where email = 'admin@hamroposhak.com';

  if v_admin is null then
    v_admin := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_admin,
      'authenticated',
      'authenticated',
      'admin@hamroposhak.com',
      extensions.crypt('Admin@12345', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Hamro Poshak Admin","email_verified":true}'::jsonb,
      now(), now(),
      '', '', '', ''
    );
  else
    -- account exists: make sure the documented password works
    update auth.users
       set encrypted_password = extensions.crypt('Admin@12345', extensions.gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           updated_at         = now()
     where id = v_admin;
  end if;

  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(),
    v_admin::text,
    v_admin,
    jsonb_build_object('sub', v_admin::text, 'email', 'admin@hamroposhak.com', 'email_verified', true),
    'email', now(), now(), now()
  )
  on conflict (provider_id, provider) do nothing;

  insert into public.profiles (id, full_name, phone, role)
  values (v_admin, 'Hamro Poshak Admin', '', 'admin')
  on conflict (id) do update
    set role = 'admin',
        full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end;

  -- ---------------------------------------------------------
  --  2. sita@example.com
  -- ---------------------------------------------------------
  select id into v_customer from auth.users where email = 'sita@example.com';

  if v_customer is null then
    v_customer := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_customer,
      'authenticated',
      'authenticated',
      'sita@example.com',
      extensions.crypt('Sita@12345', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Sita Shrestha","email_verified":true}'::jsonb,
      now(), now(),
      '', '', '', ''
    );
  else
    update auth.users
       set encrypted_password = extensions.crypt('Sita@12345', extensions.gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           updated_at         = now()
     where id = v_customer;
  end if;

  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(),
    v_customer::text,
    v_customer,
    jsonb_build_object('sub', v_customer::text, 'email', 'sita@example.com', 'email_verified', true),
    'email', now(), now(), now()
  )
  on conflict (provider_id, provider) do nothing;

  insert into public.profiles (id, full_name, phone, role)
  values (v_customer, 'Sita Shrestha', '', 'customer')
  on conflict (id) do update
    set full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end;

  raise notice 'Demo users ready. admin id = %, customer id = %', v_admin, v_customer;
end
$$;

-- ---------------------------------------------------------
--  Check the result
-- ---------------------------------------------------------
select u.email,
       p.full_name,
       p.role,
       (u.email_confirmed_at is not null) as email_confirmed
  from auth.users u
  left join public.profiles p on p.id = u.id
 order by p.role, u.email;
