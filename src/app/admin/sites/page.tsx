"use client";

import { useState, type FormEvent } from "react";
import { Plus, Pencil, Power, CheckCircle2, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, Modal, textInput } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { Site } from "@/lib/types";

export default function AdminSitesPage() {
  const { sites, saveSite, setSiteActive } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Site | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const openForm = (site?: Site) => {
    setEditing(site ?? null);
    setCode(site?.site_code ?? "");
    setName(site?.site_name ?? "");
    setError("");
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c || !name.trim()) {
      setError("Kode site dan nama site wajib diisi.");
      return;
    }
    if (sites.some((s) => s.site_code.toUpperCase() === c && s.id !== editing?.id)) {
      setError("Kode site sudah digunakan.");
      return;
    }
    setSaving(true);
    try {
      await saveSite({ id: editing?.id, site_code: c, site_name: name.trim(), is_active: editing?.is_active ?? true });
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan site.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Manajemen Site" subtitle="Tambah, ubah, dan aktifkan lokasi/unit kerja (Pilot: RS Fatmawati)">
      <div className="flex justify-end mb-5">
        <button onClick={() => openForm()} className="neu-btn-primary px-5 py-3 font-bold text-sm flex items-center gap-2">
          <Plus size={17} /> Tambah Site
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sites.map((site) => (
          <div key={site.id} className="neu-raised p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="badge badge-orange">{site.site_code}</span>
                <h3 className="text-lg font-extrabold text-ink mt-2">{site.site_name}</h3>
              </div>
              <span className={`badge ${site.is_active ? "badge-success" : "badge-muted"}`}>
                {site.is_active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                {site.is_active ? "Aktif" : "Nonaktif"}
              </span>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => openForm(site)} className="neu-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 flex-1 justify-center">
                <Pencil size={14} /> Edit
              </button>
              <button
                onClick={() => setSiteActive(site.id, !site.is_active)}
                className="neu-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 flex-1 justify-center"
              >
                <Power size={14} /> {site.is_active ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Site" : "Tambah Site Baru"}>
        <form onSubmit={submit} className="space-y-4">
          {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</p>}
          <Field label="Kode Site" hint="Contoh: RSF, RSCM, RSPP">
            <input value={code} onChange={(e) => setCode(e.target.value)} className={textInput()} placeholder="RSF" />
          </Field>
          <Field label="Nama Site">
            <input value={name} onChange={(e) => setName(e.target.value)} className={textInput()} placeholder="RS Fatmawati" />
          </Field>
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
