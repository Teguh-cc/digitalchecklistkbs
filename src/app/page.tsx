"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Lock, User as UserIcon, ArrowRight, Eye, EyeOff, AlertCircle, ScanLine } from "lucide-react";
import { KbsLogo } from "@/components/KbsLogo";
import { useStore } from "@/lib/store";
import { roleHome } from "@/lib/types";

const TRIAL_ACCOUNTS = [
  { label: "Admin", identifier: "Admin", note: "Global" },
  { label: "SPV", identifier: "kulina.master@gmail.com", note: "RSF" },
  { label: "User", identifier: "teguh.kulina@gmail.com", note: "RSF" },
];

export default function LoginPage() {
  const { ready, session, login, mode } = useStore();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && session) {
      window.location.replace(roleHome(session.profile.role));
    }
  }, [ready, session]);

  if (ready && session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-muted font-medium">Mengalihkan...</p>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(identifier, password);
    if (!res.ok) {
      setLoading(false);
      setError(res.error ?? "Gagal masuk.");
      return;
    }
    const targetRole = res.role ?? session?.profile.role;
    if (!targetRole) {
      setLoading(false);
      setError("Login berhasil, tetapi profil akun tidak ditemukan. Hubungi Admin.");
      return;
    }
    // Gunakan hard navigation agar redirect login selalu terjadi (termasuk setelah logout).
    window.location.assign(roleHome(targetRole));
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="neu-raised p-5">
            <KbsLogo size={84} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink mt-5 tracking-tight">
            KBS Digital Checklist
          </h1>
          <p className="text-sm text-muted mt-1 text-center">
            Sistem Checklist & Monitoring Operasional
          </p>
          <div className="flex items-center gap-2 mt-3">
            <span className="badge badge-orange">PWA Mobile-First</span>
            <span className="badge badge-muted">{mode === "demo" ? "Mode Trial" : "RS Fatmawati"}</span>
          </div>
        </div>

        {/* Login Card */}
        <form onSubmit={handleSubmit} className="neu-raised p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Masuk ke Akun</h2>
            <p className="text-xs text-muted mt-0.5">Gunakan username atau email yang terdaftar</p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="label" htmlFor="identifier">Username / Email</label>
            <div className="neu-inset flex items-center gap-3 px-4">
              <UserIcon size={18} className="text-muted shrink-0" />
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Admin atau email"
                className="input-field py-3.5"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="neu-inset flex items-center gap-3 px-4">
              <Lock size={18} className="text-muted shrink-0" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="input-field py-3.5"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-muted hover:text-ink"
                aria-label="Tampilkan password"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="neu-btn-primary w-full py-4 font-extrabold text-base flex items-center justify-center gap-2 min-h-[52px]"
          >
            {loading ? "Memproses..." : "Masuk"}
            {!loading && <ArrowRight size={19} />}
          </button>
        </form>

        {/* Trial helper */}
        <div className="neu-raised-sm mt-5 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2.5">
            Akun Trial RS Fatmawati · Password: 12341234
          </p>
          <div className="grid grid-cols-3 gap-2">
            {TRIAL_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setIdentifier(acc.identifier);
                  setPassword("12341234");
                  setError("");
                }}
                className="neu-btn px-2 py-2.5 text-center"
              >
                <span className="block text-xs font-extrabold text-ink">{acc.label}</span>
                <span className="block text-[10px] text-muted mt-0.5">{acc.note}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-[11px] text-muted mt-6 flex items-center justify-center gap-1.5">
          <ScanLine size={13} /> Instal di layar utama HP untuk pengalaman aplikasi penuh
        </p>
      </div>
    </div>
  );
}
