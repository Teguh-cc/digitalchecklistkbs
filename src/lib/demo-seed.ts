import type {
  FormQrCode,
  FormSubmission,
  FormTemplate,
  Profile,
  Site,
  UserSite,
} from "./types";

export const DEMO_PASSWORD = "12341234";

export const SEED_SITES: Site[] = [
  {
    id: "site-rsf",
    site_code: "RSF",
    site_name: "RS Fatmawati",
    is_active: true,
    created_at: "2025-01-01T00:00:00.000Z",
  },
];

export const SEED_PROFILES: Profile[] = [
  {
    id: "user-admin",
    username: "Admin",
    email: "admin@kbs.local",
    full_name: "Administrator KBS",
    role: "admin",
    created_at: "2025-01-01T00:00:00.000Z",
  },
  {
    id: "user-spv",
    username: null,
    email: "kulina.master@gmail.com",
    full_name: "Kulina Master (SPV)",
    role: "spv",
    created_at: "2025-01-01T00:00:00.000Z",
  },
  {
    id: "user-teguh",
    username: null,
    email: "teguh.kulina@gmail.com",
    full_name: "Teguh (User)",
    role: "user",
    created_at: "2025-01-01T00:00:00.000Z",
  },
];

export const SEED_USER_SITES: UserSite[] = [
  { id: "us-spv-rsf", user_id: "user-spv", site_id: "site-rsf" },
  { id: "us-teguh-rsf", user_id: "user-teguh", site_id: "site-rsf" },
];

const FOOTER =
  "Keterangan: ✓ = Bersih / Sesuai Standar   |   X = Kotor / Tidak Sesuai (wajib tindakan korektif)\n" +
  "Frekuensi 1/H = sekali sehari. Standar suhu pemasakan daging minimal 74°C. " +
  "Formulir ini wajib ditandatangani oleh Petugas dan diverifikasi Supervisor.";

