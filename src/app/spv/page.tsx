"use client";

import Link from "next/link";
import { CheckCircle2, Clock3, CircleDashed, AlertTriangle, ArrowRight, QrCode } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, StatusBadge } from "@/components/ui";
import { useStore, profileById } from "@/lib/store";
import { formatDate, getSubmissionWarnings, todayISO } from "@/lib/types";

export default function SpvDashboard() {
  const { sites, profiles, templates, qrCodes, submissions, activeSiteId } = useStore();
  const site = sites.find((s) => s.id === activeSiteId);
  const today = todayISO();

  const siteQrs = qrCodes.filter((q) => q.site_id === activeSiteId && q.is_active);
  const siteSubs = submissions.filter((s) => s.site_id === activeSiteId);
  const todaySubs = siteSubs.filter((s) => s.period_date === today);
  const pending = siteSubs.filter((s) => s.status === "submitted");
  const approvedToday = todaySubs.filter((s) => s.status === "approved").length;
  const pendingToday = todaySubs.filter((s) => s.status === "submitted").length;
  const notFilled = Math.max(0, siteQrs.length - new Set(todaySubs.map((s) => s.qr_id)).size);

  const kpis = [
    { label: "Sudah Diisi Hari Ini", value: todaySubs.length, icon: CheckCircle2, tone: "text-emerald-600" },
    { label: "Menunggu Verifikasi", value: pendingToday, icon: Clock3, tone: "text-amber-600" },
    { label: "Belum Diisi", value: notFilled, icon: CircleDashed, tone: "text-muted" },
    { label: "Disetujui Hari Ini", value: approvedToday, icon: CheckCircle2, tone: "text-emerald-600" },
  ];

  return (
    <AppShell
      title={`Monitoring Kepatuhan${site ? ` — ${site.site_name}` : ""}`}
      subtitle={`Ringkasan pengisian ${formatDate(today)} dan antrean verifikasi`}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="neu-raised p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{k.label}</span>
                <span className={`neu-icon p-2 ${k.tone}`}><Icon size={16} /></span>
              </div>
              <p className="text-3xl font-extrabold text-ink mt-3">{k.value}</p>
              <p className="text-[11px] text-muted mt-0.5">dari {siteQrs.length} QR aktif</p>
            </div>
          );
        })}
      </div>

      {/* Status per Area/Form hari ini */}
      <div className="neu-raised p-5 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="card-title flex items-center gap-2"><QrCode size={18} className="text-kbs-orange" /> Status Form Hari Ini</h2>
          <span className="badge badge-muted">{formatDate(today)}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {siteQrs.map((qr) => {
            const tpl = templates.find((t) => t.id === qr.template_id);
            const subs = todaySubs.filter((s) => s.qr_id === qr.id);
            const latest = subs[subs.length - 1];
            const warns = latest && tpl ? getSubmissionWarnings(tpl, latest.answers_json) : [];
            return (
              <div key={qr.id} className="neu-inset-sm p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-ink uppercase tracking-wide text-kbs-orange">
                      {qr.area_label}
                    </p>
                    <p className="text-sm font-bold text-ink mt-0.5 truncate">{tpl?.form_name}</p>
                    <p className="text-[11px] text-muted mt-0.5">{subs.length} isian hari ini</p>
                  </div>
                  {latest ? (
                    <StatusBadge status={latest.status} />
                  ) : (
                    <span className="badge badge-muted"><CircleDashed size={12} /> Belum Diisi</span>
                  )}
                </div>
                {warns.length > 0 && (
                  <p className="text-[11px] text-rose-700 font-bold mt-2 flex items-center gap-1">
                    <AlertTriangle size={12} /> {warns.length} nilai di luar standar
                  </p>
                )}
                {latest && (
                  <Link
                    href={`/spv/verify/${latest.id}`}
                    className="neu-btn inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-bold mt-3"
                  >
                    Buka Isian <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            );
          })}
          {siteQrs.length === 0 && (
            <div className="md:col-span-2">
              <EmptyState title="Belum ada QR untuk site ini" description="Admin dapat membuat QR di menu QR Code Generator." />
            </div>
          )}
        </div>
      </div>

      {/* Antrean Verifikasi */}
      <div className="neu-raised p-5 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="card-title">Antrean Verifikasi ({pending.length})</h2>
          <Link href="/spv/verify" className="text-xs font-bold text-kbs-orange">Lihat semua →</Link>
        </div>
        <div className="space-y-2.5">
          {pending.slice(0, 5).map((s) => {
            const tpl = templates.find((t) => t.id === s.template_id);
            const warns = tpl ? getSubmissionWarnings(tpl, s.answers_json) : [];
            return (
              <Link
                key={s.id}
                href={`/spv/verify/${s.id}`}
                className="neu-inset-sm p-3.5 flex flex-col sm:flex-row sm:items-center gap-2 hover:border-kbs-orange transition"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink truncate">
                    {tpl?.form_name}
                    {warns.length > 0 && <span className="ml-2 badge badge-danger"><AlertTriangle size={11} /> Warning</span>}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    {profileById(profiles, s.submitted_by)?.full_name} · {formatDate(s.period_date)} · {s.created_at.slice(11, 16)} WIB
                  </p>
                </div>
                <span className="text-xs font-bold text-kbs-orange flex items-center gap-1">
                  Verifikasi <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
          {pending.length === 0 && (
            <EmptyState title="Antrean bersih" description="Semua isian di site ini sudah diverifikasi." icon={<CheckCircle2 size={24} />} />
          )}
        </div>
      </div>
    </AppShell>
  );
}
