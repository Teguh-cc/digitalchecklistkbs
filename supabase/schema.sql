-- =====================================================================
-- KBS Digital Checklist & Monitoring System — Supabase Schema + Seed + RLS
-- Versi 1.1 (Pilot Release — RS Fatmawati)
-- Jalankan seluruh script ini di Supabase SQL Editor
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  site_code text unique not null,
  site_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  email text not null,
  full_name text not null default '',
  role text not null default 'user' check (role in ('admin', 'spv', 'user')),
  created_at timestamptz not null default now()
);

create table if not exists public.user_sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  unique (user_id, site_id)
);

create table if not exists public.form_templates (
  id uuid primary key default gen_random_uuid(),
  form_name text not null,
  reg_number text not null,
  revision text not null default '01',
  effective_date date not null default current_date,
  page_info text not null default 'Hal 1 / 1',
  logo_url text,
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly', 'per_shift', 'per_meal')),
  fields_schema jsonb not null default '[]'::jsonb,
  notes_footer text not null default '',
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.form_qr_codes (
  id uuid primary key default gen_random_uuid(),
  qr_token text unique not null,
  template_id uuid not null references public.form_templates(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  area_label text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  qr_id uuid not null references public.form_qr_codes(id) on delete restrict,
  template_id uuid not null references public.form_templates(id) on delete restrict,
  site_id uuid not null references public.sites(id) on delete restrict,
  submitted_by uuid not null references public.profiles(id) on delete restrict,
  period_date date not null default current_date,
  answers_json jsonb not null default '{}'::jsonb,
  user_signature text not null,
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'rejected')),
  spv_id uuid references public.profiles(id) on delete set null,
  spv_signature text,
  spv_notes text,
  spv_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_sites_user on public.user_sites(user_id);
create index if not exists idx_qr_token on public.form_qr_codes(qr_token);
create index if not exists idx_submissions_site_date on public.form_submissions(site_id, period_date);
create index if not exists idx_submissions_status on public.form_submissions(status);

-- ---------------------------------------------------------------------
-- 2. HELPER & TRIGGER
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.has_site_access(p_site_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.user_sites
    where user_id = auth.uid() and site_id = p_site_id
  );
$$;

-- Auto-create profile untuk user baru dari Supabase Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, email, full_name, role)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'username', ''),
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'user')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------
alter table public.sites enable row level security;
alter table public.profiles enable row level security;
alter table public.user_sites enable row level security;
alter table public.form_templates enable row level security;
alter table public.form_qr_codes enable row level security;
alter table public.form_submissions enable row level security;

-- sites
drop policy if exists "sites_read_all" on public.sites;
create policy "sites_read_all" on public.sites for select to authenticated using (true);
drop policy if exists "sites_write_admin" on public.sites;
create policy "sites_write_admin" on public.sites for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- profiles
drop policy if exists "profiles_read_all" on public.profiles;
create policy "profiles_read_all" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles_write_admin" on public.profiles;
create policy "profiles_write_admin" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles for insert to authenticated
  with check (id = auth.uid() or public.is_admin());

-- user_sites
drop policy if exists "user_sites_read" on public.user_sites;
create policy "user_sites_read" on public.user_sites for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or exists (
    select 1 from public.profiles where id = auth.uid() and role = 'spv'
  ));
drop policy if exists "user_sites_write_admin" on public.user_sites;
create policy "user_sites_write_admin" on public.user_sites for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- form_templates
drop policy if exists "templates_read" on public.form_templates;
create policy "templates_read" on public.form_templates for select to authenticated using (true);
drop policy if exists "templates_write_admin" on public.form_templates;
create policy "templates_write_admin" on public.form_templates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- form_qr_codes
drop policy if exists "qr_read" on public.form_qr_codes;
create policy "qr_read" on public.form_qr_codes for select to authenticated using (true);
drop policy if exists "qr_write_admin" on public.form_qr_codes;
create policy "qr_write_admin" on public.form_qr_codes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- form_submissions
drop policy if exists "submissions_read_site" on public.form_submissions;
create policy "submissions_read_site" on public.form_submissions for select to authenticated
  using (public.has_site_access(site_id));

drop policy if exists "submissions_insert_own_site" on public.form_submissions;
create policy "submissions_insert_own_site" on public.form_submissions for insert to authenticated
  with check (public.has_site_access(site_id) and submitted_by = auth.uid());

