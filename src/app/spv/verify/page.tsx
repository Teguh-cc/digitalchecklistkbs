"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, ClipboardCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, StatusBadge, textInput } from "@/components/ui";
import { useStore, profileById } from "@/lib/store";
import { formatDateTime, getSubmissionWarnings } from "@/lib/types";

export default function SpvVerifyListPage() {
  const { session, sites, profiles, templates, submissions } = useStore();
  const [status, setStatus] = useState("submitted");
  const [query, setQuery] = useState("");

  const allowed = useMemo(
    () => submissions.filter((s) => (session?.siteIds ?? []).includes(s.site_id)),
    [submissions, session]
  );

  const filtered = allowed.filter((s) => {
    if (status !== "all" && s.status !== status) return false;
    if (query) {
      const tpl = templates.find((t) => t.id === s.template_id);
      const user = profileById(profiles, s.submitted_by);
      const hay = `${tpl?.form_name ?? ""} ${user?.full_name ?? ""} ${s.period_date}`.toLowerCase();
      if (!hay.includes(query.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <AppShell title="Antrean Verifikasi" subtitle="Periksa isian User, tangani peringatan standar, lalu Approve / Reject dengan tanda tangan SPV">
      <div className="neu-raised p-4 mb-5 flex flex-col sm:flex-row gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama form / petugas / tanggal..."
          className={textInput("flex-1")}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={textInput("sm:w-52 text-sm")}>
          <option value="submitted">Menunggu Verifikasi</option>
          <option value="approved">Disetujui</option>
          <option value="rejected">Perlu Revisi</option>
          <option value="all">Semua Status</option>
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((s) => {
          const tpl = templates.find((t) => t.id === s.template_id);
          const warns = tpl ? getSubmissionWarnings(tpl, s.answers_json) : [];
          return (
            <Link
              key={s.id}
              href={`/spv/verify/${s.id}`}
              className="neu-raised p-4 flex flex-col sm:flex-row sm:items-center gap-3 block hover:border-kbs-orange transition"
            >
              <div className="neu-icon p-2.5 text-kbs-orange w-11 h-11 flex items-center justify-center shrink-0">
                <ClipboardCheck size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-ink truncate">{tpl?.form_name}</p>
                  {warns.length > 0 && (
                    <span className="badge badge-danger"><AlertTriangle size={11} /> {warns.length} di luar standar</span>
                  )}
                </div>
                <p className="text-[11px] text-muted mt-0.5">
                  {sites.find((x) => x.id === s.site_id)?.site_name} · {profileById(profiles, s.submitted_by)?.full_name} · {formatDateTime(s.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={s.status} />
                <ArrowRight size={16} className="text-kbs-orange" />
              </div>
            </Link>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState title="Tidak ada isian" description="Coba ubah filter status atau kata kunci." />
        )}
      </div>
    </AppShell>
  );
}
