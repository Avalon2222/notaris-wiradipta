"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { on } from "@/lib/bus";

/** Lambang kantor: monogram di dalam lingkaran cap. */
export function Emblem({ size = 34, tone = "currentColor", accent = "var(--seal)" }: { size?: number; tone?: string; accent?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="22.4" fill="none" stroke={accent} strokeWidth="1.6" />
      <circle cx="24" cy="24" r="18.6" fill="none" stroke={accent} strokeWidth="0.7" strokeDasharray="1.2 2.1" />
      <text x="24" y="30.4" textAnchor="middle" fontFamily="var(--font-display), Georgia, serif" fontSize="17.5" fontWeight="600" letterSpacing="0.4" fill={tone}>
        {site.monogram}
      </text>
    </svg>
  );
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className="mark" data-light={light || undefined}>
      <Emblem size={36} accent={light ? "var(--brass-light)" : "var(--seal)"} />
      <span className="mark__text">
        <b>Anindita Wiradipta</b>
        <small>Notaris &amp; PPAT</small>
      </span>
    </span>
  );
}

/** Pemberitahuan singkat di bawah layar, misalnya "Tautan disalin". */
export function Toaster() {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    let timer = 0;
    const off = on("toast", (text) => {
      window.clearTimeout(timer);
      setMessage({ id: Date.now(), text });
      timer = window.setTimeout(() => setMessage(null), 2800);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <div className="toast" role="status" aria-live="polite">
      {message && <p key={message.id}>{message.text}</p>}
    </div>
  );
}

/** Tanda centang kecil untuk butir yang sudah selesai. */
export function Check({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 8.4 6.5 11.8 13 4.6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
