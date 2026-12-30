"use client";

import type {
  FormQrCode,
  FormSubmission,
  FormTemplate,
  Profile,
  Site,
} from "@/lib/types";
import { formatDate, formatDateTime, getSubmissionWarnings } from "@/lib/types";
import { KbsLogo } from "./KbsLogo";

export function KbsDocumentHeader({
  template,
  site,
  subtitle,
}: {
  template: FormTemplate;
  site?: Site | null;
  subtitle?: string;
}) {
  return (
    <div className="print-flat border-2 border-ink rounded-xl p-3 sm:p-4 bg-white text-ink">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0">
          <KbsLogo size={64} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-muted">
            KBS — Kulina Bhakti Sejahtera
          </p>
          <h2 className="text-base sm:text-xl font-extrabold leading-tight mt-0.5">
            {template.form_name}
          </h2>
          {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
        </div>
        <div className="text-right text-[10px] sm:text-xs leading-relaxed shrink-0 border-l border-slate-300 pl-3">
          <p><span className="text-muted">No. Dok:</span> <b>{template.reg_number}</b></p>
          <p><span className="text-muted">Revisi:</span> <b>{template.revision}</b></p>
          <p><span className="text-muted">Tgl Efektif:</span> <b>{formatDate(template.effective_date)}</b></p>
          <p><span className="text-muted">Halaman:</span> <b>{template.page_info}</b></p>
        </div>
      </div>
      {site && (
        <div className="mt-2 pt-2 border-t border-slate-300 flex justify-between text-[11px]">
          <span><span className="text-muted">Site:</span> <b>{site.site_code} — {site.site_name}</b></span>
          <span><span className="text-muted">Frekuensi:</span> <b>{template.frequency.toUpperCase()}</b></span>
        </div>
      )}
    </div>
  );
}

export function KbsSignatureRow({
  user,
  userSignature,
  spv,
  spvSignature,
}: {
  user?: Profile | null;
  userSignature?: string | null;
  spv?: Profile | null;
  spvSignature?: string | null;
}) {
  return (
    <div className="print-flat grid grid-cols-2 gap-6 bg-white border-2 border-t-0 border-ink rounded-b-xl p-4 text-ink">
      <div>
        <p className="text-xs font-bold">Petugas / User</p>
        <div className="h-16 flex items-end mt-2">
          {userSignature ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={userSignature} alt="Tanda tangan user" className="max-h-14 max-w-[180px] object-contain" />
          ) : (
            <span className="text-xs text-muted italic">Belum ditandatangani</span>
          )}
        </div>
        <div className="border-t border-ink mt-1 pt-1 text-xs">
          <b>{user?.full_name ?? "-"}</b>
        </div>
      </div>
      <div>
        <p className="text-xs font-bold">Supervisor (SPV)</p>
        <div className="h-16 flex items-end mt-2">
          {spvSignature ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={spvSignature} alt="Tanda tangan SPV" className="max-h-14 max-w-[180px] object-contain" />
          ) : (
            <span className="text-xs text-muted italic">Belum diverifikasi</span>
          )}
        </div>
        <div className="border-t border-ink mt-1 pt-1 text-xs">
          <b>{spv?.full_name ?? "-"}</b>
        </div>
      </div>
    </div>
  );
}

