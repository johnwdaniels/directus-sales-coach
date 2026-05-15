"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ConversationProvider,
  useConversation,
} from "@elevenlabs/react";
import type { PersonaId } from "@/lib/personas";
import { cn } from "@/lib/cn";

const POST_CALL_STAGES = [
  "Wrapping up the call...",
  "Fetching transcript...",
  "Generating coaching report...",
] as const;

export type CallWidgetOverrides = {
  systemPrompt: string;
  firstMessage: string;
};

type CallWidgetStaticProps = {
  agentId: string;
  displayName: string;
  personaId: PersonaId;
  customPersonaId?: undefined;
  overrides?: undefined;
};

type CallWidgetCustomProps = {
  agentId: string;
  displayName: string;
  personaId?: undefined;
  customPersonaId: string;
  overrides: CallWidgetOverrides;
};

export type CallWidgetProps = CallWidgetStaticProps | CallWidgetCustomProps;

function isCustomCall(
  props: CallWidgetProps,
): props is CallWidgetCustomProps {
  return props.customPersonaId !== undefined;
}

function isMicPermissionError(message: string, context?: unknown): boolean {
  const lower = message.toLowerCase();
  if (
    lower.includes("notallowed") ||
    lower.includes("permission denied") ||
    lower.includes("microphone")
  ) {
    return true;
  }
  if (
    typeof context === "object" &&
    context !== null &&
    "name" in context &&
    (context as { name?: string }).name === "NotAllowedError"
  ) {
    return true;
  }
  return false;
}

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type CallSessionProps = CallWidgetProps;

