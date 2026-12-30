"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  QrCode,
  FileText,
  ClipboardCheck,
  ScanLine,
  History,
  ShieldCheck,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { KbsLogo } from "./KbsLogo";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/sites", label: "Site", icon: ShieldCheck },
    { href: "/admin/users", label: "User & Site", icon: Users },
    { href: "/admin/forms/import", label: "Import Form", icon: FileSpreadsheet },
    { href: "/admin/qr", label: "QR Code", icon: QrCode },
    { href: "/admin/reports", label: "Laporan", icon: FileText },
  ],
  spv: [
    { href: "/spv", label: "Monitoring", icon: LayoutDashboard },
    { href: "/spv/verify", label: "Verifikasi", icon: ClipboardCheck },
  ],
  user: [
    { href: "/user", label: "Beranda", icon: LayoutDashboard },
    { href: "/user/history", label: "Riwayat", icon: History },
  ],
};

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { session, sites, logout, ready, mode, activeSiteId, setActiveSiteId } = useStore();
  const pathname = usePathname();
  const router = useRouter();

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="neu-raised p-8 text-center">
          <KbsLogo size={56} className="mx-auto animate-pulse" />
          <p className="text-sm text-muted mt-3 font-medium">Memuat KBS Digital Checklist...</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (ready && !session) router.replace("/");
  }, [ready, session, router]);

  if (!session) return null;

  const { profile, siteIds } = session;
  const role = profile.role;
  const nav = NAV_BY_ROLE[role];
  const allowedSites = sites.filter((s) => siteIds.includes(s.id));
  const validActiveSite = allowedSites.find((s) => s.id === activeSiteId)?.id ?? allowedSites[0]?.id ?? "";

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-base/95 backdrop-blur border-b border-white/60 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          <div className="neu-icon p-1.5 shrink-0">
            <KbsLogo size={36} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold text-ink text-sm sm:text-base leading-tight truncate">
              KBS Digital Checklist
            </p>
            <p className="text-[11px] text-muted truncate">
              {role === "admin"
                ? "Global Access"
                : profile.full_name}
            </p>
          </div>

          {/* SPV Site Switcher */}
          {role === "spv" && allowedSites.length > 1 && (
            <div className="relative neu-inset-sm px-3 py-2 hidden sm:flex items-center gap-2">
              <select
                value={validActiveSite}
                onChange={(e) => setActiveSiteId(e.target.value)}
                className="bg-transparent text-xs font-bold text-ink outline-none cursor-pointer max-w-[160px]"
                aria-label="Pilih Site Aktif"
              >
                {allowedSites.map((s) => (
                  <option key={s.id} value={s.id}>{s.site_name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="text-muted pointer-events-none" />
            </div>
          )}

          <span className="badge badge-orange shrink-0">{ROLE_LABELS[role]}</span>
          <button
            onClick={handleLogout}
            className="neu-btn p-2.5 shrink-0"
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut size={18} />
          </button>
        </div>
        {role === "spv" && allowedSites.length > 1 && (
          <div className="sm:hidden px-4 pb-2">
            <div className="neu-inset-sm flex items-center px-3 py-1.5">
              <select
                value={validActiveSite}
                onChange={(e) => setActiveSiteId(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-ink outline-none"
                aria-label="Pilih Site Aktif"
              >
                {allowedSites.map((s) => (
                  <option key={s.id} value={s.id}>{s.site_name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 no-print">
          <nav className="neu-raised p-3 space-y-1.5 sticky top-24">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = item.href === pathname || (item.href !== `/${role}` && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition ${
                    active ? "neu-btn active text-kbs-orange" : "text-muted hover:text-ink"
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <div className="pt-3 mt-3 border-t border-slate-200/80 px-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Mode</p>
              <p className="text-xs text-ink font-medium mt-0.5">
                {mode === "demo" ? "Demo Lokal" : "Supabase Connected"}
              </p>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          <div className="mb-6 no-print">
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-base/95 backdrop-blur border-t border-white/80 px-2 pt-2 pb-3 no-print">
        <div className="flex items-center justify-around">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = item.href === pathname || (item.href !== `/${role}` && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 px-2 py-1.5 min-w-[56px] ${
                  active ? "text-kbs-orange" : "text-muted"
                }`}
              >
                <span className={active ? "neu-inset-sm p-2" : "p-2"}>
                  <Icon size={19} />
                </span>
                <span className="text-[10px] font-bold leading-none text-center">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function ActiveSiteNotice() {
  const { session, sites } = useStore();
  const siteIds = session?.siteIds ?? [];
  const name = sites.find((s) => s.id === siteIds[0])?.site_name ?? "-";
  return <span className="badge badge-muted">{name}</span>;
}

export function ScanQuickButton() {
  return (
    <Link href="/user" className="neu-btn-primary flex items-center justify-center gap-2 px-5 py-3.5 font-bold text-sm">
      <ScanLine size={18} />
      Scan QR Code
    </Link>
  );
}
