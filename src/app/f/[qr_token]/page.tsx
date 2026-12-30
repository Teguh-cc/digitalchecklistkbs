"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Send,
  ShieldAlert,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SignaturePad } from "@/components/SignaturePad";
import { KbsDocumentHeader } from "@/components/PrintDocument";
import { EmptyState, textInput } from "@/components/ui";
import { useStore } from "@/lib/store";
import { type FieldDefinition, todayISO } from "@/lib/types";

function ChecklistInput({
  field,
  value,
  onChange,
}: {
  field: FieldDefinition;
  value: string;
  onChange: (v: string) => void;
}) {
  const positive = value === "✓";
  const negative = value === "X";
  return (
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={() => onChange(positive ? "" : "✓")}
        className={`min-h-[52px] font-extrabold text-sm flex items-center justify-center gap-2 transition ${
          positive
            ? "neu-inset bg-emerald-100 text-emerald-700 border-2 border-emerald-400"
            : "neu-btn text-ink"
        }`}
      >
        <CheckCircle2 size={19} />
        {field.positiveLabel ?? "✓ Bersih"}
      </button>
      <button
        type="button"
        onClick={() => onChange(negative ? "" : "X")}
        className={`min-h-[52px] font-extrabold text-sm flex items-center justify-center gap-2 transition ${
          negative
            ? "neu-inset bg-rose-100 text-rose-700 border-2 border-rose-400"
            : "neu-btn text-ink"
        }`}
      >
        <XCircle size={19} />
        {field.negativeLabel ?? "X Kotor"}
      </button>
    </div>
  );
}

