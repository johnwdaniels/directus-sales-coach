"use client";

import Link from "next/link";

export default function PracticeError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg space-y-6 py-16 text-center">
      <h1 className="text-xl font-semibold text-fg">Something went wrong</h1>
      <p className="text-base leading-relaxed text-fg2">
        Try again, or go back home. If this keeps happening, refresh the page
        after your call ends.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl border border-line2 bg-surface px-5 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-fg transition hover:border-line3"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-xl bg-accent px-5 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-canvas transition hover:brightness-110"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
