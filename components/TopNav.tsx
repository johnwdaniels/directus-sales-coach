import Link from "next/link";
import { AudioWaveform } from "lucide-react";
import { cn } from "@/lib/cn";

export function TopNav() {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-white/5",
        "bg-black/30 backdrop-blur-xl backdrop-saturate-150",
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="group flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-fg transition hover:text-accent"
        >
          <AudioWaveform
            className="h-5 w-5 text-accent transition group-hover:text-lavender"
            aria-hidden
          />
          <span>SDR.coach</span>
        </Link>
        <nav className="flex items-center gap-8 font-mono text-xs font-medium uppercase tracking-widest text-fg2">
          <a
            href="/#personas"
            className="transition hover:text-fg"
          >
            Personas
          </a>
          <a
            href="/#how"
            className="transition hover:text-fg"
          >
            How it works
          </a>
        </nav>
      </div>
    </header>
  );
}
