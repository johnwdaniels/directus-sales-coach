import Link from "next/link";
import { getReport } from "@/lib/storage";
import {
  normalizeLegacyCoachingReport,
  type CoachingReport,
} from "@/lib/coaching";
import type { CoachingRubricDimension } from "@/lib/types";
import { isCustomSessionPersona, type SessionReportPersona } from "@/lib/personas";
import { ReportShareActions } from "@/components/ReportShareActions";

type PageProps = {
  params: Promise<{ id: string }>;
};

type StoredSessionReport = {
  conversationId?: string;
  turnCount?: number;
  report: CoachingReport;
  transcript: string;
  rawConversation?: unknown;
  persona: SessionReportPersona;
  /** Stored as ms number in app code; JSONB round-trip may yield ISO string. */
  createdAt: number | string;
};

function isStoredSessionReport(v: unknown): v is StoredSessionReport {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  const createdRaw = o.createdAt;
  const createdOk =
    (typeof createdRaw === "number" && Number.isFinite(createdRaw)) ||
    (typeof createdRaw === "string" && Number.isFinite(Date.parse(createdRaw)));
  return (
    createdOk &&
    o.report !== null &&
    typeof o.report === "object" &&
    o.persona !== null &&
    typeof o.persona === "object" &&
    typeof o.transcript === "string"
  );
}

function scoreTone(score: number): string {
  if (score <= 4) return "text-danger";
  if (score <= 7) return "text-warn";
  return "text-success";
}

function scoreCardBorder(score: number): string {
  if (score <= 4) return "border-danger/30 bg-danger/5";
  if (score <= 7) return "border-warn/30 bg-warn/5";
  return "border-success/30 bg-success/5";
}

const DIMENSIONS: {
  key: CoachingRubricDimension;
  label: string;
}[] = [
  { key: "discovery", label: "Discovery" },
  { key: "positioning", label: "Positioning" },
  { key: "objectionHandling", label: "Objection handling" },
  { key: "valueArticulation", label: "Value articulation" },
  { key: "cta", label: "CTA" },
];

function bookingPillClasses(
  booking: CoachingReport["wouldBookMeeting"],
): { wrap: string; text: string } {
  switch (booking) {
    case "yes":
      return {
        wrap: "border-success/40 bg-success/10 shadow-[0_0_48px_-12px_rgba(52,211,153,0.25)]",
        text: "text-success",
      };
    case "maybe":
      return {
        wrap: "border-warn/40 bg-warn/10 shadow-[0_0_40px_-14px_rgba(251,191,36,0.15)]",
        text: "text-warn",
      };
    case "no":
      return {
        wrap: "border-danger/40 bg-danger/10 shadow-[0_0_40px_-14px_rgba(248,113,113,0.12)]",
        text: "text-danger",
      };
    default:
      return {
        wrap: "border-line2 bg-surface",
        text: "text-fg",
      };
  }
}