export const SEED_TEMPLATES: FormTemplate[] = [
  {
    id: "tpl-ruang-buah",
    form_name: "Pemeriksaan Kebersihan Area Ruang Buah",
    reg_number: "FTM/KBS/001",
    revision: "02",
    effective_date: "2025-01-01",
    page_info: "Hal 1 / 1",
    logo_url: null,
    frequency: "daily",
    notes_footer: FOOTER,
    is_active: true,
    created_by: "user-admin",
    created_at: "2025-01-01T00:00:00.000Z",
    fields_schema: [
      { id: "f1", key: "lantai", label: "Lantai bersih, tidak ada genangan & sampah", type: "checklist", required: true, positiveLabel: "✓ Bersih", negativeLabel: "X Kotor" },
      { id: "f2", key: "rak_penyimpanan", label: "Rak & wadah penyimpanan bersih", type: "checklist", required: true, positiveLabel: "✓ Bersih", negativeLabel: "X Kotor" },
      { id: "f3", key: "drainase", label: "Drainase / saluran air lancar", type: "checklist", required: true, positiveLabel: "✓ Bersih", negativeLabel: "X Kotor" },
      { id: "f4", key: "buah_kadaluarsa", label: "Tidak ada buah busuk / kadaluarsa", type: "checklist", required: true, positiveLabel: "✓ Sesuai", negativeLabel: "X Tidak" },
      { id: "f5", key: "suhu_ruangan", label: "Suhu Ruangan", type: "number", required: true, validation: { min: 2, max: 25, unit: "°C", warnAbove: 18 } },
      { id: "f6", key: "jam_pemeriksaan", label: "Jam Pemeriksaan", type: "time", required: true },
      { id: "f7", key: "catatan", label: "Catatan / Tindakan Korektif", type: "textarea" },
    ],
  },
  {
    id: "tpl-dapur-dalam",
    form_name: "Pemeriksaan Kebersihan Area Dapur Dalam",
    reg_number: "FTM/KBS/002",
    revision: "02",
    effective_date: "2025-01-01",
    page_info: "Hal 1 / 1",
    logo_url: null,
    frequency: "daily",
    notes_footer: FOOTER,
    is_active: true,
    created_by: "user-admin",
    created_at: "2025-01-01T00:00:00.000Z",
    fields_schema: [
      { id: "g1", key: "meja_kerja", label: "Meja kerja & talenan bersih", type: "checklist", required: true, positiveLabel: "✓ Bersih", negativeLabel: "X Kotor" },
      { id: "g2", key: "peralatan", label: "Peralatan masak bersih & steril", type: "checklist", required: true, positiveLabel: "✓ Bersih", negativeLabel: "X Kotor" },
      { id: "g3", key: "ventilasi", label: "Ventilasi & exhaust berfungsi baik", type: "checklist", required: true, positiveLabel: "✓ Baik", negativeLabel: "X Tidak" },
      { id: "g4", key: "suhu_chiller", label: "Suhu Chiller", type: "number", required: true, validation: { min: 0, max: 5, unit: "°C", warnAbove: 5 } },
      { id: "g5", key: "jam_pemeriksaan", label: "Jam Pemeriksaan", type: "time", required: true },
      { id: "g6", key: "catatan", label: "Catatan / Tindakan Korektif", type: "textarea" },
    ],
  },
  {
    id: "tpl-pencucian-sayur",
    form_name: "Log Pencucian Sayur",
    reg_number: "FTM/KBS/003",
    revision: "01",
    effective_date: "2025-01-01",
    page_info: "Hal 1 / 1",
    logo_url: null,
    frequency: "per_meal",
    notes_footer: FOOTER,
    is_active: true,
    created_by: "user-admin",
    created_at: "2025-01-01T00:00:00.000Z",
    fields_schema: [
      { id: "p1", key: "meal", label: "Meal", type: "dropdown", required: true, options: ["Breakfast", "Lunch", "Dinner"], isRowHeader: true },
      { id: "p2", key: "nama_sayur", label: "Nama Sayur / Bahan", type: "text", required: true, isRowHeader: true },
      { id: "p3", key: "konsentrasi_kimia", label: "Konsentrasi Kimia", type: "number", required: true, validation: { min: 0, max: 200, unit: "ppm", warnAbove: 100 } },
      { id: "p4", key: "jam", label: "Jam Pencucian", type: "time", required: true, isRowHeader: true },
      { id: "p5", key: "bilasan_akhir", label: "Bilasan Akhir Bersih", type: "checklist", required: true, positiveLabel: "✓ Bersih", negativeLabel: "X Kotor" },
      { id: "p6", key: "catatan", label: "Catatan", type: "text" },
    ],
  },
  {
    id: "tpl-suhu-cooking",
    form_name: "Laporan Suhu Cooking",
    reg_number: "FTM/KBS/004",
    revision: "03",
    effective_date: "2025-01-01",
    page_info: "Hal 1 / 1",
    logo_url: null,
    frequency: "per_meal",
    notes_footer: FOOTER,
    is_active: true,
    created_by: "user-admin",
    created_at: "2025-01-01T00:00:00.000Z",
    fields_schema: [
      { id: "c1", key: "meal", label: "Meal", type: "dropdown", required: true, options: ["Breakfast", "Lunch", "Dinner"], isRowHeader: true },
      { id: "c2", key: "nama_masakan", label: "Nama Masakan", type: "text", required: true, isRowHeader: true },
      { id: "c3", key: "metode", label: "Metode Pemasakan", type: "dropdown", required: true, options: ["Rebus", "Goreng", "Panggang", "Tumis", "Kukus"], isRowHeader: true },
      { id: "c4", key: "jam", label: "Jam Pengukuran", type: "time", required: true, isRowHeader: true },
      { id: "c5", key: "suhu_final", label: "Suhu Final Pemasakan", type: "number", required: true, validation: { min: 74, max: 150, unit: "°C", warnBelow: 74 } },
      { id: "c6", key: "keterangan", label: "Keterangan / Tindakan", type: "text" },
    ],
  },
];

export const SEED_QR: FormQrCode[] = [
  { id: "qr-buah-rsf", qr_token: "RSF-ruang-buah", template_id: "tpl-ruang-buah", site_id: "site-rsf", area_label: "Ruang Buah", is_active: true, created_at: "2025-01-01T00:00:00.000Z" },
  { id: "qr-dapur-rsf", qr_token: "RSF-dapur-dalam", template_id: "tpl-dapur-dalam", site_id: "site-rsf", area_label: "Dapur Dalam", is_active: true, created_at: "2025-01-01T00:00:00.000Z" },
  { id: "qr-sayur-rsf", qr_token: "RSF-pencucian-sayur", template_id: "tpl-pencucian-sayur", site_id: "site-rsf", area_label: "Area Pencucian Sayur", is_active: true, created_at: "2025-01-01T00:00:00.000Z" },
  { id: "qr-cooking-rsf", qr_token: "RSF-suhu-cooking", template_id: "tpl-suhu-cooking", site_id: "site-rsf", area_label: "Area Cooking", is_active: true, created_at: "2025-01-01T00:00:00.000Z" },
];

