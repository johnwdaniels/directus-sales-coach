import Link from "next/link";
import type { RecentCustomPersonaListItem } from "@/lib/customPersonas";
import { difficultyPill } from "@/lib/difficultyPill";
import { formatShortRelative } from "@/lib/formatGeneratedAgo";
import { cn } from "@/lib/cn";

type Props = {
  prospects: RecentCustomPersonaListItem[];
};

export function RecentCustomProspects({ prospects }: Props) {
  if (prospects.length === 0) {
    return null;
  }

  return (
    <div className="mt-10 space-y-4 md:mt-12">
      <div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-fg3">
          // RECENT CUSTOM PROSPECTS
        </p>
        <h3 className="mt-2 text-lg font-semibold tracking-tight text-fg md:text-xl">
          Custom prospects from your pipeline.
        </h3>
      </div>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin]">
        {prospects.map((p) => {
          const pillVariant =
            p.difficulty === "Hard" ||
            p.difficulty === "Technical" ||
            p.difficulty === "Warm"
              ? p.difficulty
              : "default";
          return (
            <Link
              key={p.id}
              href={`/practice/custom/${encodeURIComponent(p.id)}`}
              className={cn(
                "flex min-w-[220px] max-w-[260px] shrink-0 flex-col rounded-xl border border-line2 bg-surface/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
                "transition hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-[0_0_0_1px_rgba(102,68,255,0.14),0_12px_40px_-16px_rgba(102,68,255,0.2)]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={difficultyPill({ difficulty: pillVariant })}
                >
                  {p.difficulty}
                </span>
                <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-fg3">
                  {formatShortRelative(p.createdAt)}
                </span>
              </div>
              <p className="mt-3 font-semibold leading-snug text-fg">{p.name}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg2">
                {p.role} · {p.company}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
