# KBS Digital Checklist & Monitoring System

Mobile-First PWA sesuai PRD v1.1 (Pilot Release — RS Fatmawati).
**Next.js App Router + Tailwind CSS (Neumorphism KBS) + SheetJS + Supabase + Vercel.**

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

### Mode Demo Lokal (tanpa Supabase)
Jika `.env.local` belum diisi, aplikasi otomatis berjalan dalam **Mode Demo** dengan data seed RS Fatmawati yang disimpan di `localStorage` (bisa dicoba penuh: login, import Excel, buat QR, isi form, tanda tangan, verifikasi SPV, cetak laporan).

| Role | Login | Password | Akses |
| :--- | :--- | :--- | :--- |
| Admin | `Admin` | `12341234` | Global |
| SPV | `kulina.master@gmail.com` | `12341234` | Multi-site (`RSF`) |
| User | `teguh.kulina@gmail.com` | `12341234` | Terkunci `RSF` |

> Untuk mereset data demo: hapus key `kbs_demo_db_v1` & `kbs_demo_session_v1` di DevTools → Application → Local Storage.

## Menghubungkan Supabase (Production / Pilot)

1. Buat project Supabase (Free Tier).
2. Buka **SQL Editor**, jalankan seluruh isi [`supabase/schema.sql`](supabase/schema.sql) (membuat 6 tabel, RLS, trigger, dan seed RSF + 3 akun trial).
3. Salin `.env.example` menjadi `.env.local` dan isi:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

4. Di **Authentication → URL Configuration**, tambahkan domain Vercel ke *Redirect URLs*.
5. Deploy ke Vercel dengan menambahkan ketiga environment variable di atas.
6. (Opsional) Tambahkan `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` sebagai GitHub Secrets agar workflow `.github/workflows/supabase-keep-alive.yml` mencegah database *pause* setelah 7 hari inaktif.

## Fitur Utama

| Modul | Route | Fitur |
| :--- | :--- | :--- |
| Login | `/` | Login username/email + password, redirect berdasarkan role, PWA installable |
| Admin | `/admin` | Dashboard KPI |
| Admin | `/admin/sites` | CRUD & aktivasi site |
| Admin | `/admin/users` | CRUD akun + mapping site (User = tepat 1 site, SPV = ≥1 site) |
| Admin | `/admin/forms/import` | Upload `.xlsx` → auto-detect header/kolom/footer (SheetJS) → editor skema & validasi → publish |
| Admin | `/admin/qr` | Generate QR (`site_id + template_id + area_label`), kartu siap cetak & Download PNG |
| Admin | `/admin/reports` | Filter Site/Form/Periode/Status → laporan A4 Landscape sesuai format kertas KBS |
| SPV | `/spv` | Site switcher, monitoring kepatuhan harian (Diisi / Menunggu / Belum Diisi) |
| SPV | `/spv/verify` & `/spv/verify/[id]` | Detail isian, warning badge nilai di luar standar, tanda tangan digital, Approve/Reject |
| User | `/user` & `/user/history` | Info site terkunci, Scan QR (kamera/manual), riwayat pribadi |
| Form | `/f/[qr_token]` | Validasi site, header standar, input dinamis (✓/X, suhu, meal, jam), tanda tangan wajib, submit |

## Design System

Palet dan kelas Neumorphism (`neu-raised`, `neu-inset`, `neu-btn-primary`) ada di `src/app/globals.css`.
Saat mencetak (`@media print`), seluruh bayangan dimatikan dan dokumen kembali ke format putih polos bergaris tegas hitam/abu sesuai standar KBS.

## Struktur Penting

```
supabase/schema.sql          # Skema + RLS + seed pilot
src/lib/types.ts             # Domain types & evaluator warning standar
src/lib/store.tsx            # Repository dual-mode (Supabase / Demo)
src/lib/excel-parser.ts      # Parser .xlsx browser-side (SheetJS)
src/lib/demo-seed.ts         # Data seed demo RSF
src/components/              # AppShell, SignaturePad, QrScannerModal, PrintDocument
src/app/...                  # Halaman App Router
.github/workflows/           # Cron keep-alive Supabase
```