function CallSession(props: CallSessionProps) {
  const { agentId, displayName } = props;
  const router = useRouter();
  const pathname = usePathname();
  const conversationIdRef = useRef<string | null>(null);
  /** Lines `SDR: …` / `PROSPECT: …` from live SDK events — fills gaps when the ConvAI API transcript lags (common right after hang-up, including custom persona / overrides). */
  const clientTranscriptLinesRef = useRef<string[]>([]);
  const stageTimerRef = useRef<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [postCallStage, setPostCallStage] = useState<(typeof POST_CALL_STAGES)[number]>(
    POST_CALL_STAGES[0],
  );
  const [toast, setToast] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [micUnsupported, setMicUnsupported] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [postCallFailed, setPostCallFailed] = useState(false);

  useEffect(() => {
    return () => {
      if (stageTimerRef.current != null) {
        window.clearTimeout(stageTimerRef.current);
      }
    };
  }, []);

  const {
    startSession,
    endSession,
    status,
    message,
    isSpeaking,
    isListening,
    getId,
  } = useConversation({});

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const md = navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== "function") {
      setMicUnsupported(true);
    }
  }, []);

  useEffect(() => {
    if (status !== "connected") {
      setElapsedSec(0);
      return;
    }
    const started = Date.now();
    const tick = () => {
      setElapsedSec(Math.floor((Date.now() - started) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 7000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const captureConversationId = useCallback((candidate: unknown) => {
    if (typeof candidate !== "string" || !candidate.trim()) {
      return;
    }
    const id = candidate.trim();
    if (conversationIdRef.current) return;
    conversationIdRef.current = id;
    setConversationId(id);
    console.log("[CallWidget] conversationId captured:", id);
  }, []);

  const stageLater = useCallback((value: (typeof POST_CALL_STAGES)[number], ms: number) => {
    if (stageTimerRef.current != null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      setPostCallStage(value);
    }, ms);
  }, []);

  const handleEndSessionFlow = useCallback(async () => {
    const conversationId = conversationIdRef.current;
    if (!conversationId) {
      setToast("Call ended before it could start. Please try again.");
      setTimeout(() => {
        router.push("/");
      }, 800);
      return;
    }

    setGenerating(true);
    setPostCallFailed(false);
    setPostCallStage(POST_CALL_STAGES[0]);
    stageLater(POST_CALL_STAGES[1], 600);
    try {
      const clientTranscript = clientTranscriptLinesRef.current.join("\n").trim();
      const clientPayload =
        clientTranscript.length > 0 ? { clientTranscript } : {};

      const body = isCustomCall(props)
        ? { conversationId, customPersonaId: props.customPersonaId, ...clientPayload }
        : { conversationId, personaId: props.personaId, ...clientPayload };

      stageLater(POST_CALL_STAGES[2], 1600);
      const res = await fetch("/api/end-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload: unknown = await res.json().catch(() => ({}));

      if (!res.ok) {
        const errMsg =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof (payload as { error: unknown }).error === "string"
            ? (payload as { error: string }).error
            : `Request failed (${res.status})`;
        setToast(errMsg);
        setPostCallFailed(true);
        return;
      }

      if (
        typeof payload !== "object" ||
        payload === null ||
        typeof (payload as { reportId?: unknown }).reportId !== "string"
      ) {
        setToast("Invalid response from server.");
        setPostCallFailed(true);
        return;
      }

      const { reportId } = payload as { reportId: string };
      router.push(`/report/${encodeURIComponent(reportId)}`);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Failed to generate report.");
      setPostCallFailed(true);
    } finally {
      setGenerating(false);
      conversationIdRef.current = null;
      setConversationId(null);
      if (stageTimerRef.current != null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
    }
  }, [props, router, stageLater]);

  const micBlocked = micUnsupported || micDenied;

  const handleStart = () => {
    if (!agentId.trim() || micBlocked) return;
    setToast(null);
    setPostCallFailed(false);
    conversationIdRef.current = null;
    setConversationId(null);
    clientTranscriptLinesRef.current = [];

    const callbacks = {
      connectionType: "websocket" as const,
      onConnect: (payload?: unknown) => {
        setMicDenied(false);
        console.log(
          `[CallWidget] Connected, agentId=${agentId}, overrides=${isCustomCall(props)}`,
          payload,
        );
        if (payload && typeof payload === "object") {
          const p = payload as Record<string, unknown>;
          captureConversationId(
            p.conversationId ?? p.conversation_id ?? p.id ?? p.sessionId,
          );
        }
        try {
          captureConversationId(getId());
        } catch {
          // no-op
        }
      },
      onDisconnect: () => {
        console.log("[CallWidget] Disconnected, conversationId=", conversationIdRef.current);
        void handleEndSessionFlow();
      },
      onMessage: (event: unknown) => {
        const e = (event ?? {}) as Record<string, unknown>;
        const role = String(e.role ?? e.source ?? "unknown");
        const textRaw = String(e.message ?? e.text ?? e.content ?? "");
        const text = textRaw.length > 80 ? `${textRaw.slice(0, 80)}...` : textRaw;
        console.log(`[CallWidget] onMessage role=${role} text="${text}"`);

        const roleLower = role.toLowerCase();
        const label =
          roleLower === "user" || roleLower === "human" ? "SDR" : "PROSPECT";
        const fullText = String(e.message ?? e.text ?? e.content ?? "").trim();
        if (!fullText) return;
        const line = `${label}: ${fullText}`;
        const lines = clientTranscriptLinesRef.current;
        if (lines[lines.length - 1] === line) return;
        lines.push(line);
      },
      onStatusChange: (newStatus: unknown) => {
        console.log("[CallWidget] status ->", newStatus);
      },
      onError: (errMessage: string, context?: unknown) => {
        console.error("[CallWidget] onError", errMessage, context);
        if (isMicPermissionError(errMessage, context)) {
          setMicDenied(true);
          return;
        }
        const ctx =
          context === undefined
            ? ""
            : typeof context === "object"
              ? JSON.stringify(context)
              : String(context);
        setToast([errMessage, ctx].filter(Boolean).join(" "));
      },
    };

    const maybeStart = isCustomCall(props)
      ? startSession({
          agentId,
          overrides: {
            agent: {
              prompt: { prompt: props.overrides.systemPrompt },
              firstMessage: props.overrides.firstMessage,
            },
          },
          ...callbacks,
        })
      : startSession({
          agentId,
          ...callbacks,
        });

    Promise.resolve(maybeStart as unknown)
      .then((session) => {
        if (session != null && typeof session === "object") {
          const s = session as Record<string, unknown>;
          captureConversationId(
            s.conversationId ?? s.conversation_id ?? s.id ?? s.sessionId,
          );
        }
      })
      .catch((err) => {
        console.error("[CallWidget] startSession failed", err);
      });

    try {
      captureConversationId(getId());
    } catch {
      // no-op
    }
  };

  const handleEndClick = () => {
    endSession();
  };

  const liveLabel = (() => {
    if (status !== "connected") return "";
    if (isSpeaking) return "Speaking...";
    if (isListening) return "Listening...";
    return "Thinking...";
  })();

  const avatarState: "idle" | "speaking" | "listening" | "thinking" =
    status !== "connected"
      ? "idle"
      : isSpeaking
        ? "speaking"
        : isListening
          ? "listening"
          : "thinking";

  const avatarClass =
    avatarState === "idle"
      ? "bg-surface ring-1 ring-line2"
      : avatarState === "speaking"
        ? "bg-accent/10 ring-2 ring-accent/50 shadow-[0_0_48px_-10px_rgba(94,234,212,0.45)] animate-pulse"
        : avatarState === "listening"
          ? "bg-lavender/10 ring-2 ring-lavender/40 shadow-[0_0_40px_-12px_rgba(167,139,250,0.35)] animate-pulse"
          : "bg-surface ring-1 ring-line3 animate-pulse";

  const missingAgent = !agentId.trim();

  return (
    <div
      className="relative flex flex-col items-center gap-8"
      data-conversation-id={conversationId ?? ""}
    >
      {generating && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-canvas/95 px-6 backdrop-blur-md"
          aria-live="assertive"
          aria-busy="true"
        >
          <div
            className="h-12 w-12 animate-spin rounded-full border-2 border-line2 border-t-accent"
            aria-hidden
          />
          <p className="text-center text-lg font-semibold tracking-tight text-fg">
            {postCallStage}
          </p>
        </div>
      )}

      <div
        className={cn(
          "flex h-40 w-40 items-center justify-center rounded-full transition-all duration-500",
          avatarClass,
        )}
        aria-label={`Call status: ${avatarState}`}
      >
        <span className="text-5xl select-none" aria-hidden>
          {status === "connected" ? "🎙️" : "●"}
        </span>
      </div>

      <p className="font-mono text-2xl tabular-nums tracking-wide text-fg">
        {status === "connected" ? formatMmSs(elapsedSec) : "00:00"}
      </p>

      {micBlocked && (
        <div className="max-w-lg rounded-xl border border-warn/25 bg-warn/5 px-5 py-4 text-center text-sm leading-relaxed text-fg">
          {micUnsupported ? (
            <p className="text-fg2">
              This browser doesn&apos;t support microphone access the way this
              app needs it. Try the latest{" "}
              <span className="font-semibold text-fg">Chrome</span> or{" "}
              <span className="font-semibold text-fg">Edge</span> on desktop.
            </p>
          ) : (
            <>
              <p className="text-fg2">
                Microphone access is required. Click the{" "}
                <span className="font-semibold text-fg">lock icon</span> in your
                address bar →{" "}
                <span className="font-semibold text-fg">Site settings</span> →{" "}
                <span className="font-semibold text-fg">Microphone</span> →{" "}
                <span className="font-semibold text-fg">Allow</span>.
              </p>
              <button
                type="button"
                onClick={() => setMicDenied(false)}
                className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-accent underline-offset-2 hover:text-lavender hover:underline"
              >
                I&apos;ve allowed the microphone — enable Start
              </button>
            </>
          )}
        </div>
      )}

      {missingAgent && (
        <p className="max-w-md text-center text-sm text-danger">
          Missing agent ID for this persona. Set{" "}
          <code className="rounded-md border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-fg2">
            NEXT_PUBLIC_AGENT_ID_*
          </code>{" "}
          in <code className="font-mono text-[11px] text-fg2">.env.local</code>.
        </p>
      )}

      {status === "connected" ? (
        <button
          type="button"
          onClick={handleEndClick}
          disabled={generating}
          className={cn(
            "min-h-14 w-full max-w-sm rounded-xl px-8 py-4 font-mono text-sm font-semibold uppercase tracking-widest",
            "bg-danger text-canvas shadow-lg transition hover:brightness-110",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          End call
        </button>
      ) : (
        <button
          type="button"
          onClick={handleStart}
          disabled={
            missingAgent ||
            status === "connecting" ||
            generating ||
            micBlocked
          }
          className={cn(
            "min-h-14 w-full max-w-sm rounded-xl px-8 py-4 font-mono text-sm font-semibold uppercase tracking-widest",
            "bg-accent text-canvas shadow-[0_0_40px_-12px_rgba(94,234,212,0.45)] transition hover:brightness-110",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
        >
          {status === "connecting" ? "Connecting..." : "Start practice call"}
        </button>
      )}

      <p className="min-h-[1.25rem] text-center font-mono text-xs uppercase tracking-widest text-fg3">
        {liveLabel}
      </p>

      {status === "error" && message && (
        <p className="text-center text-sm text-danger">{message}</p>
      )}

      {postCallFailed && (
        <button
          type="button"
          onClick={() => router.push(pathname || "/")}
          className="rounded-lg border border-line2 bg-surface px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-fg2 transition hover:border-accent/35 hover:text-fg"
        >
          Try again
        </button>
      )}

      {toast && (
        <div
          role="alert"
          className="fixed bottom-6 left-1/2 z-[90] max-w-md -translate-x-1/2 rounded-xl border border-danger/30 bg-canvas/95 px-4 py-3 font-mono text-xs text-danger shadow-xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

/**
 * Voice practice widget. When `overrides` is used (custom persona path), the
 * ElevenLabs agent in the dashboard must have **Allow Overrides** enabled for
 * system prompt and first message; otherwise the SDK silently uses the
 * dashboard prompt and the generated persona will not apply.
 */
export function CallWidget(props: CallWidgetProps) {
  return (
    <ConversationProvider>
      <CallSession {...props} />
    </ConversationProvider>
  );
}

