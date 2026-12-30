"use client";

import Link from "next/link";
import {
  Building2,
  Users,
  FileSpreadsheet,
  ClipboardList,
  Clock3,
  AlertTriangle,
  QrCode,
  FileText,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { useStore, profileById, siteCodeById } from "@/lib/store";
import { formatDateTime, getSubmissionWarnings } from "@/lib/types";

const QUICK_LINKS = [
  { href: "/admin/sites", label: "Kelola Site", icon: Building2 },
  { href: "/admin/users", label: "User & Mapping", icon: Users },
  { href: "/admin/forms/import", label: "Import Form Excel", icon: FileSpreadsheet },
  { href: "/admin/qr", label: "Generator QR", icon: QrCode },
  { href: "/admin/reports", label: "Laporan & Arsip", icon: FileText },
];

export default function AdminDashboard() {
  const { sites, profiles, templates, qrCodes, submissions } = useStore();
  const pending = submissions.filter((s) => s.status === "submitted").length;
  const warnings = submissions.filter((s) => {
    const tpl = templates.find((t) => t.id === s.template_id);
    return tpl ? getSubmissionWarnings(tpl, s.answers_json).length > 0 : false;
  }).length;

  const kpis = [
    { label: "Site Aktif", value: sites.filter((s) => s.is_active).length, total: sites.length, icon: Building2, color: "text-kbs-orange" },
    { label: "Total User", value: profiles.length, total: profiles.filter((p) => p.role === "spv").length + " SPV", icon: Users, color: "text-sky-600" },
    { label: "Template Form", value: templates.length, total: templates.filter((t) => t.is_active).length + " aktif", icon: FileSpreadsheet, color: "text-emerald-600" },
    { label: "Total Isian", value: submissions.length, total: pending + " menunggu", icon: ClipboardList, color: "text-violet-600" },
  ];

  return (
    <AppShell title="Dashboard Admin" subtitle="Kelola site, pengguna, formulir, QR Code, dan seluruh laporan operasional">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="neu-raised p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{k.label}</span>
                <span className={`neu-icon p-2 ${k.color}`}><Icon size={16} /></span>
              </div>
              <p className="text-3xl font-extrabold text-ink mt-3">{k.value}</p>
              <p className="text-[11px] text-muted mt-0.5">{k.total}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-5">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="neu-btn p-4 flex items-center gap-3 group"
            >
              <span className="neu-icon p-2.5 text-kbs-orange group-hover:scale-105 transition">
                <Icon size={18} />
              </span>
              <span className="text-xs font-bold text-ink flex-1 leading-tight">{item.label}</span>
              <ArrowUpRight size={15} className="text-muted" />
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <div className="neu-raised p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-title">Isian Terbaru</h2>
            <Link href="/admin/reports" className="text-xs font-bold text-kbs-orange">Lihat semua →</Link>
          </div>
          <div className="space-y-2.5">
            {submissions.slice(0, 6).map((s) => {
              const tpl = templates.find((t) => t.id === s.template_id);
              const warns = tpl ? getSubmissionWarnings(tpl, s.answers_json).length : 0;
              return (
                <div key={s.id} className="neu-inset-sm p-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink truncate">
                      {tpl?.form_name ?? "Formulir"}
                      {warns > 0 && <span className="ml-2 badge badge-danger"><AlertTriangle size={11} /> {warns} Warning</span>}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {siteCodeById(sites, s.site_id)} · {profileById(profiles, s.submitted_by)?.full_name} · {formatDateTime(s.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              );
            })}
            {submissions.length === 0 && (
              <p className="text-sm text-muted text-center py-8">Belum ada isian.</p>
            )}
          </div>
        </div>

        <div className="neu-raised p-5">
          <h2 className="card-title mb-4">Ringkasan Verifikasi</h2>
          <div className="space-y-3">
            <div className="neu-inset-sm p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-600">
                <Clock3 size={18} />
                <span className="text-xs font-bold">Menunggu Verifikasi</span>
              </div>
              <span className="text-2xl font-extrabold text-ink">{pending}</span>
            </div>
            <div className="neu-inset-sm p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle size={18} />
                <span className="text-xs font-bold">Perlu Perhatian</span>
              </div>
              <span className="text-2xl font-extrabold text-ink">{warnings}</span>
            </div>
            <div className="neu-inset-sm p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-600">
                <QrCode size={18} />
                <span className="text-xs font-bold">QR Terdaftar</span>
              </div>
              <span className="text-2xl font-extrabold text-ink">{qrCodes.length}</span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
