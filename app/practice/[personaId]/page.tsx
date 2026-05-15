import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { PERSONAS } from "@/lib/personas";
import { CallWidget } from "@/components/CallWidget";
import { cn } from "@/lib/cn";

type PageProps = {
  params: Promise<{ personaId: string }>;
};

export default async function PracticePage({ params }: PageProps) {
  const { personaId } = await params;
  const persona = PERSONAS.find((p) => p.id === personaId);

  if (!persona) {
    notFound();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-14">
      <div className="space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-widest text-fg2 transition hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back
        </Link>

        <header className="space-y-4 border-b border-line pb-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
            <span className="text-5xl leading-none md:text-6xl" aria-hidden>
              {persona.emoji}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                Live session
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-fg md:text-4xl">
                {persona.name}
              </h1>
              <p className="mt-2 text-base leading-relaxed text-fg2">{persona.role}</p>
            </div>
          </div>
        </header>

        <p className="max-w-xl text-base leading-relaxed text-fg2">
          When you&apos;re ready, tap <span className="font-medium text-fg">Start</span>
          . The microphone activates immediately. End the call when you&apos;d
          naturally hang up — you&apos;ll land on a full coaching report.
        </p>
      </div>

      <aside
        className={cn(
          "rounded-xl border border-line2 bg-surface/90 p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
          "backdrop-blur-sm md:p-8",
        )}
      >
        <CallWidget
          agentId={persona.agentId}
          displayName={persona.name}
          personaId={persona.id}
        />
      </aside>
    </div>
  );
}
