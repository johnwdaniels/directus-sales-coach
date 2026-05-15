"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { cn } from "@/lib/cn";

export function ReportShareActions() {
  const [copied, setCopied] = useState(false);

  const copyUrl = useCallback(() => {
    const url =
      typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;
    void navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    });
  }, []);

  return (
    <div className="flex flex-col gap-4 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-2">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-fg3">
          Share this report
        </p>
        <button
          type="button"
          onClick={copyUrl}
          className={cn(
            "inline-flex w-full max-w-xs items-center justify-center rounded-xl border border-line2 bg-surface/80 px-5 py-3",
            "font-mono text-xs font-semibold uppercase tracking-widest text-fg transition",
            "hover:border-accent/40 hover:text-accent",
            "sm:w-auto",
          )}
        >
          {copied ? "Copied link" : "Copy page link"}
        </button>
      </div>
      <Link
        href="/"
        className={cn(
          "inline-flex items-center justify-center rounded-xl px-6 py-3",
          "font-mono text-xs font-semibold uppercase tracking-widest",
          "bg-accent text-canvas shadow-[0_0_32px_-10px_rgba(102,68,255,0.35)] transition hover:brightness-110",
        )}
      >
        Try another persona
      </Link>
    </div>
  );
}
