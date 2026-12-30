"use client";

import * as XLSX from "xlsx";
import type { FieldDefinition, FieldType, Frequency } from "./types";

export interface ParsedForm {
  form_name: string;
  reg_number: string;
  revision: string;
  effective_date: string;
  page_info: string;
  frequency: Frequency;
  notes_footer: string;
  fields: FieldDefinition[];
  footerRows: string[];
  sheetNames: string[];
  rawPreview: string[][];
  confidence: { header: boolean; columns: boolean; footer: boolean };
}

function cellText(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function excelDateToString(v: unknown): string {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
  }
  const s = cellText(v);
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) {
    const [y, m, d] = s.split("-");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const match = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (match) {
    let year = Number(match[3]);
    if (year < 100) year += 2000;
    return `${year}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  }
  return "";
}

const KEY_PATTERNS = {
  form_name: /(nama\s*(form|formulir)|judul|form\s*name)/i,
  reg_number: /(no\.?\s*(dok|dokumen|reg|registrasi|form)|nomor\s*(dok|dokumen|registrasi)|doc\s*no)/i,
  revision: /(rev|revisi)/i,
  effective_date: /(tgl|tanggal|date|efektif|effective)/i,
  page_info: /(hal|halaman|page)/i,
};

const COLUMN_KEYWORDS = [
  "no", "no.", "nomor", "item", "parameter", "standar", "keterangan", "ket",
  "suhu", "jam", "waktu", "meal", "nama", "metode", "konsentrasi", "kimia",
  "checklist", "hasil", "kondisi", "bersih", "frekuensi", "area", "tanggal",
  "tgl", "petugas", "catatan", "nilai", "satuan", "status", "shift",
];

const FOOTER_KEYWORDS = /(keterangan|catatan|legenda|standar|1\/h|a\/b\/c|°c|wajib|tanda\s*tangan|petugas|supervisor|spv)/i;

function inferFieldType(label: string, samples: string[]): FieldType {
  const l = label.toLowerCase();
  const joined = samples.filter(Boolean).slice(0, 12);
  if (/(suhu|°c|derajat|temperature|konsentrasi|ppm|jumlah|berat|kg|liter)/i.test(l)) return "number";
  if (/(jam|waktu|time)/i.test(l) || joined.some((s) => /^\d{1,2}:\d{2}(\s?(am|pm))?$/i.test(s))) return "time";
  if (/(tanggal|tgl|date)/i.test(l)) return "date";
  if (/(meal|metode|shift|kategori|status|area|jenis)/i.test(l)) return "dropdown";
  if (/(checklist|bersih|kotor|hasil|kondisi|✓|x|ok|sesuai)/i.test(l) ||
      joined.some((s) => /^[✓✔xX✗✘]$/.test(s))) return "checklist";
  const numericCount = joined.filter((s) => /^-?\d+([.,]\d+)?$/.test(s)).length;
  if (joined.length >= 2 && numericCount / joined.length >= 0.75) return "number";
  const distinct = new Set(joined.map((s) => s.toLowerCase()));
  if (joined.length >= 3 && distinct.size <= Math.max(2, joined.length / 2)) return "dropdown";
  return "text";
}

function makeKey(label: string, index: number): string {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  return base ? `${base}_${index + 1}` : `field_${index + 1}`;
}

function detectFrequency(text: string, formName: string): Frequency {
  const t = `${text} ${formName}`.toLowerCase();
  if (/per\s*meal|tiap\s*meal|setiap\s*makan|breakfast|lunch|dinner/.test(t)) return "per_meal";
  if (/per\s*shift|tiap\s*shift|setiap\s*shift/.test(t)) return "per_shift";
  if (/mingguan|weekly|1\/m|seminggu/.test(t)) return "weekly";
  return "daily";
}

export function parseExcelWorkbook(buffer: ArrayBuffer): ParsedForm {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", blankrows: true })
    .map((r) => r.map(cellText));

  const meta: Record<string, string> = {
    form_name: "",
    reg_number: "",
    revision: "",
    effective_date: "",
    page_info: "",
  };

  let tableRowIndex = -1;
  let bestScore = 0;

  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const row = rows[i];
    const nonEmpty = row.filter(Boolean);
    if (!nonEmpty.length) continue;

    // Deteksi metadata berbasis label + nilai pada baris atau sel sebelumnya/berikutnya
    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (!cell) continue;
      for (const [key, pattern] of Object.entries(KEY_PATTERNS)) {
        if (meta[key]) continue;
        let value = "";
        if (pattern.test(cell)) {
          // Jika sel hanya berisi label, cari nilai di sel kanan / bawah
          const after = row.slice(c + 1).find((x) => x && (!pattern.test(x) || /\d/.test(x)));
          const below = rows[i + 1]?.[c] ?? "";
          const colon = cell.split(/[:\-]/);
          if (colon.length > 1 && colon.slice(1).join(":").trim()) {
            value = colon.slice(1).join(":").trim();
          } else if (after && !KEY_PATTERNS.effective_date.test(after)) {
            value = after;
          } else if (below && !COLUMN_KEYWORDS.some((k) => below.toLowerCase() === k)) {
            value = below;
          }
          // Jika sel berisi "No Dok: FTM/001" ambil bagian sesudah titik dua
          if (!value && /[:\-]/.test(cell)) value = cell.split(/[:\-]/).slice(1).join(":").trim();
        } else if (key === "form_name" && cell.length > 12 && !/\d+\/\d+/.test(cell)) {
          continue;
        }
        if (value) {
          meta[key] = key === "effective_date" ? excelDateToString(value) || value : value;
        }
      }
    }

    // Skor kemungkinan baris header tabel
    const matches = nonEmpty.filter((cell) =>
      COLUMN_KEYWORDS.some((k) => cell.toLowerCase().replace(/\./g, "").startsWith(k.replace(/\./g, "")))
    ).length;
    const score = matches * 2 + Math.min(nonEmpty.length, 10) * 0.5;
    if (matches >= 2 && score > bestScore && i >= 2) {
      bestScore = score;
      tableRowIndex = i;
    }
  }

  // Fallback: baris dengan sel non-kosong terbanyak setelah baris 2
  if (tableRowIndex < 0) {
    let max = 0;
    for (let i = 2; i < Math.min(rows.length, 20); i++) {
      const count = rows[i].filter(Boolean).length;
      if (count > max) {
        max = count;
        tableRowIndex = i;
      }
    }
  }

  // Deteksi footer
  const footerRows: string[] = [];
  const dataEnd = tableRowIndex >= 0 ? tableRowIndex + 1 : rows.length;
  for (let i = dataEnd; i < rows.length; i++) {
    const line = rows[i].filter(Boolean).join(" | ").trim();
    if (line && FOOTER_KEYWORDS.test(line) && !/^[✓Xx]$/.test(line)) {
      footerRows.push(line);
    }
  }

  // Bangun fields dari kolom tabel
  const fields: FieldDefinition[] = [];
  if (tableRowIndex >= 0) {
    const headerRow = rows[tableRowIndex];
    const dataRows = rows.slice(tableRowIndex + 1, Math.min(rows.length, tableRowIndex + 30));
    const limit = Math.min(headerRow.length, 16);

    for (let c = 0; c < limit; c++) {
      const rawLabel = headerRow[c] || "";
      const cleanLabel = rawLabel.replace(/\s*\(.*?\)\s*/g, " ").trim() || `Kolom ${c + 1}`;
      if (/^(no|no\.|nomor|urutan)$/i.test(rawLabel)) continue;
      if (fields.some((f) => f.label.toLowerCase() === cleanLabel.toLowerCase())) continue;

      const samples = dataRows.map((r) => r[c] ?? "").filter(Boolean);
      const type = inferFieldType(cleanLabel, samples);
      const field: FieldDefinition = {
        id: `fld-${c + 1}`,
        key: makeKey(cleanLabel, c),
        label: cleanLabel,
        type,
        required: false,
      };
      if (type === "checklist") {
        field.positiveLabel = "✓ Bersih";
        field.negativeLabel = "X Kotor";
        field.nonCompliantValue = "X";
      }
      if (type === "dropdown") {
        const distinct = Array.from(new Set(samples.map((s) => s.trim()).filter(Boolean))).slice(0, 12);
        field.options = distinct.length >= 2 ? distinct : ["Breakfast", "Lunch", "Dinner"];
      }
      if (type === "number") {
        field.validation = { unit: /°c/i.test(rawLabel) ? "°C" : /ppm/i.test(rawLabel) ? "ppm" : "" };
      }
      if (/(meal|nama|metode|jam|tanggal|area)/i.test(cleanLabel)) {
        field.isRowHeader = true;
      }
      fields.push(field);
    }
  }

  const allFooterText = footerRows.join("\n");
  return {
    form_name: meta.form_name || sheetName || "Formulir Baru",
    reg_number: meta.reg_number || "FTM/KBS/—",
    revision: meta.revision || "01",
    effective_date: meta.effective_date || new Date().toISOString().slice(0, 10),
    page_info: meta.page_info || "Hal 1 / 1",
    frequency: detectFrequency(allFooterText, meta.form_name || sheetName),
    notes_footer:
      allFooterText ||
      "Keterangan: ✓ = Bersih / Sesuai Standar | X = Kotor / Tidak Sesuai. Wajib ditandatangani Petugas & Supervisor.",
    fields,
    footerRows,
    sheetNames: wb.SheetNames,
    rawPreview: rows.slice(0, Math.min(rows.length, 25)),
    confidence: {
      header: Boolean(meta.form_name || meta.reg_number),
      columns: fields.length > 0,
      footer: footerRows.length > 0,
    },
  };
}

export async function readExcelFile(file: File): Promise<ParsedForm> {
  const buffer = await file.arrayBuffer();
  return parseExcelWorkbook(buffer);
}
