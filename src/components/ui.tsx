"use client";

import type { ReactNode } from "react";
import { CheckCircle2, Clock3, XCircle, Inbox, X } from "lucide-react";
import type { SubmissionStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  if (status === "approved")
    return <span className="badge badge-success"><CheckCircle2 size={12} /> Disetujui</span>;
  if (status === "rejected")
    return <span className="badge badge-danger"><XCircle size={12} /> Perlu Revisi</span>;
  return <span className="badge badge-warning"><Clock3 size={12} /> Menunggu Verifikasi</span>;
}

export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="neu-raised p-8 text-center">
      <div className="neu-icon w-14 h-14 mx-auto flex items-center justify-center text-muted">
        {icon ?? <Inbox size={24} />}
      </div>
      <p className="font-bold text-ink mt-4">{title}</p>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm p-0 sm:p-4 no-print">
      <div
        className={`neu-raised bg-base w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-3xl p-5 sm:p-6`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-extrabold text-ink">{title}</h2>
          <button onClick={onClose} className="neu-btn p-2" aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-muted mt-1.5">{hint}</p>}
    </div>
  );
}

export function textInput(className = "") {
  return `neu-inset px-4 py-3 input-field min-h-[46px] ${className}`;
}
