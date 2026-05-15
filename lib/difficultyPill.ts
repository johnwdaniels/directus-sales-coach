import { cva } from "class-variance-authority";

export const difficultyPill = cva(
  "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
  {
    variants: {
      difficulty: {
        Hard: "border-rose-400/35 bg-rose-500/10 text-rose-200",
        Technical: "border-amber-400/35 bg-amber-500/10 text-amber-200",
        Warm: "border-emerald-400/35 bg-emerald-500/10 text-emerald-200",
        default: "border-line2 bg-surface text-fg2",
      },
    },
    defaultVariants: {
      difficulty: "default",
    },
  },
);
