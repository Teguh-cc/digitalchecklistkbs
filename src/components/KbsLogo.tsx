"use client";

export function KbsLogo({ size = 64, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo KBS"
    >
      <rect x="4" y="4" width="112" height="112" rx="28" fill="#FFFFFF" />
      <rect x="4" y="4" width="112" height="112" rx="28" stroke="#D1D9E6" strokeWidth="2" />
      <path d="M18 94H102" stroke="#D24610" strokeWidth="5" strokeLinecap="round" />
      <text
        x="60"
        y="72"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="900"
        fontSize="47"
        letterSpacing="-2"
        fill="#F37C2E"
      >
        KBS
      </text>
      <circle cx="96" cy="28" r="7" fill="#D24610" />
    </svg>
  );
}
