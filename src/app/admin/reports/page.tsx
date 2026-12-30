"use client";

import { useEffect, useMemo, useState } from "react";
import { Filter, Printer, Eye, FileText, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Modal, StatusBadge, textInput } from "@/components/ui";
import { PrintReport, KbsDocumentHeader, KbsSignatureRow } from "@/components/PrintDocument";
import { useStore, profileById, siteCodeById } from "@/lib/store";
import {
  formatDate,
  formatDateTime,
  getSubmissionWarnings,
  type FormSubmission,
} from "@/lib/types";

export default function AdminReportsPage() {
  const { sites, profiles, templates, qrCodes, submissions } = useStore();
  const [siteId, setSiteId] = useState("all");
  const [templateId, setTemplateId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("all");
  const [showReport, setShowReport] = useState(false);
  const [detail, setDetail] = useState<FormSubmission | null>(null);
  const [singlePrint, setSinglePrint] = useState<FormSubmission | null>(null);

  useEffect(() => {
    if (singlePrint) {
      const t = setTimeout(() => window.print(), 250);
      return () => clearTimeout(t);
    }
  }, [singlePrint]);

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      if (siteId !== "all" && s.site_id !== siteId) return false;
      if (templateId !== "all" && s.template_id !== templateId) return false;
      if (from && s.period_date < from) return false;
      if (to && s.period_date > to) return false;
      if (status !== "all" && s.status !== status) return false;
      return true;
    });
  }, [submissions, siteId, templateId, from, to, status]);

  const selectedTemplate = templates.find((t) => t.id === templateId);
  const selectedSite = sites.find((s) => s.id === siteId);
  const periodLabel = `${from ? formatDate(from) : "Awal"} s/d ${to ? formatDate(to) : "Hari ini"}`;

  // Laporan cetak dikelompokkan per template
  const reportGroups = useMemo(() => {
    const map = new Map<string, FormSubmission[]>();
    for (const s of filtered) {
      const arr = map.get(s.template_id) ?? [];
      arr.push(s);
      map.set(s.template_id, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <AppShell title="Laporan & Arsip" subtitle="Filter berdasarkan Site, Formulir, dan Periode lalu cetak sesuai standar dokumen KBS">
      <div className={singlePrint ? "no-print" : ""}>
      {/* Filter */}
      <div className="neu-raised p-5 no-print">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={17} className="text-kbs-orange" />
          <h2 className="card-title">Filter Laporan</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="text-[11px] font-bold text-muted block mb-1.5">Site</label>
            <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={textInput("text-xs")}>
              <option value="all">Semua Site</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.site_code} — {s.site_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted block mb-1.5">Formulir</label>
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={textInput("text-xs")}>
              <option value="all">Semua Formulir</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.form_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted block mb-1.5">Dari Tanggal</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={textInput("text-xs")} />
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted block mb-1.5">Sampai Tanggal</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={textInput("text-xs")} />
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted block mb-1.5">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={textInput("text-xs")}>
              <option value="all">Semua Status</option>
              <option value="submitted">Menunggu Verifikasi</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Perlu Revisi</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap justify-between items-center gap-3 mt-4">
          <p className="text-xs text-muted">
            Ditemukan <b className="text-ink">{filtered.length}</b> isian
          </p>
          <button
            onClick={() => setShowReport((v) => !v)}
            className="neu-btn-primary px-5 py-3 text-sm font-bold flex items-center gap-2"
          >
            <FileText size={17} />
            {showReport ? "Sembunyikan Laporan" : "Tampilkan Laporan / Cetak PDF"}
          </button>
        </div>
      </div>

      {/* Report Print View */}
      {showReport && (
        <div className="mt-6 space-y-6">
          {reportGroups.length === 0 ? (
            <EmptyState title="Tidak ada data untuk dicetak" description="Ubah filter untuk menampilkan laporan." />
          ) : (
            reportGroups.map(([tplId, rows], idx) => {
              const tpl = templates.find((t) => t.id === tplId);
              const site = rows[0] ? sites.find((s) => s.id === rows[0].site_id) : selectedSite;
              if (!tpl) return null;
              return (
                <div key={tplId} className={idx > 0 ? "page-break" : ""}>
                  <div className="flex justify-end mb-2 no-print">
                    <button onClick={() => window.print()} className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-2">
                      <Printer size={15} /> Cetak / Simpan PDF (A4 Landscape)
                    </button>
                  </div>
                  <PrintReport
                    template={tpl}
                    site={site ?? selectedSite}
                    submissions={rows}
                    profiles={profiles}
                    qrCodes={qrCodes}
                    periodLabel={periodLabel}
                  />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Daftar Isian */}
      <div className="mt-6 no-print">
        <h2 className="card-title mb-3">Daftar Isian ({filtered.length})</h2>
        {filtered.length === 0 ? (
          <EmptyState title="Belum ada isian" description="Coba ubah kata kunci filter." />
        ) : (
          <div className="space-y-2.5">
            {filtered.map((s) => {
              const tpl = templates.find((t) => t.id === s.template_id);
              const warns = tpl ? getSubmissionWarnings(tpl, s.answers_json) : [];
              const qr = qrCodes.find((q) => q.id === s.qr_id);
              return (
                <div key={s.id} className="neu-raised p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-ink truncate">
                      {tpl?.form_name ?? "Formulir"}
                      {warns.length > 0 && (
                        <span className="ml-2 badge badge-danger"><AlertTriangle size={11} /> {warns.length} Warning</span>
                      )}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {siteCodeById(sites, s.site_id)} · {qr?.area_label} · {profileById(profiles, s.submitted_by)?.full_name} · {formatDateTime(s.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                  <button onClick={() => setDetail(s)} className="neu-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5">
                    <Eye size={14} /> Detail
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Detail Isian Formulir" wide>
        {detail && (() => {
          const tpl = templates.find((t) => t.id === detail.template_id);
          if (!tpl) return null;
          const warns = getSubmissionWarnings(tpl, detail.answers_json);
          const site = sites.find((s) => s.id === detail.site_id);
          return (
            <div className="space-y-4">
              <KbsDocumentHeader template={tpl} site={site} subtitle={`Tanggal: ${formatDate(detail.period_date)}`} />
              {warns.length > 0 && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  <p className="font-bold flex items-center gap-1.5"><AlertTriangle size={14} /> Peringatan Standar</p>
                  <ul className="list-disc ml-5 mt-1">{warns.map((w, i) => <li key={i}>{w}</li>)}</ul>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {tpl.fields_schema.map((f) => (
                  <div key={f.id} className="neu-inset-sm p-3">
                    <p className="text-[11px] text-muted font-semibold">{f.label}</p>
                    <p className="text-sm font-extrabold text-ink mt-1">
                      {detail.answers_json[f.key] === "" || detail.answers_json[f.key] == null
                        ? "-"
                        : `${detail.answers_json[f.key]}${f.type === "number" && f.validation?.unit ? ` ${f.validation.unit}` : ""}`}
                    </p>
                  </div>
                ))}
              </div>
              {detail.spv_notes && (
                <div className="neu-inset-sm p-3 text-xs">
                  <span className="font-bold">Catatan SPV:</span> {detail.spv_notes}
                </div>
              )}
              <KbsSignatureRow
                user={profileById(profiles, detail.submitted_by)}
                userSignature={detail.user_signature}
                spv={profileById(profiles, detail.spv_id)}
                spvSignature={detail.spv_signature}
              />
              <div className="flex justify-end gap-2 no-print">
                <button
                  onClick={() => {
                    setDetail(null);
                    setSinglePrint(detail);
                  }}
                  className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5"
                >
                  <Printer size={14} /> Cetak Lembar Ini
                </button>
                <button onClick={() => setDetail(null)} className="neu-btn-primary px-5 py-2.5 text-xs font-bold">
                  Tutup
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
      </div>

      {singlePrint && (
        <div className="print-only">
          <PrintReport
            template={templates.find((t) => t.id === singlePrint.template_id)!}
            site={sites.find((s) => s.id === singlePrint.site_id)}
            submissions={[singlePrint]}
            profiles={profiles}
            qrCodes={qrCodes}
            periodLabel={formatDate(singlePrint.period_date)}
          />
          <button
            onClick={() => setSinglePrint(null)}
            className="neu-btn mt-4 px-4 py-2 text-xs font-bold no-print"
          >
            Kembali ke Laporan
          </button>
        </div>
      )}
    </AppShell>
  );
}
