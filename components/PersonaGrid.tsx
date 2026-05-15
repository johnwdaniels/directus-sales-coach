"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { Persona } from "@/lib/personas";
import { difficultyPill } from "@/lib/difficultyPill";
import { cn } from "@/lib/cn";

function PersonaCard({
  persona,
  index,
}: {
  persona: Persona;
  index: number;
}) {
  const pillVariant =
    persona.difficulty === "Hard" ||
    persona.difficulty === "Technical" ||
    persona.difficulty === "Warm"
      ? persona.difficulty
      : "default";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        href={`/practice/${persona.id}`}
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface p-6",
          "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
          "transition duration-300 ease-out",
          "hover:-translate-y-1 hover:scale-[1.01]",
          "hover:border-accent/35 hover:shadow-[0_0_0_1px_rgba(167,139,250,0.12),0_24px_60px_-24px_rgba(94,234,212,0.22)]",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <div className="relative flex items-start justify-between gap-3">
          <span className="text-4xl leading-none" aria-hidden>
            {persona.emoji}
          </span>
          <span className={difficultyPill({ difficulty: pillVariant })}>
            {persona.difficulty}
          </span>
        </div>
        <h2 className="relative mt-5 text-xl font-semibold tracking-tight text-fg">
          {persona.name}
        </h2>
        <p className="relative mt-1.5 text-sm leading-snug text-fg2">{persona.role}</p>
        <p className="relative mt-3 flex-1 text-sm leading-relaxed text-fg3">
          {persona.blurb}
        </p>
        <p className="relative mt-6 text-right font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-fg3 opacity-40 transition group-hover:opacity-100">
          Attempt →
        </p>
      </Link>
    </motion.div>
  );
}

export function PersonaGrid({
  personas,
  renderAfter,
}: {
  personas: readonly Persona[];
  renderAfter?: ReactNode;
}) {
  const top = personas.slice(0, 3);
  const bottom = personas.slice(3);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {top.map((persona, i) => (
          <PersonaCard key={persona.id} persona={persona} index={i} />
        ))}
      </div>
      {bottom.length > 0 && (
        <div
          className={
            renderAfter
              ? "mx-auto grid max-w-5xl grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3"
              : "mx-auto grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-2"
          }
        >
          {bottom.map((persona, i) => (
            <PersonaCard
              key={persona.id}
              persona={persona}
              index={i + top.length}
            />
          ))}
          {renderAfter}
        </div>
      )}
    </div>
  );
}