drop policy if exists "submissions_update_own" on public.form_submissions;
create policy "submissions_update_own" on public.form_submissions for update to authenticated
  using (
    public.is_admin()
    or (exists (select 1 from public.profiles where id = auth.uid() and role = 'spv')
        and public.has_site_access(site_id))
    or (submitted_by = auth.uid() and status = 'rejected')
  )
  with check (
    public.is_admin()
    or (exists (select 1 from public.profiles where id = auth.uid() and role = 'spv')
        and public.has_site_access(site_id))
    or (submitted_by = auth.uid() and status = 'submitted')
  );

drop policy if exists "submissions_delete_admin" on public.form_submissions;
create policy "submissions_delete_admin" on public.form_submissions for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- 4. SEED DATA PILOT RS FATMAWATI
-- Password ketiga akun: 12341234
-- ---------------------------------------------------------------------
insert into public.sites (id, site_code, site_name, is_active)
values ('11111111-1111-4111-8111-111111111111', 'RSF', 'RS Fatmawati', true)
on conflict (site_code) do nothing;

do $$
declare
  v_site uuid := '11111111-1111-4111-8111-111111111111';
  v_admin uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_spv   uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  v_user  uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  v_tpl_buah   uuid := '22222222-2222-4222-8222-222222222221';
  v_tpl_dapur  uuid := '22222222-2222-4222-8222-222222222222';
  v_tpl_sayur  uuid := '22222222-2222-4222-8222-222222222223';
  v_tpl_cook   uuid := '22222222-2222-4222-8222-222222222224';
  v_footer text := 'Keterangan: ✓ = Bersih / Sesuai Standar | X = Kotor / Tidak Sesuai (wajib tindakan korektif)' || chr(10) ||
    'Frekuensi 1/H = sekali sehari. Standar suhu pemasakan daging minimal 74°C. Wajib ditandatangani Petugas & diverifikasi Supervisor.';
