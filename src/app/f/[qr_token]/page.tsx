"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface FormField {
  id?: string;
  key?: string;
  name?: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
}

interface QrData {
  id: string;
  qr_token: string;
  area_label?: string;
  site_id: string;
  template_id: string;
  sites?: {
    site_code?: string;
    site_name?: string;
  };
  form_templates?: {
    form_name?: string;
    reg_number?: string;
    revision?: string;
    effective_date?: string;
    page_info?: string;
    frequency?: string;
    fields_schema?: FormField[];
    notes_footer?: string;
  };
}

// Helper: memastikan setiap field memiliki key unik agar tidak saling mengikat
const getFieldKey = (field: FormField, index: number): string => {
  const raw =
    field.id ||
    field.key ||
    field.name ||
    field.label?.toLowerCase().replace(/[^a-z0-9]+/g, "_") ||
    "field";
  return `${raw}__${index}`;
};

export default function FillFormPage() {
  const params = useParams();
  const router = useRouter();
  const qrToken = String(params?.qr_token || "");
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState(false);

  const [qrData, setQrData] = useState<QrData | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [userId, setUserId] = useState<string | null>(null);

  // State tanda tangan digital (canvas sederhana)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
        }

        const { data, error: qrErr } = await supabase
          .from("form_qr_codes")
          .select(
            `
            id,
            qr_token,
            area_label,
            site_id,
            template_id,
            sites ( site_code, site_name ),
            form_templates (
              form_name,
              reg_number,
              revision,
              effective_date,
              page_info,
              frequency,
              fields_schema,
              notes_footer
            )
          `
          )
          .eq("qr_token", qrToken)
          .maybeSingle();

        if (qrErr) throw qrErr;
        if (!data) {
          setError("QR Code tidak ditemukan atau sudah tidak aktif.");
          setLoading(false);
          return;
        }

        const typedData = data as unknown as QrData;
        setQrData(typedData);

        const rawSchema = typedData.form_templates?.fields_schema;
        const parsedFields: FormField[] = Array.isArray(rawSchema)
          ? rawSchema
          : typeof rawSchema === "string"
          ? JSON.parse(rawSchema)
          : [];

        setFields(parsedFields);

        // Inisialisasi state jawaban kosong dengan key unik per baris
        const initialAnswers: Record<string, string> = {};
        parsedFields.forEach((f, idx) => {
          initialAnswers[getFieldKey(f, idx)] = "";
        });
        setAnswers(initialAnswers);
      } catch (err: any) {
        console.error("Load form error:", err);
        setError(err?.message || "Gagal memuat data formulir.");
      } finally {
        setLoading(false);
      }
    };

    if (qrToken) loadData();
  }, [qrToken]);

  const handleFieldChange = (fieldKey: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [fieldKey]: value,
    }));
  };

  // --- Helper Tanda Tangan Canvas ---
  const getPos = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    const me = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: me.clientX - rect.left,
      y: me.clientY - rect.top,
    };
  };

  const startDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.2;
    ctx.lineCap
