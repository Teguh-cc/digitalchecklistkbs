"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Keyboard, AlertCircle } from "lucide-react";
import { Modal, textInput } from "./ui";

function extractToken(raw: string): string | null {
  const trimmed = raw.trim();
  try {
    const url = new URL(trimmed);
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "f" && parts[1]) return parts[1];
  } catch {
    // bukan URL, kemungkinan langsung token
  }
  return trimmed || null;
}

export function QrScannerModal({
  open,
  onClose,
  onDetect,
}: {
  open: boolean;
  onClose: () => void;
  onDetect: (token: string) => void;
}) {
  const [manual, setManual] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  useEffect(() => {
    if (!open || manual) return;
    let cancelled = false;
    setError("");

    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled || !document.getElementById("kbs-qr-reader")) return;
      try {
        const scanner = new Html5Qrcode("kbs-qr-reader");
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            const t = extractToken(decodedText);
            if (t) {
              scanner.stop().catch(() => {});
              onDetect(t);
            }
          },
          () => {}
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            "Kamera tidak dapat diakses. Pastikan izin kamera diberikan, atau masukkan kode QR secara manual."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      const s = scannerRef.current;
      scannerRef.current = null;
      if (s) {
        try {
          s.stop().catch(() => {});
          s.clear();
        } catch {
          // ignore
        }
      }
    };
  }, [open, manual, onDetect]);

  const submitManual = () => {
    const t = extractToken(token);
    if (!t) {
      setError("Masukkan kode QR atau URL formulir.");
      return;
    }
    onDetect(t);
    setToken("");
  };

  return (
    <Modal open={open} onClose={onClose} title="Scan QR Code Formulir">
      <div className="space-y-4">
        {!manual ? (
          <>
            <div className="rounded-2xl overflow-hidden bg-ink">
              <div id="kbs-qr-reader" className="w-full min-h-[260px]" />
            </div>
            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <p className="text-xs text-muted text-center">
              Arahkan kamera ke QR Code yang terpasang di area kerja
            </p>
          </>
        ) : (
          <div className="space-y-3">
            <label className="label">Kode QR / URL Formulir</label>
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitManual()}
              className={textInput()}
              placeholder="RSF-suhu-cooking atau https://.../f/RSF-suhu-cooking"
            />
            <button onClick={submitManual} className="neu-btn-primary w-full py-3 text-sm font-bold">
              Buka Formulir
            </button>
          </div>
        )}

        <button
          onClick={() => { setManual((v) => !v); setError(""); }}
          className="neu-btn w-full py-3 text-xs font-bold flex items-center justify-center gap-2"
        >
          {manual ? <><Camera size={15} /> Gunakan Kamera</> : <><Keyboard size={15} /> Input Kode Manual</>}
        </button>
      </div>
    </Modal>
  );
}