begin
  -- Auth users (email_confirmed agar langsung bisa login)
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', v_admin, 'authenticated', 'authenticated',
     'admin@kbs.local', crypt('12341234', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"full_name":"Administrator KBS","username":"Admin","role":"admin"}', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_spv, 'authenticated', 'authenticated',
     'kulina.master@gmail.com', crypt('12341234', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"full_name":"Kulina Master (SPV)","role":"spv"}', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated',
     'teguh.kulina@gmail.com', crypt('12341234', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"full_name":"Teguh (User)","role":"user"}', '', '', '', '')
  on conflict (id) do nothing;

  -- Supabase GoTrue mensyaratkan baris auth.identities agar login password berhasil.
  -- Tanpa ini, signInWithPassword mengembalikan "Invalid login credentials".
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities' and column_name = 'provider_id'
  ) then
    execute format($sql$
      insert into auth.identities
        (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
      values
        (%1$s, %1$s, jsonb_build_object('sub', %1$s::text, 'email', 'admin@kbs.local'), 'email', %1$s::text, now(), now(), now()),
        (%2$s, %2$s, jsonb_build_object('sub', %2$s::text, 'email', 'kulina.master@gmail.com'), 'email', %2$s::text, now(), now(), now()),
        (%3$s, %3$s, jsonb_build_object('sub', %3$s::text, 'email', 'teguh.kulina@gmail.com'), 'email', %3$s::text, now(), now(), now())
      on conflict do nothing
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
  end if;

  insert into public.profiles (id, username, email, full_name, role) values
    (v_admin, 'Admin', 'admin@kbs.local', 'Administrator KBS', 'admin'),
    (v_spv, NULL, 'kulina.master@gmail.com', 'Kulina Master (SPV)', 'spv'),
    (v_user, NULL, 'teguh.kulina@gmail.com', 'Teguh (User)', 'user')
  on conflict (id) do nothing;

  insert into public.user_sites (user_id, site_id) values
    (v_spv, v_site), (v_user, v_site)
  on conflict (user_id, site_id) do nothing;

  insert into public.form_templates (id, form_name, reg_number, revision, effective_date, page_info, frequency, fields_schema, notes_footer, created_by) values
    (v_tpl_buah, 'Pemeriksaan Kebersihan Area Ruang Buah', 'FTM/KBS/001', '02', '2025-01-01', 'Hal 1 / 1', 'daily',
     '[{"id":"f1","key":"lantai","label":"Lantai bersih, tidak ada genangan & sampah","type":"checklist","required":true,"positiveLabel":"✓ Bersih","negativeLabel":"X Kotor"},{"id":"f2","key":"rak_penyimpanan","label":"Rak & wadah penyimpanan bersih","type":"checklist","required":true,"positiveLabel":"✓ Bersih","negativeLabel":"X Kotor"},{"id":"f3","key":"suhu_ruangan","label":"Suhu Ruangan","type":"number","required":true,"validation":{"min":2,"max":25,"unit":"°C","warnAbove":18}},{"id":"f4","key":"jam_pemeriksaan","label":"Jam Pemeriksaan","type":"time","required":true},{"id":"f5","key":"catatan","label":"Catatan / Tindakan Korektif","type":"textarea"}]'::jsonb,
     v_footer, v_admin),
    (v_tpl_dapur, 'Pemeriksaan Kebersihan Area Dapur Dalam', 'FTM/KBS/002', '02', '2025-01-01', 'Hal 1 / 1', 'daily',
     '[{"id":"g1","key":"meja_kerja","label":"Meja kerja & talenan bersih","type":"checklist","required":true,"positiveLabel":"✓ Bersih","negativeLabel":"X Kotor"},{"id":"g2","key":"peralatan","label":"Peralatan masak bersih & steril","type":"checklist","required":true,"positiveLabel":"✓ Bersih","negativeLabel":"X Kotor"},{"id":"g3","key":"suhu_chiller","label":"Suhu Chiller","type":"number","required":true,"validation":{"min":0,"max":5,"unit":"°C","warnAbove":5}},{"id":"g4","key":"jam_pemeriksaan","label":"Jam Pemeriksaan","type":"time","required":true}]'::jsonb,
     v_footer, v_admin),
    (v_tpl_sayur, 'Log Pencucian Sayur', 'FTM/KBS/003', '01', '2025-01-01', 'Hal 1 / 1', 'per_meal',
     '[{"id":"p1","key":"meal","label":"Meal","type":"dropdown","required":true,"options":["Breakfast","Lunch","Dinner"]},{"id":"p2","key":"nama_sayur","label":"Nama Sayur / Bahan","type":"text","required":true},{"id":"p3","key":"konsentrasi_kimia","label":"Konsentrasi Kimia","type":"number","required":true,"validation":{"min":0,"max":200,"unit":"ppm","warnAbove":100}},{"id":"p4","key":"jam","label":"Jam Pencucian","type":"time","required":true},{"id":"p5","key":"bilasan_akhir","label":"Bilasan Akhir Bersih","type":"checklist","required":true,"positiveLabel":"✓ Bersih","negativeLabel":"X Kotor"}]'::jsonb,
     v_footer, v_admin),
    (v_tpl_cook, 'Laporan Suhu Cooking', 'FTM/KBS/004', '03', '2025-01-01', 'Hal 1 / 1', 'per_meal',
     '[{"id":"c1","key":"meal","label":"Meal","type":"dropdown","required":true,"options":["Breakfast","Lunch","Dinner"]},{"id":"c2","key":"nama_masakan","label":"Nama Masakan","type":"text","required":true},{"id":"c3","key":"metode","label":"Metode Pemasakan","type":"dropdown","required":true,"options":["Rebus","Goreng","Panggang","Tumis","Kukus"]},{"id":"c4","key":"jam","label":"Jam Pengukuran","type":"time","required":true},{"id":"c5","key":"suhu_final","label":"Suhu Final Pemasakan","type":"number","required":true,"validation":{"min":74,"max":150,"unit":"°C","warnBelow":74}}]'::jsonb,
     v_footer, v_admin)
  on conflict (id) do nothing;

  insert into public.form_qr_codes (id, qr_token, template_id, site_id, area_label) values
    ('33333333-3333-4333-8333-333333333331', 'RSF-ruang-buah', v_tpl_buah, v_site, 'Ruang Buah'),
    ('33333333-3333-4333-8333-333333333332', 'RSF-dapur-dalam', v_tpl_dapur, v_site, 'Dapur Dalam'),
    ('33333333-3333-4333-8333-333333333333', 'RSF-pencucian-sayur', v_tpl_sayur, v_site, 'Area Pencucian Sayur'),
    ('33333333-3333-4333-8333-333333333334', 'RSF-suhu-cooking', v_tpl_cook, v_site, 'Area Cooking')
  on conflict (qr_token) do nothing;
end $$;
