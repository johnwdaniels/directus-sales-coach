import Link from "next/link";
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
          className="group flex items-center gap-3 text-fg transition hover:text-accent"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line2 bg-surface/90 font-sans text-lg font-bold leading-none tracking-tight text-accent shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition group-hover:border-accent/40 group-hover:text-lavender"
            aria-hidden
          >
            D
          </span>
          <span className="font-sans text-sm font-semibold tracking-tight">
            Directus Sales Coach
          </span>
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
