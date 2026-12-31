# Panduan Deploy KBS Digital Checklist (Supabase + Vercel)

Panduan ini untuk men-deploy proyek **KBS Digital Checklist & Monitoring System** (Next.js) ke **Vercel** dengan backend **Supabase** (PostgreSQL + Auth + Storage + RLS).

> Catatan: tanpa env Supabase, aplikasi berjalan di **Mode Demo Lokal** (`localStorage`). Setelah env Supabase diisi dengan benar, aplikasi otomatis memakai Supabase.

---

## 1) Persiapan Repo (GitHub)

1. Pastikan file sensitif **tidak** ikut ter-commit:
   - `.env.local` (jangan commit)
   - `.env` (jangan commit)
   - `node_modules/` dan `.next/` sudah di-ignore (`.gitignore`).
2. Push source code ke repository GitHub.
3. File penting yang harus ada di repo:
   - `supabase/schema.sql` (skema tabel, RLS, trigger, seed)
   - `.env.example` (contoh env)
   - `.github/workflows/supabase-keep-alive.yml` (opsional, keep-alive Supabase free tier)

---

## 2) Setup Supabase

### 2.1 Buat Project
1. Buka https://supabase.com/dashboard dan buat project baru.
2. Simpan:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Anon/Public Key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Service Role Key** → `SUPABASE_SERVICE_ROLE_KEY` (rahasia, server-only)

> Lokasi key: Supabase Dashboard → Project Settings → API.

### 2.2 Jalankan Skema Database
1. Buka **SQL Editor** di Supabase Dashboard.
2. Copy-paste isi file `supabase/schema.sql` dari repo ini.
3. Jalankan (Run).

`schema.sql` akan membuat:
- Tabel: `profiles`, `sites`, `user_sites`, `form_templates`, `form_qr_codes`, `form_submissions`
- Helper function/RLS policy (`is_admin()`, `has_site_access()`, dsb.)
- Trigger `handle_new_user()` (sinkron user Auth → `profiles`)
- Seed awal: site pilot **RSF (RS Fatmawati)**, 4 template form, 4 QR code

### 2.3 Konfigurasi Auth (Akun Login)
Aplikasi ini memakai login username/email (mode Supabase: email Supabase Auth).

Untuk pilot/ujicoba, buat user di **Supabase Dashboard → Authentication → Users → Add user** dengan email berikut (password `12341234` atau sesuai kebutuhan):
- `admin@kulina.local` (role Admin — atur role di tabel `profiles` jika perlu)
- `kulina.master@gmail.com` (SPV)
- `teguh.kulina@gmail.com` (User)

Lalu pastikan mapping profil/role/site benar di tabel:
- `public.profiles` (`id` = `auth.users.id`, `role`: `admin`/`spv`/`user`, `username`, `full_name`, `is_active`)
- `public.user_sites` (mapping user ↔ site; **User wajib tepat 1 site**, SPV bisa multi-site, Admin global)

> Catatan: endpoint admin `/api/auth/create-user` dan `/api/auth/delete-user` membutuhkan `SUPABASE_SERVICE_ROLE_KEY` dan memvalidasi role admin. Untuk produksi, buat akun admin pertama secara manual di Supabase lalu set role-nya ke `admin` di `profiles`.

### 2.4 (Opsional) Storage
Jika nanti bukti foto disimpan di Storage, buat bucket sesuai kebutuhan dan policy aksesnya. Pilot saat ini fokus ke checklist + tanda tangan (signature disimpan sebagai data URL/field sesuai implementasi form).

### 2.5 Verifikasi RLS
Pastikan RLS aktif (sudah di-schema). Uji cepat:
- User RSF hanya bisa membaca/submit data site RSF.
- SPV hanya bisa melihat/verifikasi site yang dipetakan.
- Admin bisa akses global.

---

## 3) Setup Vercel

### 3.1 Import Project
1. Buka https://vercel.com/dashboard → **Add New → Project**.
2. Import repository GitHub proyek ini.
3. Framework akan terdeteksi sebagai **Next.js**.

### 3.2 Environment Variables (wajib)
Di Vercel Project → **Settings → Environment Variables**, tambahkan:

| Name | Value | Environment | Catatan |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Production/Preview/Development | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/public key | Production/Preview/Development | Public key (aman di client) |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key | Production/Preview (server) | **RAHASIA**. Jangan expose ke client |

> Penting: `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server route (`/api/auth/*`). Jangan pakai prefix `NEXT_PUBLIC_`.

### 3.3 Build Settings
Gunakan default Next.js:
- Build Command: `npm run build`
- Output: default Next.js
- Install Command: `npm install`

### 3.4 Deploy
1. Klik **Deploy**.
2. Setelah deploy sukses, buka URL Vercel.
3. Uji login dengan akun yang sudah dibuat di Supabase Auth.

---

## 4) Konfigurasi Tambahan (Direkomendasikan)

### 4.1 Supabase Auth URL Configuration
Di Supabase Dashboard → Authentication → URL Configuration:
- **Site URL**: isi URL production Vercel, contoh `https://<app>.vercel.app`
- **Redirect URLs**: tambahkan URL Vercel (production + preview jika perlu)

Ini penting jika nanti memakai flow auth berbasis redirect/email.

### 4.2 Keep-Alive Supabase (Free Tier)
Repo sudah punya workflow: `.github/workflows/supabase-keep-alive.yml`.

Tambahkan GitHub Repository Secrets:
- `SUPABASE_URL` = URL project Supabase
- `SUPABASE_ANON_KEY` = anon key

Workflow akan melakukan ping berkala agar project free tier tidak pause (sesuai batasan kebijakan Supabase yang berlaku).

### 4.3 PWA
Manifest & service worker sudah disertakan (`src/app/manifest.ts`, `public/sw.js`, ikon). Pastikan deploy lewat HTTPS (Vercel otomatis HTTPS).

---

## 5) Checklist Uji Setelah Deploy

- [ ] Login Admin/SPV/User berhasil.
- [ ] Redirect role benar: Admin → `/admin`, SPV → `/spv`, User → `/user`.
- [ ] User hanya bisa akses site miliknya (QR site lain ditolak: "Anda tidak terdaftar di site ini").
- [ ] SPV bisa switch site (jika multi-site) dan verifikasi submission.
- [ ] Import `.xlsx` bisa preview + publish template.
- [ ] QR terbentuk dan bisa dibuka ke `/f/[qr_token]`.
- [ ] Submit form menyimpan `form_submissions` + tanda tangan.
- [ ] Laporan bisa difilter dan dicetak (A4 landscape).
- [ ] Admin bisa buat user baru (butuh `SUPABASE_SERVICE_ROLE_KEY`).

---

## 6) Lokal Development

```bash
npm install
cp .env.example .env.local   # isi jika ingin mode Supabase
npm run dev
```

- Tanpa env Supabase: mode demo lokal.
- Dengan env Supabase: mode Supabase + RLS.

Script berguna:
```bash
npm run build
npm run lint
```

---

## 7) Troubleshooting

- **Login gagal / stuck di halaman login (mode Supabase)**:
  1. Buka halaman login di browser: lihat badge di bawah judul. `"Mode Trial"` = demo lokal; `"RS Fatmawati"` = mode Supabase.
  2. Perhatikan pesan error merah di form sekarang menampilkan pesan asli dari Supabase (mis. `Invalid login credentials`, `Email not confirmed`, dll.).
  3. **Penyebab paling umum**: akun trial di-seed langsung ke `auth.users` tanpa baris `auth.identities`, sehingga GoTrue menolak login. Jalankan `supabase/fix-login.sql` di **SQL Editor** (aman dijalankan ulang) untuk memperbaiki identity, password, email_confirmed, profil, dan mapping site sekaligus.
  4. Setelah itu coba login ulang; jika masih error, cek Console/Network di browser untuk request `POST /auth/v1/token?grant_type=password` dan lihat responsnya.
- **User bisa login tapi data kosong/ditolak**: cek mapping `public.user_sites` dan policy RLS.
- **Admin tidak bisa create user**: pastikan `SUPABASE_SERVICE_ROLE_KEY` ter-set di Vercel (server env) dan akun yang login benar-benar role `admin`.
- **Error setelah deploy env berubah**: lakukan redeploy setelah update env vars.
- **Build gagal**: jalankan `npm run build` lokal; pastikan Node versi kompatibel dengan Next.js 16.