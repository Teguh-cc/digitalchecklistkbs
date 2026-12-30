"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ScanLine, MapPin, Clock3, ArrowRight, CheckCircle2, QrCode } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, StatusBadge } from "@/components/ui";
import { QrScannerModal } from "@/components/QrScannerModal";
import { useStore, profileById } from "@/lib/store";
import { formatDateTime, todayISO } from "@/lib/types";

export default function UserDashboard() {
  const { session, sites, templates, qrCodes, submissions } = useStore();
  const router = useRouter();
  const [scanOpen, setScanOpen] = useState(false);

  const siteIds = session?.siteIds ?? [];
  const mySite = sites.find((s) => s.id === siteIds[0]);
  const mySubmissions = submissions.filter((s) => s.submitted_by === session?.profile.id);
  const todaySubs = mySubmissions.filter((s) => s.period_date === todayISO());
  const siteQrs = qrCodes.filter((q) => q.site_id === mySite?.id && q.is_active);

  const handleDetect = useCallback((token: string) => {
    setScanOpen(false);
    router.push(`/f/${encodeURIComponent(token)}`);
  }, [router]);

  return (
    <AppShell
      title={`Halo, ${session?.profile.full_name.split(" ")[0] ?? "Petugas"}`}
      subtitle="Scan QR Code di area kerja untuk mengisi formulir digital"
    >
      {/* Site Info Card */}
      <div className="neu-raised p-5 sm:p-6 flex items-center gap-4">
        <div className="neu-icon w-14 h-14 flex items-center justify-center text-kbs-orange shrink-0">
          <MapPin size={26} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Site Terikat</p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink truncate">
            {mySite?.site_name ?? "Tidak ada site"}
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Kode Site: <b>{mySite?.site_code ?? "-"}</b> · {siteQrs.length} formulir aktif
          </p>
        </div>
        <span className="badge badge-success hidden sm:inline-flex">Terdaftar</span>
      </div>

      {/* Big Scan Button */}
      <button
        onClick={() => setScanOpen(true)}
        className="neu-btn-primary w-full py-7 sm:py-9 mt-5 flex flex-col items-center justify-center gap-3"
      >
        <span className="neu-icon bg-white/20 border border-white/30 p-4 rounded-2xl">
          <ScanLine size={34} className="text-white" />
        </span>
        <span className="text-lg sm:text-xl font-extrabold">Scan QR Code</span>
        <span className="text-xs font-medium text-white/85">Buka kamera & isi formulir area</span>
      </button>

      {/* Quick access to QR forms */}
      <div className="neu-raised p-5 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="card-title flex items-center gap-2"><QrCode size={17} className="text-kbs-orange" /> Formulir Tersedia</h3>
          <span className="text-[11px] text-muted">Ketuk untuk mengisi langsung</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {siteQrs.map((qr) => {
            const tpl = templates.find((t) => t.id === qr.template_id);
            return (
              <Link
                key={qr.id}
                href={`/f/${encodeURIComponent(qr.qr_token)}`}
                className="neu-btn p-3.5 flex items-center gap-3"
              >
                <span className="neu-icon p-2 text-kbs-orange shrink-0"><QrCode size={16} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-kbs-orange">{qr.area_label}</p>
                  <p className="text-xs font-bold text-ink truncate mt-0.5">{tpl?.form_name}</p>
                </div>
                <ArrowRight size={15} className="text-muted" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Riwayat Hari Ini */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="card-title flex items-center gap-2"><Clock3 size={17} className="text-kbs-orange" /> Riwayat Pengisian Hari Ini</h3>
          <Link href="/user/history" className="text-xs font-bold text-kbs-orange">Semua riwayat →</Link>
        </div>
        {todaySubs.length === 0 ? (
          <EmptyState title="Belum ada isian hari ini" description="Scan QR Code untuk mulai mengisi formulir." icon={<ScanLine size={24} />} />
        ) : (
          <div className="space-y-2.5">
            {todaySubs.map((s) => {
              const tpl = templates.find((t) => t.id === s.template_id);
              return (
                <div key={s.id} className="neu-raised p-4 flex items-center gap-3">
                  <span className="neu-icon p-2.5 text-emerald-600 shrink-0"><CheckCircle2 size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink truncate">{tpl?.form_name}</p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {qrCodes.find((q) => q.id === s.qr_id)?.area_label} · {formatDateTime(s.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <QrScannerModal open={scanOpen} onClose={() => setScanOpen(false)} onDetect={handleDetect} />
    </AppShell>
  );
}
