"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Shield, Users as UsersIcon, ClipboardCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, Modal, textInput } from "@/components/ui";
import { useStore } from "@/lib/store";
import { ROLE_LABELS, type Profile, type Role } from "@/lib/types";

export default function AdminUsersPage() {
  const { profiles, sites, userSites, saveUser, deleteUser } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("12341234");
  const [role, setRole] = useState<Role>("user");
  const [siteIds, setSiteIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const getSites = (id: string) => userSites.filter((u) => u.user_id === id).map((u) => u.site_id);
  const siteNames = (ids: string[]) =>
    ids.length ? ids.map((id) => sites.find((s) => s.id === id)?.site_code ?? id).join(", ") : "Global";

  const openForm = (p?: Profile) => {
    setEditing(p ?? null);
    setEmail(p?.email ?? "");
    setFullName(p?.full_name ?? "");
    setUsername(p?.username ?? "");
    setPassword("12341234");
    setRole(p?.role ?? "user");
    setSiteIds(p ? getSites(p.id) : sites.slice(0, 1).map((s) => s.id));
    setError("");
    setOpen(true);
  };

  const toggleSite = (id: string) => {
    if (role === "user") {
      setSiteIds([id]); // User terkunci tepat 1 site
      return;
    }
    setSiteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const changeRole = (r: Role) => {
    setRole(r);
    if (r === "user") setSiteIds((prev) => prev.slice(0, 1));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !fullName.trim()) {
      setError("Nama lengkap dan email wajib diisi.");
      return;
    }
    if (role === "user" && siteIds.length !== 1) {
      setError("User wajib memilih tepat 1 site.");
      return;
    }
    if (role === "spv" && siteIds.length < 1) {
      setError("SPV wajib memilih minimal 1 site.");
      return;
    }
    setSaving(true);
    const res = await saveUser({
      id: editing?.id,
      email,
      full_name: fullName,
      username: username || null,
      role,
      password,
      siteIds: role === "admin" ? [] : siteIds,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? "Gagal menyimpan akun.");
      return;
    }
    setOpen(false);
  };

  const remove = async (p: Profile) => {
    if (!confirm(`Hapus akun "${p.full_name}"?`)) return;
    await deleteUser(p.id);
  };

  return (
    <AppShell title="User & Mapping Site" subtitle="Kelola akun dan aturan akses site (User = 1 site, SPV = multi-site, Admin = global)">
      <div className="flex justify-end mb-5">
        <button onClick={() => openForm()} className="neu-btn-primary px-5 py-3 font-bold text-sm flex items-center gap-2">
          <Plus size={17} /> Tambah Akun
        </button>
      </div>

      <div className="space-y-3">
        {profiles.map((p) => {
          const ids = getSites(p.id);
          return (
            <div key={p.id} className="neu-raised p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="neu-icon w-11 h-11 flex items-center justify-center text-kbs-orange shrink-0">
                {p.role === "admin" ? <Shield size={20} /> : p.role === "spv" ? <ClipboardCheck size={20} /> : <UsersIcon size={20} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-extrabold text-ink text-sm">{p.full_name}</p>
                  <span className={`badge ${p.role === "admin" ? "badge-orange" : p.role === "spv" ? "badge-success" : "badge-muted"}`}>
                    {ROLE_LABELS[p.role]}
                  </span>
                </div>
                <p className="text-xs text-muted mt-0.5">
                  {p.email}{p.username ? ` · username: ${p.username}` : ""}
                </p>
                <p className="text-[11px] text-ink font-semibold mt-1">
                  Site: {siteNames(ids)}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openForm(p)} className="neu-btn p-2.5" title="Edit">
                  <Pencil size={16} />
                </button>
                <button onClick={() => remove(p)} className="neu-btn p-2.5 hover:text-danger" title="Hapus">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Akun" : "Tambah Akun Baru"}>
        <form onSubmit={submit} className="space-y-4">
          {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</p>}
          <Field label="Nama Lengkap">
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={textInput()} placeholder="Nama Petugas" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Email / Username Login">
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={textInput()} placeholder="nama@kbs.local" />
            </Field>
            <Field label="Username Alternatif (opsional)">
              <input value={username} onChange={(e) => setUsername(e.target.value)} className={textInput()} placeholder="Admin" />
            </Field>
          </div>
          {!editing && (
            <Field label="Password Awal" hint="Default trial: 12341234">
              <input value={password} onChange={(e) => setPassword(e.target.value)} className={textInput()} />
            </Field>
          )}
          <Field label="Role">
            <div className="grid grid-cols-3 gap-2">
              {(["admin", "spv", "user"] as Role[]).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => changeRole(r)}
                  className={`neu-btn py-3 text-xs font-bold ${role === r ? "active text-kbs-orange" : ""}`}
                >
                  {ROLE_LABELS[r]}
                </button>
              ))}
            </div>
          </Field>
          {role !== "admin" && (
            <Field
              label="Mapping Site"
              hint={role === "user" ? "User terkunci pada tepat 1 site" : "SPV dapat memilih 1 atau lebih site"}
            >
              <div className="neu-inset p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sites.map((s) => {
                  const checked = siteIds.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => toggleSite(s.id)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-bold transition ${
                        checked ? "bg-orange-100 text-kbs-deep" : "text-muted hover:text-ink"
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-md border-2 flex items-center justify-center ${checked ? "bg-kbs-orange border-kbs-orange text-white" : "border-slate-300"}`}>
                        {checked ? "✓" : ""}
                      </span>
                      <span className="truncate">{s.site_code} — {s.site_name}</span>
                    </button>
                  );
                })}
              </div>
            </Field>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="neu-btn px-4 py-3 text-sm font-bold">Batal</button>
            <button type="submit" disabled={saving} className="neu-btn-primary px-6 py-3 text-sm font-bold">
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