function bookingHeadline(booking: CoachingReport["wouldBookMeeting"]): string {
  switch (booking) {
    case "yes":
      return "YES";
    case "maybe":
      return "MAYBE";
    case "no":
      return "NO";
    default:
      return String(booking).toUpperCase();
  }
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  let raw: unknown;
  try {
    raw = await getReport<unknown>(decodedId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return (
      <div className="mx-auto max-w-lg space-y-6 py-16 text-center">
        <p className="text-lg font-semibold text-danger">Could not load report</p>
        <p className="text-sm leading-relaxed text-fg2">{msg}</p>
        <Link
          href="/"
          className="inline-block font-mono text-xs font-semibold uppercase tracking-widest text-accent underline-offset-4 hover:text-lavender hover:underline"
        >
          ← Back to home
        </Link>
      </div>
    );
  }

  if (!raw || !isStoredSessionReport(raw)) {
    return (
      <div className="mx-auto max-w-lg space-y-6 py-16 text-center">
        <p className="text-lg text-fg2">Report not found.</p>
        <Link
          href="/"
          className="inline-block font-mono text-xs font-semibold uppercase tracking-widest text-accent underline-offset-4 hover:text-lavender hover:underline"
        >
          ← Back to home
        </Link>
      </div>
    );
  }

  const { persona, createdAt } = raw;
  const report = normalizeLegacyCoachingReport(raw.report as CoachingReport);
  const turnCount = typeof raw.turnCount === "number" ? raw.turnCount : 0;
  const conversationId =
    typeof raw.conversationId === "string" ? raw.conversationId : undefined;
  const transcript = raw.transcript ?? "";
  const transcriptMissing = transcript.trim().length === 0 || turnCount === 0;
  const shortCall = !transcriptMissing && turnCount > 0 && turnCount <= 5;
  const isCustomPersona = isCustomSessionPersona(persona);
  const { scores } = report;
  const bookingStyle = bookingPillClasses(report.wouldBookMeeting);
  const practiceDate = new Date(createdAt).toLocaleString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <article className="mx-auto max-w-4xl space-y-8 pb-20">
      <header className="space-y-4 border-b border-line pb-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
          <span
            className="text-6xl leading-none sm:text-7xl"
            aria-hidden
          >
            {persona.emoji}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">
              Coaching report
            </p>
            {isCustomPersona && (
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-fg3">
                // CUSTOM PROSPECT
              </p>
            )}
            <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
              {persona.name}
            </h1>
            <p className="text-base leading-relaxed text-fg2 sm:text-lg">
              {persona.role}
            </p>
            <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-fg3">
              Practice call · {practiceDate}
            </p>
          </div>
        </div>
      </header>

      {transcriptMissing && (
        <section className="rounded-xl border border-warn/30 bg-warn/5 px-5 py-4 text-sm leading-relaxed text-fg2">
          We couldn&apos;t capture the conversation transcript. This usually means
          the call ended too quickly or the agent&apos;s transcript saving was disabled.
          Try a longer call (at least 30 seconds) — or check that &quot;Store
          conversation transcripts&quot; is enabled on this agent in your ElevenLabs dashboard.
        </section>
      )}
      {shortCall && (
        <section className="rounded-xl border border-line2 bg-surface/70 px-5 py-4 text-sm leading-relaxed text-fg2">
          This call was very short (1-5 turns). Scores are less reliable and may be
          clamped conservatively due to limited evidence.
        </section>
      )}

      <section className="space-y-3 text-center sm:text-left">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-fg3">
          Overall
        </p>
        <p
          className={`text-6xl font-bold tracking-tight tabular-nums sm:text-7xl ${scoreTone(scores.overall)}`}
        >
          {scores.overall}
          <span className="text-4xl font-semibold text-fg3 sm:text-5xl">/10</span>
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">
          Rubric scores
        </h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {DIMENSIONS.map(({ key, label }) => {
            const value = scores[key];
            return (
              <div
                key={key}
                className={`rounded-xl border px-4 py-5 text-center transition ${scoreCardBorder(value)}`}
              >
                <p className="text-sm font-semibold leading-snug text-fg sm:text-base">
                  <span className="text-fg3">{label}: </span>
                  <span className={`font-mono tabular-nums ${scoreTone(value)}`}>
                    {value}/10
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">
          Would the prospect book a follow-up?
        </h2>
        <div
          className={`rounded-2xl border px-8 py-8 text-center ${bookingStyle.wrap}`}
        >
          <p
            className={`text-4xl font-black uppercase tracking-[0.15em] sm:text-5xl ${bookingStyle.text}`}
          >
            {bookingHeadline(report.wouldBookMeeting)}
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-fg2">
            {report.wouldBookMeetingReasoning}
          </p>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">
          Strengths
        </h2>
        {report.strengths.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface/60 px-5 py-4 text-base leading-relaxed text-fg2">
            No strengths identified in this pass — there&apos;s a lot of upside
            here once you lean into discovery and specificity.
          </p>
        ) : (
          <ul className="space-y-4">
            {report.strengths.map((s, i) => (
              <li
                key={`${s.moment}-${i}`}
                className="rounded-xl border border-line border-l-4 border-l-accent bg-surface/50 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
              >
                <p className="text-base font-bold text-fg">{s.moment}</p>
                <blockquote className="mt-3 border-l-2 border-line2 pl-4 text-base italic text-fg3">
                  &ldquo;{s.quote}&rdquo;
                </blockquote>
                <p className="mt-4 text-base leading-relaxed text-fg2">{s.why}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">Misses</h2>
        {report.misses.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface/60 px-5 py-4 text-base leading-relaxed text-fg2">
            No misses flagged — either the model didn&apos;t surface specifics or
            the call was genuinely tight. Re-run with a longer conversation for
            richer feedback.
          </p>
        ) : (
          <ul className="space-y-4">
            {report.misses.map((m, i) => (
              <li
                key={`${m.moment}-${i}`}
                className="rounded-xl border border-line border-l-4 border-l-warn bg-surface/50 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
              >
                <p className="text-base font-bold text-fg">{m.moment}</p>
                <blockquote className="mt-3 border-l-2 border-line2 pl-4 text-base italic text-fg3">
                  &ldquo;{m.quote}&rdquo;
                </blockquote>
                <p className="mt-4 text-base text-fg2">
                  <span className="font-semibold text-warn">Try: </span>
                  {m.betterApproach}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">
          Try next time
        </h2>
        <div className="rounded-2xl border border-line bg-canvas px-6 py-8 shadow-inner sm:px-10 sm:py-10">
          <p className="text-lg font-medium leading-relaxed text-fg sm:text-xl">
            {report.tryNextTime.trim() ? (
              report.tryNextTime
            ) : (
              <span className="text-fg3">
                No single focus surfaced — book another rep and aim for one
                concrete behavior to change.
              </span>
            )}
          </p>
        </div>
      </section>

      <ReportShareActions />

      {process.env.NODE_ENV !== "production" && (
        <details className="rounded-xl border border-line2 bg-surface/70 p-4 text-sm">
          <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-widest text-fg2">
            Debug info
          </summary>
          <div className="mt-4 space-y-3 text-fg2">
            <p>
              <span className="font-semibold text-fg">conversationId:</span>{" "}
              {conversationId ?? "(missing)"}
            </p>
            <p>
              <span className="font-semibold text-fg">turnCount:</span> {turnCount}
            </p>
            {conversationId && (
              <p>
                <a
                  href={`https://elevenlabs.io/app/conversational-ai/history?conversation_id=${encodeURIComponent(conversationId)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs uppercase tracking-widest text-accent underline-offset-4 hover:underline"
                >
                  Open ElevenLabs conversation
                </a>
              </p>
            )}
            <div>
              <p className="mb-1 font-semibold text-fg">Raw transcript:</p>
              <pre className="max-h-56 overflow-auto rounded-lg border border-line bg-canvas p-3 text-xs whitespace-pre-wrap">
                {transcript || "(empty)"}
              </pre>
            </div>
            <div>
              <p className="mb-1 font-semibold text-fg">Raw conversation payload:</p>
              <pre className="max-h-56 overflow-auto rounded-lg border border-line bg-canvas p-3 text-xs whitespace-pre-wrap">
                {JSON.stringify(raw.rawConversation ?? null, null, 2)}
              </pre>
            </div>
          </div>
        </details>
      )}
    </article>
  );
}
