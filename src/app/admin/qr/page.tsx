"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode, Plus, Download, Printer, Trash2, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Field, textInput } from "@/components/ui";
import { KbsLogo } from "@/components/KbsLogo";
import { useStore, siteCodeById } from "@/lib/store";
import { slugify, type FormQrCode } from "@/lib/types";

const QR_STORE = "kbs_qr_images_v1";

export default function AdminQrPage() {
  const { sites, templates, qrCodes, saveQrCode, deleteQrCode } = useStore();
  const activeSites = sites.filter((s) => s.is_active);
  const activeTemplates = templates.filter((t) => t.is_active);
  const [siteId, setSiteId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [area, setArea] = useState("");
  const [error, setError] = useState("");
  const [qrDataUrls, setQrDataUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!siteId && activeSites[0]) setSiteId(activeSites[0].id);
    if (!templateId && activeTemplates[0]) setTemplateId(activeTemplates[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sites.length, templates.length]);

  useEffect(() => {
    let cancelled = false;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const generate = async () => {
      const entries = await Promise.all(
        qrCodes.map(async (q) => {
          const url = `${origin}/f/${q.qr_token}`;
          try {
            return [q.id, await QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: "#1E293B", light: "#FFFFFF" } })] as const;
          } catch {
            return [q.id, ""] as const;
          }
        })
      );
      if (!cancelled) {
        const map = Object.fromEntries(entries);
        setQrDataUrls(map);
        try {
          localStorage.setItem(QR_STORE, JSON.stringify(map));
        } catch {
          // abaikan kuota
        }
      }
    };
    if (qrCodes.length) generate();
    return () => { cancelled = true; };
  }, [qrCodes]);

  const createQr = async () => {
    setError("");
    if (!siteId || !templateId || !area.trim()) {
      setError("Site, Formulir, dan Label Area wajib diisi.");
      return;
    }
    const siteCode = siteCodeById(sites, siteId);
    const slug = slugify(area) || "area";
    let token = `${siteCode}-${slug}`;
    let suffix = 2;
    while (qrCodes.some((q) => q.qr_token === token)) {
      token = `${siteCode}-${slug}-${suffix++}`;
    }
    const qr: FormQrCode = {
      id: `qr-${Date.now().toString(36)}`,
      qr_token: token,
      template_id: templateId,
      site_id: siteId,
      area_label: area.trim(),
      is_active: true,
      created_at: new Date().toISOString(),
    };
    await saveQrCode(qr);
    setArea("");
  };

  const downloadCard = async (qr: FormQrCode, dataUrl: string) => {
    const site = sites.find((s) => s.id === qr.site_id);
    const tpl = templates.find((t) => t.id === qr.template_id);
    const canvas = document.createElement("canvas");
    canvas.width = 700;
    canvas.height = 900;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 700, 900);
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 660, 860);
    ctx.fillStyle = "#F37C2E";
    ctx.font = "bold 96px Arial";
    ctx.textAlign = "center";
    ctx.fillText("KBS", 350, 140);
    ctx.fillStyle = "#1E293B";
    ctx.font = "bold 30px Arial";
    ctx.fillText(site?.site_name ?? "-", 350, 215);
    ctx.font = "bold 34px Arial";
    const name = tpl?.form_name ?? "Formulir";
    const words = name.split(" ");
    let line = "";
    let y = 270;
    for (const w of words) {
      if ((line + " " + w).trim().length > 34) {
        ctx.fillText(line.trim(), 350, y);
        y += 42;
        line = w;
      } else line += " " + w;
    }
    ctx.fillText(line.trim(), 350, y);
    ctx.fillStyle = "#64748B";
    ctx.font = "22px Arial";
    ctx.fillText(`No. Dok: ${tpl?.reg_number ?? "-"}  |  Rev ${tpl?.revision ?? "-"}`, 350, y + 50);
    ctx.fillText(`AREA: ${qr.area_label.toUpperCase()}`, 350, y + 95);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 150, y + 130, 400, 400);
      ctx.fillStyle = "#1E293B";
      ctx.font = "bold 20px monospace";
      ctx.fillText(qr.qr_token, 350, y + 565);
      ctx.fillStyle = "#64748B";
      ctx.font = "18px Arial";
      ctx.fillText("Scan dengan kamera HP untuk mengisi formulir", 350, y + 610);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `QR-${qr.qr_token}.png`;
      a.click();
    };
    img.src = dataUrl;
  };

  return (
    <AppShell
      title="QR Code Generator"
      subtitle="QR dibuat dari kombinasi site_id + template_id + area_label, siap cetak & download PNG"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="neu-raised p-5 lg:col-span-1">
          <h2 className="card-title mb-4 flex items-center gap-2"><QrCode size={18} className="text-kbs-orange" /> Buat QR Baru</h2>
          {error && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-3 mb-3">{error}</p>}
          <div className="space-y-4">
            <Field label="Site">
              <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={textInput()}>
                {activeSites.map((s) => <option key={s.id} value={s.id}>{s.site_code} — {s.site_name}</option>)}
              </select>
            </Field>
            <Field label="Formulir">
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={textInput()}>
                {activeTemplates.map((t) => <option key={t.id} value={t.id}>{t.form_name}</option>)}
              </select>
            </Field>
            <Field label="Label Area" hint="Contoh: Ruang Buah, Dapur Dalam, Area Cooking">
              <input value={area} onChange={(e) => setArea(e.target.value)} className={textInput()} placeholder="Ruang Buah" />
            </Field>
            <button onClick={createQr} className="neu-btn-primary w-full py-3.5 font-bold text-sm flex items-center justify-center gap-2">
              <Plus size={17} /> Generate QR Code
            </button>
          </div>
        </div>

        <div className="lg:col-span-2">
          <h2 className="card-title mb-3">Kartu QR Terdaftar ({qrCodes.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {qrCodes.map((qr) => {
              const site = sites.find((s) => s.id === qr.site_id);
              const tpl = templates.find((t) => t.id === qr.template_id);
              const dataUrl = qrDataUrls[qr.id];
              return (
                <div key={qr.id} className="neu-raised p-5 print-flat bg-white">
                  <div className="text-center border-2 border-ink rounded-xl p-4 bg-white">
                    <div className="flex items-center justify-center"><KbsLogo size={48} /></div>
                    <p className="text-sm font-extrabold text-ink mt-2">{site?.site_name ?? "-"}</p>
                    <p className="text-xs font-bold text-ink leading-tight mt-1">{tpl?.form_name ?? "-"}</p>
                    <p className="text-[10px] text-muted mt-1">
                      No. Dok: {tpl?.reg_number ?? "-"} · Rev {tpl?.revision ?? "-"}
                    </p>
                    <span className="badge badge-orange mt-2 uppercase">{qr.area_label}</span>
                    <div className="my-3 flex justify-center">
                      {dataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={dataUrl} alt={`QR ${qr.qr_token}`} className="w-44 h-44" />
                      ) : (
                        <div className="w-44 h-44 neu-inset flex items-center justify-center text-xs text-muted">Membuat QR...</div>
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-muted break-all">/f/{qr.qr_token}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3 no-print">
                    <button
                      onClick={() => dataUrl && downloadCard(qr, dataUrl)}
                      className="neu-btn px-3 py-2 text-[11px] font-bold flex items-center gap-1.5 flex-1 justify-center"
                    >
                      <Download size={13} /> PNG
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="neu-btn px-3 py-2 text-[11px] font-bold flex items-center gap-1.5 flex-1 justify-center"
                    >
                      <Printer size={13} /> Cetak
                    </button>
                    <a
                      href={`/f/${qr.qr_token}`}
                      target="_blank"
                      className="neu-btn px-3 py-2 text-[11px] font-bold flex items-center gap-1.5 justify-center"
                      title="Buka link form"
                    >
                      <ExternalLink size={13} />
                    </a>
                    <button
                      onClick={async () => {
                        if (confirm(`Hapus QR "${qr.area_label}"?`)) await deleteQrCode(qr.id);
                      }}
                      className="neu-btn px-3 py-2 text-[11px] font-bold text-danger"
                      title="Hapus"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