// Tanda tangan SVG kecil (base64) untuk data contoh
const sig = (name: string) =>
  "data:image/svg+xml;base64," +
  btoa(
    `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="50"><text x="6" y="34" font-family="cursive" font-size="26" font-style="italic" fill="#1E293B">${name}</text></svg>`
  );

function isoDaysAgo(days: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}
function dateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function buildSeedSubmissions(): FormSubmission[] {
  return [
    {
      id: "sub-1", qr_id: "qr-buah-rsf", template_id: "tpl-ruang-buah", site_id: "site-rsf",
      submitted_by: "user-teguh", period_date: dateDaysAgo(0),
      answers_json: { lantai: "✓", rak_penyimpanan: "✓", drainase: "✓", buah_kadaluarsa: "✓", suhu_ruangan: 16, jam_pemeriksaan: "07:30", catatan: "Kondisi baik" },
      user_signature: sig("Teguh"), status: "approved", spv_id: "user-spv",
      spv_signature: sig("Kulina Master"), spv_notes: "OK", spv_verified_at: isoDaysAgo(0, 9), created_at: isoDaysAgo(0, 7),
    },
    {
      id: "sub-2", qr_id: "qr-cooking-rsf", template_id: "tpl-suhu-cooking", site_id: "site-rsf",
      submitted_by: "user-teguh", period_date: dateDaysAgo(0),
      answers_json: { meal: "Lunch", nama_masakan: "Ayam Goreng", metode: "Goreng", jam: "10:45", suhu_final: 79, keterangan: "Suhu aman" },
      user_signature: sig("Teguh"), status: "submitted", spv_id: null,
      spv_signature: null, spv_notes: null, spv_verified_at: null, created_at: isoDaysAgo(0, 10),
    },
    {
      id: "sub-3", qr_id: "qr-sayur-rsf", template_id: "tpl-pencucian-sayur", site_id: "site-rsf",
      submitted_by: "user-teguh", period_date: dateDaysAgo(0),
      answers_json: { meal: "Lunch", nama_sayur: "Bayam", konsentrasi_kimia: 50, jam: "09:15", bilasan_akhir: "X", catatan: "Bilasan ulang dilakukan" },
      user_signature: sig("Teguh"), status: "submitted", spv_id: null,
      spv_signature: null, spv_notes: null, spv_verified_at: null, created_at: isoDaysAgo(0, 9),
    },
    {
      id: "sub-4", qr_id: "qr-suhu-cooking-rsf", template_id: "tpl-suhu-cooking", site_id: "site-rsf",
      submitted_by: "user-teguh", period_date: dateDaysAgo(1),
      answers_json: { meal: "Dinner", nama_masakan: "Sop Daging", metode: "Rebus", jam: "15:20", suhu_final: 71, keterangan: "Dipanasakan ulang" },
      user_signature: sig("Teguh"), status: "rejected", spv_id: "user-spv",
      spv_signature: sig("Kulina Master"), spv_notes: "Suhu di bawah 74°C, mohon diulang dan lampirkan suhu akhir", spv_verified_at: isoDaysAgo(1, 16), created_at: isoDaysAgo(1, 15),
    },
    {
      id: "sub-5", qr_id: "qr-dapur-rsf", template_id: "tpl-dapur-dalam", site_id: "site-rsf",
      submitted_by: "user-teguh", period_date: dateDaysAgo(1),
      answers_json: { meja_kerja: "✓", peralatan: "✓", ventilasi: "✓", suhu_chiller: 3, jam_pemeriksaan: "07:45", catatan: "" },
      user_signature: sig("Teguh"), status: "approved", spv_id: "user-spv",
      spv_signature: sig("Kulina Master"), spv_notes: "", spv_verified_at: isoDaysAgo(1, 8), created_at: isoDaysAgo(1, 7),
    },
  ];
}

export interface DemoDB {
  sites: Site[];
  profiles: Profile[];
  user_sites: UserSite[];
  form_templates: FormTemplate[];
  form_qr_codes: FormQrCode[];
  form_submissions: FormSubmission[];
}

export function createDemoDB(): DemoDB {
  return {
    sites: structuredClone(SEED_SITES),
    profiles: structuredClone(SEED_PROFILES),
    user_sites: structuredClone(SEED_USER_SITES),
    form_templates: structuredClone(SEED_TEMPLATES),
    form_qr_codes: structuredClone(SEED_QR),
    form_submissions: buildSeedSubmissions(),
  };
}
