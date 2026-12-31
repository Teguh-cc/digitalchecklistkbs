-- ---------------------------------------------------------------------
-- PERBAIKAN LOGIN AKUN TRIAL SUPABASE (idempoten, aman dijalankan ulang)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor -> Run
--
-- Masalah yang diperbaiki:
-- 1. Baris auth.identities hilang pada akun yang di-seed langsung ke
--    auth.users (GoTrue modern menolak login tanpa identity -> "Invalid login
--    credentials").
-- 2. ID auth.users tidak cocok dengan public.profiles bila akun dibuat
--    manual lewat Dashboard (UUID berbeda dari seed schema.sql).
-- ---------------------------------------------------------------------

do $$
declare
  v_site uuid := '11111111-1111-4111-8111-111111111111';
  v_admin uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_spv   uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  v_user  uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  v_found uuid;
  v_has_provider_id boolean;
begin
  insert into public.sites (id, site_code, site_name, is_active)
  values (v_site, 'RSF', 'RS Fatmawati', true)
  on conflict (site_code) do nothing;

  -- ===== ADMIN (admin@kbs.local; username "Admin") =====
  select id into v_found from auth.users where lower(email) = 'admin@kbs.local' limit 1;
  if v_found is null then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_admin, 'authenticated', 'authenticated',
      'admin@kbs.local', crypt('12341234', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Administrator KBS","username":"Admin","role":"admin"}', '', '', '', ''
    ) on conflict (id) do nothing;
    select id into v_found from auth.users where lower(email) = 'admin@kbs.local' limit 1;
    v_admin := coalesce(v_found, v_admin);
  elsif v_found <> v_admin then
    update public.user_sites set user_id = v_found where user_id = v_admin;
    update public.form_templates set created_by = v_found where created_by = v_admin;
    update public.form_submissions set submitted_by = v_found where submitted_by = v_admin;
    update public.form_submissions set spv_id = v_found where spv_id = v_admin;
    delete from public.profiles where id = v_admin;
    v_admin := v_found;
  end if;

  -- ===== SPV (kulina.master@gmail.com) =====
  select id into v_found from auth.users where lower(email) = 'kulina.master@gmail.com' limit 1;
  if v_found is null then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_spv, 'authenticated', 'authenticated',
      'kulina.master@gmail.com', crypt('12341234', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Kulina Master (SPV)","role":"spv"}', '', '', '', ''
    ) on conflict (id) do nothing;
    select id into v_found from auth.users where lower(email) = 'kulina.master@gmail.com' limit 1;
    v_spv := coalesce(v_found, v_spv);
  elsif v_found <> v_spv then
    update public.user_sites set user_id = v_found where user_id = v_spv;
    update public.form_templates set created_by = v_found where created_by = v_spv;
    update public.form_submissions set submitted_by = v_found where submitted_by = v_spv;
    update public.form_submissions set spv_id = v_found where spv_id = v_spv;
    delete from public.profiles where id = v_spv;
    v_spv := v_found;
  end if;

  -- ===== USER (teguh.kulina@gmail.com) =====
  select id into v_found from auth.users where lower(email) = 'teguh.kulina@gmail.com' limit 1;
  if v_found is null then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated',
      'teguh.kulina@gmail.com', crypt('12341234', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Teguh (User)","role":"user"}', '', '', '', ''
    ) on conflict (id) do nothing;
    select id into v_found from auth.users where lower(email) = 'teguh.kulina@gmail.com' limit 1;
    v_user := coalesce(v_found, v_user);
  elsif v_found <> v_user then
    update public.user_sites set user_id = v_found where user_id = v_user;
    update public.form_templates set created_by = v_found where created_by = v_user;
    update public.form_submissions set submitted_by = v_found where submitted_by = v_user;
    update public.form_submissions set spv_id = v_found where spv_id = v_user;
    delete from public.profiles where id = v_user;
    v_user := v_found;
  end if;

  -- Pastikan email terverifikasi & password = 12341234
  update auth.users
  set email_confirmed_at = coalesce(email_confirmed_at, now()),
      encrypted_password = crypt('12341234', gen_salt('bf'))
  where id in (v_admin, v_spv, v_user);

  -- Hapus identity email duplikat terlebih dahulu (menghindari konflik provider_id unik)
  delete from auth.identities
  where provider = 'email'
    and user_id in (v_admin, v_spv, v_user)
    and id <> user_id;

  -- Pastikan auth.identities (WAJIB agar login password berhasil)
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities' and column_name = 'provider_id'
  ) into v_has_provider_id;

  if v_has_provider_id then
    execute format($sql$
      insert into auth.identities
        (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
      values
        (%1$s, %1$s, jsonb_build_object('sub', %1$s::text, 'email', 'admin@kbs.local'), 'email', %1$s::text, now(), now(), now()),
        (%2$s, %2$s, jsonb_build_object('sub', %2$s::text, 'email', 'kulina.master@gmail.com'), 'email', %2$s::text, now(), now(), now()),
        (%3$s, %3$s, jsonb_build_object('sub', %3$s::text, 'email', 'teguh.kulina@gmail.com'), 'email', %3$s::text, now(), now(), now())
      on conflict do nothing
    $sql$, v_admin, v_spv, v_user);

    execute format($sql$
      update auth.identities i
      set provider_id = i.id::text,
          identity_data = jsonb_build_object('sub', i.user_id::text, 'email', e.email),
          updated_at = now()
      from (values
        (%1$s::uuid, 'admin@kbs.local'),
        (%2$s::uuid, 'kulina.master@gmail.com'),
        (%3$s::uuid, 'teguh.kulina@gmail.com')
      ) as e(user_id, email)
      where i.user_id = e.user_id and i.provider = 'email'
    $sql$, v_admin, v_spv, v_user);
  else
    execute format($sql$
      insert into auth.identities
        (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values
        (%1$s, %1$s, jsonb_build_object('sub', %1$s::text, 'email', 'admin@kbs.local'), 'email', now(), now(), now()),
        (%2$s, %2$s, jsonb_build_object('sub', %2$s::text, 'email', 'kulina.master@gmail.com'), 'email', now(), now(), now()),
        (%3$s, %3$s, jsonb_build_object('sub', %3$s::text, 'email', 'teguh.kulina@gmail.com'), 'email', now(), now(), now())
      on conflict do nothing
    $sql$, v_admin, v_spv, v_user);

    execute format($sql$
      update auth.identities i
      set identity_data = jsonb_build_object('sub', i.user_id::text, 'email', e.email),
          updated_at = now()
      from (values
        (%1$s::uuid, 'admin@kbs.local'),
        (%2$s::uuid, 'kulina.master@gmail.com'),
        (%3$s::uuid, 'teguh.kulina@gmail.com')
      ) as e(user_id, email)
      where i.user_id = e.user_id and i.provider = 'email'
    $sql$, v_admin, v_spv, v_user);
  end if;

  -- Pastikan profil & role sesuai
  insert into public.profiles (id, username, email, full_name, role) values
    (v_admin, 'Admin', 'admin@kbs.local', 'Administrator KBS', 'admin'),
    (v_spv, NULL, 'kulina.master@gmail.com', 'Kulina Master (SPV)', 'spv'),
    (v_user, NULL, 'teguh.kulina@gmail.com', 'Teguh (User)', 'user')
  on conflict (id) do update set
    username = excluded.username,
    email = excluded.email,
    full_name = excluded.full_name,
    role = excluded.role;

  -- Pastikan mapping site (SPV & User terikat RSF)
  insert into public.user_sites (user_id, site_id) values
    (v_spv, v_site), (v_user, v_site)
  on conflict (user_id, site_id) do nothing;
end $$;

-- Ringkasan hasil (pastikan role & jumlah identity = 1 untuk tiap akun)
select
  u.email,
  u.id,
  p.role,
  (select count(*) from auth.identities i where i.user_id = u.id and i.provider = 'email') as email_identities
from auth.users u
left join public.profiles p on p.id = u.id
where lower(u.email) in ('admin@kbs.local', 'kulina.master@gmail.com', 'teguh.kulina@gmail.com')
order by u.email;
