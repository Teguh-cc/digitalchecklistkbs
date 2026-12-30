"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, CheckCircle2, XCircle, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, StatusBadge, textInput } from "@/components/ui";
import { SignaturePad } from "@/components/SignaturePad";
import { KbsDocumentHeader, KbsSignatureRow } from "@/components/PrintDocument";
import { useStore, profileById } from "@/lib/store";
import { formatDate, formatDateTime, getSubmissionWarnings } from "@/lib/types";

export default function SpvVerifyDetailPage() {
  const params = useParams<{ submission_id: string }>();
  const router = useRouter();
  const { session, sites, profiles, templates, qrCodes, submissions, verifySubmission } = useStore();
  const [signature, setSignature] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [printMode, setPrintMode] = useState(false);

  const sub = submissions.find((s) => s.id === params.submission_id);
  const tpl = sub ? templates.find((t) => t.id === sub.template_id) : undefined;
  const site = sub ? sites.find((s) => s.id === sub.site_id) : undefined;
  const warnings = sub && tpl ? getSubmissionWarnings(tpl, sub.answers_json) : [];
  const allowed = sub && session ? session.siteIds.includes(sub.site_id) : false;

  useEffect(() => {
    if (sub?.spv_notes) setNotes(sub.spv_notes);
    if (sub?.spv_signature) setSignature(sub.spv_signature);
  }, [sub?.id, sub?.spv_notes, sub?.spv_signature]);

  const handleVerify = async (status: "approved" | "rejected") => {
    setError("");
    if (!signature) {
      setError("Tanda tangan digital SPV wajib diisi sebelum memverifikasi.");
      return;
    }
    if (status === "rejected" && !notes.trim()) {
      setError("Catatan revisi wajib diisi saat menolak (Reject).");
      return;
    }
    if (warnings.length > 0 && status === "approved" && !notes.trim()) {
      setError("Ada nilai di luar standar. Berikan catatan tindakan korektif sebelum Approve.");
      return;
    }
    setSaving(true);
    try {
      await verifySubmission(sub!.id, status, signature, notes.trim());
      setDone(true);
      setTimeout(() => router.push("/spv/verify"), 1200);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Verifikasi Isian"
      subtitle="Periksa kesesuaian standar dan bubuhkan tanda tangan digital SPV"
    >
      <div className={printMode ? "no-print" : ""}>
        <Link href="/spv/verify" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink mb-4">
          <ArrowLeft size={15} /> Kembali ke Antrean
        </Link>

        {!sub || !tpl || !allowed ? (
          <EmptyState title="Data tidak ditemukan" description="Isian tidak tersedia atau di luar akses site Anda." />
        ) : (
          <div className="space-y-5">
            {done && (
              <div className="neu-inset-sm bg-emerald-50 border border-emerald-200 text-emerald-700 p-3.5 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 size={16} /> Verifikasi berhasil disimpan. Mengalihkan...
              </div>
            )}
            {error && (
              <div className="neu-inset-sm bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertTriangle size={16} /> {error}
              </div>
            )}

            <KbsDocumentHeader template={tpl} site={site} subtitle={`Tanggal Isian: ${formatDate(sub.period_date)} · ${qrCodes.find((q) => q.id === sub.qr_id)?.area_label ?? ""}`} />

            {warnings.length > 0 && (
              <div className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 text-rose-800">
                <p className="text-sm font-extrabold flex items-center gap-2">
                  <AlertTriangle size={18} /> Peringatan: {warnings.length} Nilai di Luar Standar
                </p>
                <ul className="list-disc ml-5 mt-2 text-xs space-y-1">
                  {warnings.map((w, i) => <li key={i} className="font-semibold">{w}</li>)}
                </ul>
              </div>
            )}

            {/* Detail Values */}
            <div className="neu-raised p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="card-title">Detail Isian Petugas</h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">{profileById(profiles, sub.submitted_by)?.full_name} · {formatDateTime(sub.created_at)}</span>
                  <StatusBadge status={sub.status} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tpl.fields_schema.map((f) => {
                  const value = sub.answers_json[f.key];
                  const isBad =
                    (f.type === "checklist" && String(value ?? "").toUpperCase() === (f.nonCompliantValue ?? "X").toUpperCase()) ||
                    (f.type === "number" && value != null && value !== "" && (
                      (f.validation?.warnBelow !== undefined && Number(value) < f.validation.warnBelow) ||
                      (f.validation?.warnAbove !== undefined && Number(value) > f.validation.warnAbove) ||
                      (f.validation?.min !== undefined && Number(value) < f.validation.min) ||
                      (f.validation?.max !== undefined && Number(value) > f.validation.max)
                    ));
                  return (
                    <div
                      key={f.id}
                      className={`p-3.5 rounded-xl border ${
                        isBad ? "bg-rose-50 border-rose-300" : "neu-inset-sm border-transparent"
                      }`}
                    >
                      <p className={`text-[11px] font-bold ${isBad ? "text-rose-700" : "text-muted"}`}>
                        {f.label}
                      </p>
                      <p className={`text-base font-extrabold mt-1 ${isBad ? "text-rose-700" : "text-ink"}`}>
                        {value === "" || value == null ? "-" : String(value)}
                        {f.type === "number" && f.validation?.unit && value != null && value !== "" ? ` ${f.validation.unit}` : ""}
                        {isBad && <span className="ml-2 badge badge-danger"><AlertTriangle size={11} /> Warning</span>}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200">
                <p className="text-xs font-bold text-muted mb-2">Tanda Tangan Petugas</p>
                {sub.user_signature ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={sub.user_signature} alt="Tanda tangan user" className="h-16 max-w-[220px] object-contain" />
                ) : (
                  <span className="text-xs text-muted italic">Tidak ada</span>
                )}
              </div>
            </div>

            {/* Verifikasi Form */}
            {sub.status === "submitted" ? (
              <div className="neu-raised p-5 space-y-4">
                <h2 className="card-title">Tanda Tangan & Keputusan SPV</h2>
                <SignaturePad value={signature} onChange={setSignature} label="Tanda Tangan Digital SPV" />
                <div>
                  <label className="label">Catatan Verifikasi {warnings.length > 0 ? "(wajib jika ada warning / reject)" : "(opsional)"}</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className={textInput()}
                    placeholder="Tuliskan catatan tindakan korektif atau alasan revisi..."
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => handleVerify("approved")}
                    disabled={saving}
                    className="neu-btn-primary flex-1 py-3.5 font-extrabold text-sm flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={18} /> {saving ? "Menyimpan..." : "Approve"}
                  </button>
                  <button
                    onClick={() => handleVerify("rejected")}
                    disabled={saving}
                    className="neu-btn flex-1 py-3.5 font-extrabold text-sm text-danger flex items-center justify-center gap-2"
                  >
                    <XCircle size={18} /> Reject / Minta Revisi
                  </button>
                </div>
              </div>
            ) : (
              <div className="neu-raised p-5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="card-title">Hasil Verifikasi</h2>
                  <StatusBadge status={sub.status} />
                </div>
                <p className="text-xs text-muted">Diverifikasi pada {formatDateTime(sub.spv_verified_at)} oleh {profileById(profiles, sub.spv_id)?.full_name}</p>
                {sub.spv_notes && <div className="neu-inset-sm p-3 text-xs mt-3"><b>Catatan:</b> {sub.spv_notes}</div>}
                <div className="mt-3">
                  <p className="text-xs font-bold text-muted mb-2">Tanda Tangan SPV</p>
                  {sub.spv_signature && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sub.spv_signature} alt="Tanda tangan SPV" className="h-16 max-w-[220px] object-contain" />
                  )}
                </div>
                <button
                  onClick={() => { setPrintMode(true); setTimeout(() => window.print(), 200); }}
                  className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-2 mt-4"
                >
                  <Printer size={15} /> Cetak Laporan
                </button>
              </div>
            )}

            <div className="flex justify-center no-print">
              <button
                onClick={() => { setPrintMode(true); setTimeout(() => window.print(), 200); }}
                className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-2"
              >
                <Printer size={15} /> Tampilkan / Cetak Format KBS
              </button>
            </div>
          </div>
        )}
      </div>

      {printMode && sub && tpl && (
        <div className="print-only">
          <div className="bg-white p-4 rounded-xl space-y-4">
            <KbsDocumentHeader template={tpl} site={site} subtitle={`Tanggal: ${formatDate(sub.period_date)}`} />
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  {tpl.fields_schema.map((f) => <th key={f.id} className="border border-slate-400 p-1.5 text-left">{f.label}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {tpl.fields_schema.map((f) => (
                    <td key={f.id} className="border border-slate-400 p-1.5">
                      {sub.answers_json[f.key] ?? "-"}
                      {f.type === "number" && f.validation?.unit ? ` ${f.validation.unit}` : ""}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            <div className="border border-slate-300 p-3 text-[11px] whitespace-pre-line">
              <b>Keterangan Pengisian:</b>{"\n"}{tpl.notes_footer}
            </div>
            <KbsSignatureRow
              user={profileById(profiles, sub.submitted_by)}
              userSignature={sub.user_signature}
              spv={profileById(profiles, sub.spv_id)}
              spvSignature={sub.spv_signature ?? signature}
            />
          </div>
          <button onClick={() => setPrintMode(false)} className="neu-btn mt-4 px-4 py-2 text-xs font-bold no-print">
            Kembali
          </button>
        </div>
      )}
    </AppShell>
  );
}
