"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { PersonaGrid } from "@/components/PersonaGrid";
import { CustomPersonaModal } from "@/components/CustomPersonaModal";
import { PERSONAS } from "@/lib/personas";
import { cn } from "@/lib/cn";

export function HomePersonaExperience() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <PersonaGrid
        personas={PERSONAS}
        renderAfter={
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 5 * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className={cn(
                "group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-dashed border-white/20 bg-surface p-6 text-left",
                "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
                "transition duration-300 ease-out",
                "hover:-translate-y-1 hover:scale-[1.01]",
                "hover:border-solid hover:border-accent",
                "hover:shadow-[0_0_0_1px_rgba(102,68,255,0.16),0_24px_60px_-24px_rgba(102,68,255,0.2)]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              )}
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">
                // CUSTOM
              </p>
              <div className="mt-4 flex flex-1 flex-col items-center text-center">
                <Plus
                  className="text-accent/90 transition group-hover:text-accent"
                  size={32}
                  strokeWidth={1.5}
                  aria-hidden
                />
                <h2 className="mt-4 text-xl font-semibold tracking-tight text-fg">
                  Practice against a real prospect
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-fg2">
                  Paste a real person&apos;s details. Claude generates a
                  realistic prospect for you to pitch.
                </p>
              </div>
            </button>
          </motion.div>
        }
      />
      <CustomPersonaModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
