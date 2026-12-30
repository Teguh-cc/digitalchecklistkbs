"use client";

import { useState } from "react";
import { History, Eye, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Modal, StatusBadge, textInput } from "@/components/ui";
import { KbsDocumentHeader, KbsSignatureRow } from "@/components/PrintDocument";
import { useStore, profileById } from "@/lib/store";
import { formatDate, formatDateTime, type FormSubmission } from "@/lib/types";

export default function UserHistoryPage() {
  const { session, sites, profiles, templates, qrCodes, submissions } = useStore();
  const [detail, setDetail] = useState<FormSubmission | null>(null);

  const mine = submissions
    .filter((s) => s.submitted_by === session?.profile.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <AppShell title="Riwayat Pengisian" subtitle="Semua formulir yang pernah Anda isi beserta status verifikasi SPV">
      {mine.length === 0 ? (
        <EmptyState title="Belum ada riwayat" description="Mulai dengan menekan tombol Scan QR Code di beranda." icon={<History size={24} />} />
      ) : (
        <div className="space-y-3">
          {mine.map((s) => {
            const tpl = templates.find((t) => t.id === s.template_id);
            return (
              <div key={s.id} className="neu-raised p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-ink truncate">{tpl?.form_name}</p>
                  <p className="text-[11px] text-muted mt-0.5">
                    {sites.find((x) => x.id === s.site_id)?.site_name} · {qrCodes.find((q) => q.id === s.qr_id)?.area_label} · {formatDateTime(s.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  <button onClick={() => setDetail(s)} className="neu-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5">
                    <Eye size={14} /> Detail
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Detail Pengisian" wide>
        {detail && (() => {
          const tpl = templates.find((t) => t.id === detail.template_id);
          if (!tpl) return null;
          return (
            <div className="space-y-4">
              <KbsDocumentHeader
                template={tpl}
                site={sites.find((s) => s.id === detail.site_id)}
                subtitle={`Tanggal: ${formatDate(detail.period_date)}`}
              />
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
                <div className="neu-inset-sm p-3 text-xs"><b>Catatan SPV:</b> {detail.spv_notes}</div>
              )}
              <KbsSignatureRow
                user={profileById(profiles, detail.submitted_by)}
                userSignature={detail.user_signature}
                spv={profileById(profiles, detail.spv_id)}
                spvSignature={detail.spv_signature}
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => window.print()} className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5">
                  <Printer size={14} /> Cetak
                </button>
                <button onClick={() => setDetail(null)} className="neu-btn-primary px-5 py-2.5 text-xs font-bold">
                  Tutup
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </AppShell>
  );
}
