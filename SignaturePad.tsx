"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Eraser, PenTool } from "lucide-react";

export function SignaturePad({
  value,
  onChange,
  label = "Tanda Tangan",
  disabled = false,
  height = 150,
}: {
  value?: string | null;
  onChange?: (dataUrl: string | null) => void;
  label?: string;
  disabled?: boolean;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const dirtyRef = useRef(false);
  const [hasInk, setHasInk] = useState(Boolean(value));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#EFF2F6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (value && value.startsWith("data:image/")) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d")!;
    const { x, y } = pos(e);
    drawing.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    setHasInk(true);
    dirtyRef.current = true;
  };

  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || disabled) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    const { x, y } = pos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (dirtyRef.current && onChange && canvasRef.current) {
      onChange(canvasRef.current.toDataURL("image/png"));
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#EFF2F6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
    dirtyRef.current = false;
    onChange?.(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="label mb-0 flex items-center gap-2">
          <PenTool size={15} className="text-kbs-orange" />
          {label} <span className="text-danger">*</span>
        </span>
        {!disabled && (
          <button
            type="button"
            onClick={clear}
            className="neu-btn px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
          >
            <Eraser size={13} /> Hapus
          </button>
        )}
      </div>
      <div className="neu-inset p-2">
        <canvas
          ref={canvasRef}
          width={600}
          height={height}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          style={{ height: `${height}px`, touchAction: "none" }}
          className={`w-full rounded-xl block ${disabled ? "cursor-default" : "cursor-crosshair"}`}
        />
      </div>
      <p className="text-[11px] text-muted mt-1.5">
        {hasInk ? "Tanda tangan terdeteksi" : "Gunakan jari atau stylus untuk menandatangani di area ini"}
      </p>
    </div>
  );
}