export function PrintReport({
  template,
  site,
  submissions,
  profiles,
  qrCodes,
  periodLabel,
}: {
  template: FormTemplate;
  site?: Site | null;
  submissions: FormSubmission[];
  profiles: Profile[];
  qrCodes: FormQrCode[];
  periodLabel?: string;
}) {
  const fields = template.fields_schema;
  const profileById = (id: string | null) => profiles.find((p) => p.id === id);
  const qrById = (id: string) => qrCodes.find((q) => q.id === id);

  return (
    <div className="print-container bg-white p-3 sm:p-5 rounded-2xl space-y-4">
      <KbsDocumentHeader
        template={template}
        site={site}
        subtitle={periodLabel ? `Periode: ${periodLabel}` : "Laporan Rekapitulasi Isian"}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-[11px] border-collapse bg-white">
          <thead>
            <tr className="bg-slate-100 text-ink">
              <th className="border border-slate-400 px-2 py-1.5 text-left">Tanggal</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Area</th>
              {fields.map((f) => (
                <th key={f.id} className="border border-slate-400 px-2 py-1.5 text-left whitespace-nowrap">
                  {f.label}
                </th>
              ))}
              <th className="border border-slate-400 px-2 py-1.5 text-left">Petugas</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {submissions.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 4} className="border border-slate-400 px-2 py-6 text-center text-muted">
                  Tidak ada data pada periode ini.
                </td>
              </tr>
            ) : (
              submissions.map((s) => {
                const warns = getSubmissionWarnings(template, s.answers_json);
                return (
                  <tr key={s.id} className={warns.length ? "bg-rose-50" : ""}>
                    <td className="border border-slate-400 px-2 py-1 whitespace-nowrap">{formatDate(s.period_date)}</td>
                    <td className="border border-slate-400 px-2 py-1 whitespace-nowrap">{qrById(s.qr_id)?.area_label ?? "-"}</td>
                    {fields.map((f) => {
                      const v = s.answers_json[f.key];
                      const isBad =
                        (f.type === "checklist" &&
                          String(v ?? "").toUpperCase() === (f.nonCompliantValue ?? "X").toUpperCase()) ||
                        (f.type === "number" &&
                          v !== "" &&
                          v != null &&
                          ((f.validation?.warnBelow !== undefined && Number(v) < f.validation.warnBelow) ||
                            (f.validation?.warnAbove !== undefined && Number(v) > f.validation.warnAbove)));
                      return (
                        <td
                          key={f.id}
                          className={`border border-slate-400 px-2 py-1 ${isBad ? "text-rose-700 font-bold" : ""}`}
                        >
                          {v === null || v === undefined || v === "" ? "-" : String(v)}
                          {f.type === "number" && f.validation?.unit && v !== "" && v != null ? ` ${f.validation.unit}` : ""}
                        </td>
                      );
                    })}
                    <td className="border border-slate-400 px-2 py-1 whitespace-nowrap">{profileById(s.submitted_by)?.full_name ?? "-"}</td>
                    <td className="border border-slate-400 px-2 py-1 whitespace-nowrap">
                      {s.status === "approved" ? "Approved" : s.status === "rejected" ? "Rejected" : "Pending"}
                      {warns.length > 0 && <span className="text-rose-700 font-bold"> ⚠</span>}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="print-flat bg-white border border-slate-300 rounded-lg p-3 text-[11px] whitespace-pre-line text-ink">
        <b>Keterangan Pengisian:</b>
        {"\n"}
        {template.notes_footer}
      </div>

      {submissions.length === 1 && (
        <KbsSignatureRow
          user={profileById(submissions[0].submitted_by)}
          userSignature={submissions[0].user_signature}
          spv={profileById(submissions[0].spv_id)}
          spvSignature={submissions[0].spv_signature}
        />
      )}

      {submissions.length > 1 && (
        <div className="print-flat grid grid-cols-2 gap-6 bg-white border border-slate-300 rounded-lg p-3 text-[11px] text-ink">
          <div>
            <b>Dibuat oleh (User):</b>
            <div className="h-12 flex items-end">
              {submissions.find((s) => s.user_signature)?.user_signature && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={submissions.find((s) => s.user_signature)!.user_signature ?? undefined}
                  alt="Tanda tangan user"
                  className="max-h-11 max-w-[160px] object-contain"
                />
              )}
            </div>
            <div className="border-t border-ink pt-1">
              {profileById(submissions[0].submitted_by)?.full_name ?? "-"} — {formatDateTime(submissions[0].created_at)}
            </div>
          </div>
          <div>
            <b>Diverifikasi oleh (SPV):</b>
            <div className="h-12 flex items-end">
              {submissions.find((s) => s.spv_signature)?.spv_signature && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={submissions.find((s) => s.spv_signature)!.spv_signature ?? undefined}
                  alt="Tanda tangan SPV"
                  className="max-h-11 max-w-[160px] object-contain"
                />
              )}
            </div>
            <div className="border-t border-ink pt-1">
              {profileById(submissions.find((s) => s.spv_id)?.spv_id ?? null)?.full_name ?? "-"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
