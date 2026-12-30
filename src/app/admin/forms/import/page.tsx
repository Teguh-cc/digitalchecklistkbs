"use client";

import { useRef, useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Pencil,
  Plus,
  Save,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, textInput } from "@/components/ui";
import { KbsDocumentHeader } from "@/components/PrintDocument";
import { useStore } from "@/lib/store";
import { readExcelFile, type ParsedForm } from "@/lib/excel-parser";
import {
  FIELD_TYPE_LABELS,
  FREQUENCY_LABELS,
  type FieldDefinition,
  type FieldType,
  type FormTemplate,
  type Frequency,
} from "@/lib/types";

function emptyTemplate(): FormTemplate {
  return {
    id: `tpl-${Date.now().toString(36)}`,
    form_name: "",
    reg_number: "FTM/KBS/—",
    revision: "01",
    effective_date: new Date().toISOString().slice(0, 10),
    page_info: "Hal 1 / 1",
    logo_url: null,
    frequency: "daily",
    fields_schema: [],
    notes_footer: "Keterangan: ✓ = Bersih / Sesuai Standar | X = Kotor / Tidak Sesuai.",
    is_active: true,
    created_by: null,
    created_at: new Date().toISOString(),
  };
}

export default function AdminImportFormPage() {
  const { templates, saveTemplate, deleteTemplate, session } = useStore();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [parsed, setParsed] = useState<ParsedForm | null>(null);
  const [draft, setDraft] = useState<FormTemplate | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [showRaw, setShowRaw] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setSuccess("");
    if (!/\.xlsx$/i.test(file.name)) {
      setError("Hanya file .xlsx yang didukung.");
      return;
    }
    try {
      setBusy(true);
      const result = await readExcelFile(file);
      setParsed(result);
      setDraft({
        ...emptyTemplate(),
        form_name: result.form_name,
        reg_number: result.reg_number,
        revision: result.revision,
        effective_date: result.effective_date,
        page_info: result.page_info,
        frequency: result.frequency,
        notes_footer: result.notes_footer,
        fields_schema: result.fields,
      });
    } catch (err) {
      setError(`Gagal membaca file Excel: ${err instanceof Error ? err.message : "format tidak valid"}`);
    } finally {
      setBusy(false);
    }
  };

  const updateField = (index: number, patch: Partial<FieldDefinition>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const fields = [...prev.fields_schema];
      const next = { ...fields[index], ...patch };
      if (patch.type === "checklist" && !next.positiveLabel) {
        next.positiveLabel = "✓ Bersih";
        next.negativeLabel = "X Kotor";
        next.nonCompliantValue = "X";
      }
      if (patch.type === "dropdown" && !next.options?.length) {
        next.options = ["Breakfast", "Lunch", "Dinner"];
      }
      if (patch.type === "number" && !next.validation) {
        next.validation = {};
      }
      fields[index] = next;
      return { ...prev, fields_schema: fields };
    });
  };

  const removeField = (index: number) => {
    setDraft((prev) =>
      prev ? { ...prev, fields_schema: prev.fields_schema.filter((_, i) => i !== index) } : prev
    );
  };

  const addField = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        fields_schema: [
          ...prev.fields_schema,
          {
            id: `fld-${Date.now().toString(36)}`,
            key: `field_${prev.fields_schema.length + 1}`,
            label: "Item Baru",
            type: "checklist",
            required: true,
            positiveLabel: "✓ Bersih",
            negativeLabel: "X Kotor",
            nonCompliantValue: "X",
          },
        ],
      };
    });
  };

  const publish = async () => {
    if (!draft) return;
    if (!draft.form_name.trim()) {
      setError("Nama formulir wajib diisi.");
      return;
    }
    if (draft.fields_schema.length === 0) {
      setError("Minimal harus ada 1 kolom/item pemeriksaan.");
      return;
    }
    setBusy(true);
    try {
      await saveTemplate({ ...draft, created_by: session?.profile.id ?? null });
      setSuccess(`Formulir "${draft.form_name}" berhasil dipublikasikan.`);
      setDraft(null);
      setParsed(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan formulir.");
    } finally {
      setBusy(false);
    }
  };

  const editTemplate = (t: FormTemplate) => {
    setDraft(structuredClone(t));
    setParsed(null);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AppShell
      title="Import Form dari Excel"
      subtitle="Unggah .xlsx → auto-detect header, kolom & footer → sesuaikan skema → publish"
    >
      {error && (
        <div className="neu-inset-sm bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3.5 rounded-xl mb-4 flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}
      {success && (
        <div className="neu-inset-sm bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs p-3.5 rounded-xl mb-4 flex items-center gap-2">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      {/* Step 1: Upload */}
      {!draft && (
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="neu-raised p-8 sm:p-12 text-center cursor-pointer hover:border-kbs-orange transition border-2 border-transparent"
        >
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="neu-icon w-16 h-16 mx-auto flex items-center justify-center text-kbs-orange">
            <UploadCloud size={30} />
          </div>
          <h2 className="text-lg font-extrabold text-ink mt-4">
            {busy ? "Membaca file Excel..." : "Unggah Formulir Excel (.xlsx)"}
          </h2>
          <p className="text-sm text-muted mt-1 max-w-md mx-auto">
            Sistem membaca file langsung di browser (SheetJS) dan mendeteksi Header, Kolom/Item, serta Footer secara otomatis.
          </p>
          <div className="neu-btn-primary inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold mt-5">
            <FileSpreadsheet size={18} /> Pilih File .xlsx
          </div>
          <p className="text-[11px] text-muted mt-3">Contoh: <b>FTM - Area Ruang Buah.xlsx</b></p>
        </div>
      )}

      {/* Step 2: Preview & Editor */}
      {draft && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-ink">Preview & Penyesuaian Skema</h2>
              <p className="text-xs text-muted">
                {parsed
                  ? `Terdeteksi: ${draft.fields_schema.length} kolom · ${parsed.confidence.header ? "Header ✓" : "Header perlu dicek"} · ${parsed.confidence.footer ? "Footer ✓" : "Footer perlu dicek"}`
                  : "Mengedit template yang sudah tersimpan"}
              </p>
            </div>
            <button
              onClick={() => { setDraft(null); setParsed(null); }}
              className="neu-btn px-4 py-2.5 text-xs font-bold"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Metadata */}
            <div className="neu-raised p-5 space-y-4">
              <h3 className="card-title">Header Standar Dokumen</h3>
              <Field label="Nama Formulir">
                <input value={draft.form_name} onChange={(e) => setDraft({ ...draft, form_name: e.target.value })} className={textInput()} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="No. Registrasi / No. Dok">
                  <input value={draft.reg_number} onChange={(e) => setDraft({ ...draft, reg_number: e.target.value })} className={textInput()} />
                </Field>
                <Field label="Revisi">
                  <input value={draft.revision} onChange={(e) => setDraft({ ...draft, revision: e.target.value })} className={textInput()} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Tanggal Efektif">
                  <input type="date" value={draft.effective_date} onChange={(e) => setDraft({ ...draft, effective_date: e.target.value })} className={textInput()} />
                </Field>
                <Field label="Halaman">
                  <input value={draft.page_info} onChange={(e) => setDraft({ ...draft, page_info: e.target.value })} className={textInput()} />
                </Field>
              </div>
              <Field label="Frekuensi Pengisian">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDraft({ ...draft, frequency: f })}
                      className={`neu-btn py-2.5 text-[11px] font-bold ${draft.frequency === f ? "active text-kbs-orange" : ""}`}
                    >
                      {FREQUENCY_LABELS[f]}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Footer — Keterangan Pengisian">
                <textarea
                  value={draft.notes_footer}
                  onChange={(e) => setDraft({ ...draft, notes_footer: e.target.value })}
                  rows={4}
                  className={textInput()}
                />
              </Field>
            </div>

            {/* Rendered header preview */}
            <div className="neu-raised p-5">
              <h3 className="card-title mb-3">Tampilan Header Dokumen</h3>
              <KbsDocumentHeader template={draft} />
              {parsed && (
                <div className="mt-4">
                  <button
                    onClick={() => setShowRaw((v) => !v)}
                    className="neu-btn px-3.5 py-2 text-xs font-bold"
                  >
                    {showRaw ? "Sembunyikan" : "Lihat"} Data Mentah Sheet ({parsed.sheetNames.join(", ")})
                  </button>
                  {showRaw && (
                    <div className="mt-3 overflow-auto max-h-64 border border-slate-200 rounded-xl bg-white">
                      <table className="text-[10px] w-full">
                        <tbody>
                          {parsed.rawPreview.map((r, i) => (
                            <tr key={i}>
                              {r.map((c, j) => (
                                <td key={j} className="border border-slate-200 px-1.5 py-1 whitespace-nowrap">{c}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Fields editor */}
          <div className="neu-raised p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="card-title">Kolom & Item Pemeriksaan ({draft.fields_schema.length})</h3>
                <p className="text-xs text-muted mt-0.5">Atur tipe input, opsi dropdown, dan batas validasi suhu/nilai</p>
              </div>
              <button onClick={addField} className="neu-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5">
                <Plus size={14} /> Tambah Kolom
              </button>
            </div>

            <div className="space-y-3">
              {draft.fields_schema.map((field, idx) => (
                <div key={field.id} className="neu-inset-sm p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <span className="neu-icon w-8 h-8 flex items-center justify-center text-xs font-extrabold text-kbs-orange shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      value={field.label}
                      onChange={(e) => updateField(idx, { label: e.target.value })}
                      className="neu-inset px-3 py-2.5 input-field flex-1 min-w-0"
                      placeholder="Label kolom / item"
                    />
                    <select
                      value={field.type}
                      onChange={(e) => updateField(idx, { type: e.target.value as FieldType })}
                      className="neu-inset px-3 py-2.5 text-xs font-bold text-ink outline-none sm:w-48 min-h-[44px]"
                    >
                      {(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((t) => (
                        <option key={t} value={t}>{FIELD_TYPE_LABELS[t]}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-xs font-bold text-muted cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={(e) => updateField(idx, { required: e.target.checked })}
                        className="accent-kbs-orange w-4 h-4"
                      />
                      Wajib
                    </label>
                    <button onClick={() => removeField(idx)} className="neu-btn p-2.5 text-danger shrink-0" title="Hapus kolom">
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {field.type === "dropdown" && (
                    <div className="mt-3 sm:pl-11">
                      <label className="text-[11px] font-bold text-muted">Opsi (pisahkan dengan koma)</label>
                      <input
                        value={(field.options ?? []).join(", ")}
                        onChange={(e) =>
                          updateField(idx, {
                            options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          })
                        }
                        className="neu-inset px-3 py-2 text-xs input-field mt-1"
                      />
                    </div>
                  )}
                  {field.type === "number" && (
                    <div className="mt-3 sm:pl-11 grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {([
                        ["min", "Batas Min"],
                        ["max", "Batas Max"],
                        ["warnBelow", "Warning <"],
                        ["warnAbove", "Warning >"],
                        ["unit", "Satuan"],
                      ] as const).map(([key, label]) => (
                        <div key={key}>
                          <label className="text-[10px] font-bold text-muted">{label}</label>
                          <input
                            value={key === "unit" ? field.validation?.unit ?? "" : field.validation?.[key] ?? ""}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  [key]: key === "unit" ? e.target.value : e.target.value === "" ? undefined : Number(e.target.value),
                                },
                              })
                            }
                            className="neu-inset px-2.5 py-2 text-xs input-field mt-1"
                            placeholder={key === "unit" ? "°C" : "-"}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {field.type === "checklist" && (
                    <div className="mt-3 sm:pl-11 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-muted">Label Positif</label>
                        <input value={field.positiveLabel ?? ""} onChange={(e) => updateField(idx, { positiveLabel: e.target.value })} className="neu-inset px-2.5 py-2 text-xs input-field mt-1" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-muted">Label Negatif</label>
                        <input value={field.negativeLabel ?? ""} onChange={(e) => updateField(idx, { negativeLabel: e.target.value })} className="neu-inset px-2.5 py-2 text-xs input-field mt-1" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-muted">Nilai Warning</label>
                        <input value={field.nonCompliantValue ?? "X"} onChange={(e) => updateField(idx, { nonCompliantValue: e.target.value })} className="neu-inset px-2.5 py-2 text-xs input-field mt-1" />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => { setDraft(null); setParsed(null); }} className="neu-btn px-5 py-3 text-sm font-bold">Batal</button>
              <button onClick={publish} disabled={busy} className="neu-btn-primary px-7 py-3 text-sm font-bold flex items-center gap-2">
                <Save size={17} /> {busy ? "Menyimpan..." : "Publish Formulir"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Daftar Template */}
      <div className="mt-8">
        <h2 className="card-title mb-3">Template Formulir Tersimpan ({templates.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {templates.map((t) => (
            <div key={t.id} className="neu-raised p-4 flex items-start gap-3">
              <span className="neu-icon p-2.5 text-kbs-orange shrink-0"><FileSpreadsheet size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-ink truncate">{t.form_name}</p>
                <p className="text-[11px] text-muted mt-0.5">
                  {t.reg_number} · Rev {t.revision} · {FREQUENCY_LABELS[t.frequency]} · {t.fields_schema.length} kolom
                </p>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => editTemplate(t)} className="neu-btn p-2" title="Edit"><Pencil size={14} /></button>
                <button
                  onClick={async () => {
                    if (confirm(`Hapus template "${t.form_name}"?`)) await deleteTemplate(t.id);
                  }}
                  className="neu-btn p-2 hover:text-danger"
                  title="Hapus"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
