import { HomePersonaExperience } from "@/components/HomePersonaExperience";
import { RecentCustomProspects } from "@/components/RecentCustomProspects";
import { listRecentCustomPersonas } from "@/lib/customPersonas";

export default async function Home() {
  const recentCustom = await listRecentCustomPersonas(6);
  return (
    <div className="flex flex-col pb-4">
      {/* Hero */}
      <section className="relative mb-20 overflow-hidden pt-4 md:mb-28 md:pt-8">
        <div className="mesh-gradient" aria-hidden />
        <div className="relative mx-auto max-w-4xl">
          <h1 className="text-4xl font-semibold tracking-tighter text-fg md:text-6xl md:leading-[1.05]">
            Practice selling Directus{" "}
            <span className="text-fg3">/</span>{" "}
            <span className="bg-gradient-to-r from-accent via-lavender to-accent bg-clip-text text-transparent">
              against real prospects
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-fg2">
            Five real prospect personas pulled from our pipeline. Live voice
            cold-calls. Coached afterward by Claude on the things that actually
            close Directus deals.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4 text-fg2 md:gap-6">
            {[
              { label: "5 ICP PERSONAS", dot: "bg-accent" },
              { label: "VOICE-NATIVE", dot: "bg-lavender" },
              { label: "AI-COACHED", dot: "bg-success" },
            ].map((pill) => (
              <div
                key={pill.label}
                className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-fg3"
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${pill.dot}`}
                  aria-hidden
                />
                {pill.label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Personas */}
      <section id="personas" className="scroll-mt-28 space-y-6 md:space-y-8">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">
            // Personas
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fg md:text-3xl">
            Pick your prospect.
          </h2>
        </div>
        <HomePersonaExperience />
        <RecentCustomProspects prospects={recentCustom} />
      </section>

      {/* How it works */}
      <section
        id="how"
        className="scroll-mt-28 border-t border-line pt-20 md:pt-28"
      >
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">
            // How it works
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fg md:text-3xl">
            From persona to playbook.
          </h2>
        </div>
        <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-8">
          {[
            {
              n: "01",
              title: "Choose a prospect",
              body: "Engineering, data platform, marketing, and startup ICPs — each with different objections and buying posture.",
            },
            {
              n: "02",
              title: "Run a practice call",
              body: "Live voice with ElevenLabs: cold-call the prospect, then hang up when you would in real life.",
            },
            {
              n: "03",
              title: "Get Directus-specific coaching",
              body: "Claude scores discovery, positioning vs. CMS pitch traps, objection handling, value articulation, and your CTA — then saves a shareable report.",
            },
          ].map((step, i) => (
            <div
              key={step.n}
              className={
                i > 0
                  ? "relative border-t border-line pt-10 md:border-l md:border-t-0 md:pl-8 md:pt-0"
                  : "relative md:pr-2"
              }
            >
              <p className="font-mono text-4xl font-bold tabular-nums text-accent md:text-5xl">
                {step.n}
              </p>
              <h3 className="mt-3 text-lg font-semibold text-fg">{step.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-fg2">{step.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