export default function FillFormPage() {
  const params = useParams<{ qr_token: string }>();
  const router = useRouter();
  const { ready, session, sites, templates, qrCodes, createSubmission } = useStore();
  const qr = qrCodes.find((q) => q.qr_token === decodeURIComponent(params.qr_token || ""));
  const template = qr ? templates.find((t) => t.id === qr.template_id) : undefined;
  const site = qr ? sites.find((s) => s.id === qr.site_id) : undefined;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (ready && !session) router.replace("/");
  }, [ready, session, router]);

  const allowed = useMemo(() => {
    if (!session || !qr) return false;
    if (session.profile.role === "admin") return true;
    return session.siteIds.includes(qr.site_id);
  }, [session, qr]);

  const missingRequired = useMemo(() => {
    if (!template) return [];
    return template.fields_schema.filter(
      (f) => f.required && !String(answers[f.key] ?? "").trim()
    );
  }, [template, answers]);

  const numberWarnings = useMemo(() => {
    if (!template) return [];
    const list: string[] = [];
    for (const f of template.fields_schema) {
      if (f.type !== "number" || answers[f.key] === undefined || answers[f.key] === "") continue;
      const num = Number(answers[f.key]);
      if (Number.isNaN(num)) continue;
      const v = f.validation;
      if (v?.warnBelow !== undefined && num < v.warnBelow)
        list.push(`${f.label}: ${num}${v.unit ?? ""} < standar ${v.warnBelow}${v.unit ?? ""}`);
      if (v?.warnAbove !== undefined && num > v.warnAbove)
        list.push(`${f.label}: ${num}${v.unit ?? ""} > standar ${v.warnAbove}${v.unit ?? ""}`);
    }
    return list;
  }, [template, answers]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!qr || !template || !session) return;
    setError("");
    if (missingRequired.length > 0) {
      setError(`Lengkapi kolom wajib: ${missingRequired.map((f) => f.label).join(", ")}`);
      return;
    }
    if (!signature) {
      setError("Tanda tangan digital wajib diisi sebelum Submit Data.");
      return;
    }
    setSubmitting(true);
    try {
      await createSubmission({
        qr_id: qr.id,
        template_id: template.id,
        site_id: qr.site_id,
        submitted_by: session.profile.id,
        period_date: todayISO(),
        answers_json: answers,
        user_signature: signature,
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim data. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready || !session) return null;

  return (
    <AppShell
      title={template ? template.form_name : "Formulir Digital"}
      subtitle={qr ? `Area: ${qr.area_label} · ${site?.site_name ?? ""}` : undefined}
    >
      <Link href="/user" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink mb-4">
        <ArrowLeft size={15} /> Kembali ke Beranda
      </Link>

      {!qr || !template ? (
        <EmptyState
          title="QR Code tidak ditemukan"
          description="Kode QR tidak terdaftar atau sudah dinonaktifkan. Silakan scan ulang."
          icon={<ShieldAlert size={24} />}
        />
      ) : !allowed ? (
        <div className="neu-raised p-8 text-center">
          <div className="neu-icon w-16 h-16 mx-auto flex items-center justify-center text-danger">
            <ShieldAlert size={30} />
          </div>
          <h2 className="text-lg font-extrabold text-ink mt-4">Anda tidak terdaftar di site ini</h2>
          <p className="text-sm text-muted mt-1">
            QR ini milik <b>{site?.site_name}</b>, sedangkan akun Anda terikat pada site lain.
          </p>
          <Link href="/user" className="neu-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-bold mt-5">
            Kembali ke Beranda
          </Link>
        </div>
      ) : submitted ? (
        <div className="neu-raised p-8 text-center">
          <div className="neu-icon w-16 h-16 mx-auto flex items-center justify-center text-emerald-600">
            <CheckCircle2 size={34} />
          </div>
          <h2 className="text-xl font-extrabold text-ink mt-4">Data Berhasil Dikirim!</h2>
          <p className="text-sm text-muted mt-1">
            Formulir <b>{template.form_name}</b> telah masuk antrean verifikasi Supervisor.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link href="/user" className="neu-btn-primary px-6 py-3 text-sm font-bold flex items-center gap-2">
              <Check size={17} /> Selesai
            </Link>
            <Link href="/user/history" className="neu-btn px-6 py-3 text-sm font-bold">
              Lihat Riwayat
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-bold text-rose-700 flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" /> {error}
            </div>
          )}
          {numberWarnings.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
              <p className="font-extrabold flex items-center gap-1.5"><AlertTriangle size={15} /> Perhatian: Nilai di luar standar</p>
              <ul className="list-disc ml-5 mt-1">{numberWarnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            </div>
          )}

          <KbsDocumentHeader template={template} site={site} subtitle={`Area: ${qr.area_label}`} />

          {/* Dynamic Fields */}
          <div className="neu-raised p-5 space-y-5">
            <h3 className="card-title">Isian Pemeriksaan</h3>
            {template.fields_schema.map((field) => {
              const value = answers[field.key] ?? "";
              return (
                <div key={field.id}>
                  <label className="label">
                    {field.label}
                    {field.required && <span className="text-danger ml-1">*</span>}
                    {field.type === "number" && field.validation?.unit && (
                      <span className="text-muted font-normal ml-1">({field.validation.unit})</span>
                    )}
                  </label>

                  {field.type === "checklist" && (
                    <ChecklistInput
                      field={field}
                      value={value}
                      onChange={(v) => setAnswers((prev) => ({ ...prev, [field.key]: v }))}
                    />
                  )}
                  {field.type === "number" && (
                    <div className="neu-inset flex items-center px-4">
                      <input
                        type="number"
                        step="any"
                        min={field.validation?.min}
                        max={field.validation?.max}
                        value={value}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        placeholder="0"
                        className="input-field py-3.5 text-lg font-bold min-h-[52px]"
                      />
                      {field.validation?.unit && (
                        <span className="text-sm font-bold text-muted ml-2">{field.validation.unit}</span>
                      )}
                    </div>
                  )}
                  {field.type === "dropdown" && (
                    <select
                      value={value}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className={textInput("min-h-[52px] font-semibold")}
                    >
                      <option value="">-- Pilih --</option>
                      {(field.options ?? []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  )}
                  {field.type === "time" && (
                    <input
                      type="time"
                      value={value}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className={textInput("min-h-[52px] font-semibold")}
                    />
                  )}
                  {field.type === "date" && (
                    <input
                      type="date"
                      value={value}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className={textInput("min-h-[52px] font-semibold")}
                    />
                  )}
                  {field.type === "text" && (
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className={textInput("min-h-[52px]")}
                      placeholder="Tulis jawaban..."
                    />
                  )}
                  {field.type === "textarea" && (
                    <textarea
                      value={value}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      rows={3}
                      className={textInput()}
                      placeholder="Catatan / tindakan korektif..."
                    />
                  )}
                  {field.validation && (field.validation.min !== undefined || field.validation.max !== undefined) && (
                    <p className="text-[11px] text-muted mt-1">
                      Batas validasi: {field.validation.min ?? "−"}
                      {field.validation.unit ?? ""} s/d {field.validation.max ?? "∞"}
                      {field.validation.unit ?? ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Signature */}
          <div className="neu-raised p-5">
            <SignaturePad
              value={signature}
              onChange={setSignature}
              label="Tanda Tangan Digital Petugas"
              height={160}
            />
          </div>

          {/* Footer Notes */}
          <div className="neu-inset-sm p-4 text-[11px] text-muted whitespace-pre-line">
            <b className="text-ink">Keterangan Pengisian:</b>
            {"\n"}{template.notes_footer}
          </div>

          <button
            type="submit"
            disabled={submitting || !signature || missingRequired.length > 0}
            className="neu-btn-primary w-full py-4 font-extrabold text-base flex items-center justify-center gap-2 min-h-[56px]"
          >
            <Send size={19} />
            {submitting ? "Mengirim Data..." : "Submit Data"}
          </button>
          {missingRequired.length > 0 && (
            <p className="text-center text-[11px] text-muted">
              Lengkapi {missingRequired.length} kolom wajib dan tanda tangan untuk mengaktifkan tombol Submit
            </p>
          )}
        </form>
      )}
    </AppShell>
  );
}
