export type Role = "admin" | "spv" | "user";
export type Frequency = "daily" | "weekly" | "per_shift" | "per_meal";
export type FieldType = "checklist" | "number" | "text" | "dropdown" | "time" | "date" | "textarea";
export type SubmissionStatus = "submitted" | "approved" | "rejected";

export interface Site {
  id: string;
  site_code: string;
  site_name: string;
  is_active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  username: string | null;
  email: string;
  full_name: string;
  role: Role;
  password_hint?: string;
  created_at: string;
}

export interface UserSite {
  id: string;
  user_id: string;
  site_id: string;
}

export interface FieldValidation {
  min?: number;
  max?: number;
  warnBelow?: number;
  warnAbove?: number;
  unit?: string;
}

export interface FieldDefinition {
  id: string;
  label: string;
  key: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  validation?: FieldValidation;
  /** Untuk checklist: label tombol positif/negatif */
  positiveLabel?: string;
  negativeLabel?: string;
  /** Nilai yang dianggap tidak mematuhi standar (mis. 'X' pada checklist) */
  nonCompliantValue?: string;
  /** Kolom ini bagian dari identitas baris (mis. Nama Masakan, Meal) pada tabel cetak */
  isRowHeader?: boolean;
}

export interface FormTemplate {
  id: string;
  form_name: string;
  reg_number: string;
  revision: string;
  effective_date: string;
  page_info: string;
  logo_url: string | null;
  frequency: Frequency;
  fields_schema: FieldDefinition[];
  notes_footer: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  /** Baris tabel tambahan untuk format cetak kertas yang memiliki kolom tetap */
  table_columns?: string[];
}

export interface FormQrCode {
  id: string;
  qr_token: string;
  template_id: string;
  site_id: string;
  area_label: string;
  is_active: boolean;
  created_at: string;
}

export interface FormSubmission {
  id: string;
  qr_id: string;
  template_id: string;
  site_id: string;
  submitted_by: string;
  period_date: string;
  answers_json: Record<string, string | number | boolean | null>;
  user_signature: string;
  status: SubmissionStatus;
  spv_id: string | null;
  spv_signature: string | null;
  spv_notes: string | null;
  spv_verified_at: string | null;
  created_at: string;
}

export interface SessionUser {
  profile: Profile;
  siteIds: string[];
}

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  daily: "Harian",
  weekly: "Mingguan",
  per_shift: "Per Shift",
  per_meal: "Per Meal",
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  checklist: "Checklist ✓/X",
  number: "Angka / Suhu °C",
  text: "Teks",
  dropdown: "Dropdown",
  time: "Jam",
  date: "Tanggal",
  textarea: "Teks Panjang",
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  spv: "SPV",
  user: "User",
};

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  submitted: "Menunggu Verifikasi",
  approved: "Disetujui",
  rejected: "Perlu Revisi",
};

export function roleHome(role: Role): string {
  if (role === "admin") return "/admin";
  if (role === "spv") return "/spv";
  return "/user";
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return "-";
  const d = new Date(date.length === 10 ? `${date}T00:00:00` : date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(date: string | null | undefined): string {
  if (!date) return "-";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Evaluasi pelanggaran standar pada sebuah isian */
export function getSubmissionWarnings(
  template: FormTemplate,
  answers: Record<string, string | number | boolean | null>
): string[] {
  const warnings: string[] = [];
  for (const field of template.fields_schema) {
    const value = answers[field.key];
    if (value === null || value === undefined || value === "") continue;

    if (field.type === "checklist") {
      const bad = field.nonCompliantValue ?? "X";
      if (String(value).trim().toUpperCase() === bad.toUpperCase()) {
        warnings.push(`${field.label}: ${bad} (tidak sesuai standar)`);
      }
    } else if (field.type === "number") {
      const num = Number(value);
      if (Number.isNaN(num)) continue;
      const v = field.validation;
      if (v?.warnBelow !== undefined && num < v.warnBelow) {
        warnings.push(`${field.label}: ${num}${v.unit ?? ""} < ${v.warnBelow}${v.unit ?? ""}`);
      }
      if (v?.warnAbove !== undefined && num > v.warnAbove) {
        warnings.push(`${field.label}: ${num}${v.unit ?? ""} > ${v.warnAbove}${v.unit ?? ""}`);
      }
      if (v?.min !== undefined && num < v.min) {
        warnings.push(`${field.label}: ${num}${v.unit ?? ""} di bawah batas min ${v.min}${v.unit ?? ""}`);
      }
      if (v?.max !== undefined && num > v.max) {
        warnings.push(`${field.label}: ${num}${v.unit ?? ""} melebihi batas max ${v.max}${v.unit ?? ""}`);
      }
    }
  }
  return warnings;
}
