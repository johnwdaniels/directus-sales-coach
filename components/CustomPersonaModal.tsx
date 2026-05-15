"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";

const STATUS_MESSAGES = [
  "Studying your prospect...",
  "Inferring their pain points...",
  "Drafting their objections...",
  "Setting up the call...",
] as const;

type FieldKey = "name" | "role" | "company";

type ApiErrorPayload = {
  error?: string;
  fields?: FieldKey[];
};

type CustomPersonaModalProps = {
  open: boolean;
  onClose: () => void;
};

const SLOW_AFTER_MS = 25_000;

export function CustomPersonaModal({ open, onClose }: CustomPersonaModalProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [sourceSnippet, setSourceSnippet] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slowWarning, setSlowWarning] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Set<FieldKey>>(new Set());
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null,
  );
  const [generationRetry, setGenerationRetry] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canSubmit = useMemo(() => {
    return (
      name.trim().length > 0 &&
      role.trim().length > 0 &&
      company.trim().length > 0
    );
  }, [name, role, company]);

  const clearTimers = useCallback(() => {
    if (slowTimerRef.current != null) {
      clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
  }, []);

  const resetForm = useCallback(() => {
    setName("");
    setRole("");
    setCompany("");
    setLinkedinUrl("");
    setSourceSnippet("");
    setSubmitting(false);
    setSlowWarning(false);
    setStatusIndex(0);
    setFieldErrors(new Set());
    setValidationMessage(null);
    setGenerationRetry(false);
    setServerError(null);
    clearTimers();
    abortRef.current?.abort();
    abortRef.current = null;
  }, [clearTimers]);

  const cancelGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    clearTimers();
    setSubmitting(false);
    setSlowWarning(false);
    setStatusIndex(0);
  }, [clearTimers]);

  useEffect(() => {
    if (!open) {
      resetForm();
      return;
    }
    setFieldErrors(new Set());
    setValidationMessage(null);
    setGenerationRetry(false);
    setServerError(null);
    setSubmitting(false);
    setSlowWarning(false);
    setStatusIndex(0);
    clearTimers();
  }, [open, resetForm, clearTimers]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !submitting) return;
    const id = window.setInterval(() => {
      setStatusIndex((i) => (i + 1) % STATUS_MESSAGES.length);
    }, 2000);
    return () => window.clearInterval(id);
  }, [open, submitting]);

  useEffect(() => {
    if (!open || !submitting) return;
    slowTimerRef.current = setTimeout(() => {
      setSlowWarning(true);
    }, SLOW_AFTER_MS);
    return () => {
      if (slowTimerRef.current != null) {
        clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      }
    };
  }, [open, submitting]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (submitting) cancelGeneration();
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting, cancelGeneration]);

  const handleBackdropPointerDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (submitting) cancelGeneration();
    else onClose();
  };

  const performSubmit = useCallback(async () => {
    if (!canSubmit) return;

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setSubmitting(true);
    setSlowWarning(false);
    setStatusIndex(0);
    setFieldErrors(new Set());
    setValidationMessage(null);
    setGenerationRetry(false);
    setServerError(null);

    try {
      const res = await fetch("/api/generate-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify({
          name: name.trim(),
          role: role.trim(),
          company: company.trim(),
          ...(linkedinUrl.trim() ? { linkedinUrl: linkedinUrl.trim() } : {}),
          ...(sourceSnippet.trim() ? { sourceSnippet: sourceSnippet.trim() } : {}),
        }),
      });

      let data: ApiErrorPayload & { customPersonaId?: string };
      try {
        const text = await res.text();
        if (!text.trim()) {
          throw new Error("empty");
        }
        data = JSON.parse(text) as typeof data;
      } catch {
        setGenerationRetry(true);
        setServerError(
          "Could not read the server response. Check the terminal for errors and try again.",
        );
        setSubmitting(false);
        clearTimers();
        return;
      }

      if (res.status === 400) {
        const raw = data.fields;
        const fieldsList = Array.isArray(raw)
          ? raw.filter((f): f is FieldKey => f === "name" || f === "role" || f === "company")
          : [];
        setFieldErrors(new Set(fieldsList));
        setValidationMessage(
          typeof data.error === "string"
            ? data.error
            : "Please fix the highlighted fields.",
        );
        setSubmitting(false);
        clearTimers();
        return;
      }

      if (!res.ok) {
        const msg =
          typeof data.error === "string" && data.error.trim().length > 0
            ? data.error
            : `Request failed (${res.status}). Try again or check the server log.`;
        setServerError(msg);
        setGenerationRetry(true);
        setSubmitting(false);
        clearTimers();
        return;
      }

      if (
        typeof data.customPersonaId !== "string" ||
        data.customPersonaId.length === 0
      ) {
        setServerError("The server did not return a persona id. Try again.");
        setGenerationRetry(true);
        setSubmitting(false);
        clearTimers();
        return;
      }

      clearTimers();
      setSubmitting(false);
      setSlowWarning(false);
      onClose();
      router.push(`/practice/custom/${data.customPersonaId}`);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        return;
      }
      setServerError("Something went wrong. Try again.");
      setGenerationRetry(true);
      setSubmitting(false);
      clearTimers();
    }
  }, [
    canSubmit,
    name,
    role,
    company,
    linkedinUrl,
    sourceSnippet,
    router,
    onClose,
    clearTimers,
  ]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || submitting) return;
    void performSubmit();
  }

  const labelClass =
    "mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-fg2";

  const inputRing = (key: FieldKey) =>
    fieldErrors.has(key)
      ? "border-danger/60 focus:border-danger/70 focus:ring-danger/25"
      : "border-line focus:border-accent/50 focus:ring-accent/20";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={handleBackdropPointerDown}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="custom-persona-modal-title"
            className={cn(
              "relative max-h-[min(90vh,900px)] w-full max-w-2xl overflow-y-auto rounded-xl border border-line2",
              "bg-slate-950/90 p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_-20px_rgba(0,0,0,0.65)]",
            )}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => (submitting ? cancelGeneration() : onClose())}
              className="absolute right-5 top-5 rounded-lg p-2 text-fg2 transition hover:bg-white/5 hover:text-fg"
              aria-label={submitting ? "Cancel generation" : "Close"}
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>

            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">
              // BUILD YOUR PROSPECT
            </p>
            <h2
              id="custom-persona-modal-title"
              className="mt-2 pr-10 text-2xl font-semibold tracking-tight text-fg"
            >
              Who are we calling?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-fg2">
              Drop in a real person — Claude will turn them into a prospect.
            </p>

            <AnimatePresence mode="wait">
              {submitting ? (
                <motion.div
                  key="generating"
                  className="mt-10 flex flex-col items-center justify-center py-6"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="relative flex h-24 w-24 items-center justify-center">
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-accent/20"
                      aria-hidden
                    />
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-transparent border-t-accent border-r-accent/50"
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 1.1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      aria-hidden
                    />
                    <span className="relative text-2xl text-accent/90" aria-hidden>
                      ✦
                    </span>
                  </div>
                  <p className="mt-8 text-center text-lg font-semibold tracking-tight text-fg">
                    Generating prospect...
                  </p>
                  <AnimatePresence mode="wait">
                    {!slowWarning ? (
                      <motion.p
                        key={STATUS_MESSAGES[statusIndex]}
                        className="mt-4 min-h-[3rem] max-w-md text-center text-sm leading-relaxed text-fg2"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.35 }}
                      >
                        {STATUS_MESSAGES[statusIndex]}
                      </motion.p>
                    ) : (
                      <motion.div
                        key="slow"
                        className="mt-4 flex max-w-md flex-col items-center gap-4 text-center"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.35 }}
                      >
                        <p className="text-sm leading-relaxed text-fg2">
                          Still working — this is taking longer than usual...
                        </p>
                        <button
                          type="button"
                          onClick={cancelGeneration}
                          className="rounded-lg border border-line2 bg-surface px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-fg2 transition hover:border-accent/40 hover:text-fg"
                        >
                          Cancel
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  className="mt-8 space-y-6"
                  onSubmit={handleSubmit}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  {validationMessage && (
                    <p
                      className={cn(
                        "rounded-lg border px-4 py-3 text-sm",
                        fieldErrors.size > 0
                          ? "border-danger/30 bg-danger/10 text-danger"
                          : "border-warn/25 bg-warn/5 text-fg2",
                      )}
                    >
                      {validationMessage}
                    </p>
                  )}

                  {generationRetry && (
                    <div className="space-y-4 rounded-lg border border-line2 bg-surface/80 px-4 py-4">
                      {serverError && (
                        <p className="text-center text-sm leading-relaxed text-danger">
                          {serverError}
                        </p>
                      )}
                      <p className="text-center text-sm leading-relaxed text-fg2">
                        {serverError
                          ? "Fix the issue above if you can, then try again."
                          : "Something went wrong generating this prospect. Try again."}
                      </p>
                      <button
                        type="button"
                        onClick={() => void performSubmit()}
                        disabled={!canSubmit}
                        className="flex w-full justify-center rounded-lg border border-accent/40 bg-accent/15 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-accent transition hover:bg-accent/25 disabled:opacity-40"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  <div>
                    <label htmlFor="cp-name" className={labelClass}>
                      Name
                    </label>
                    <input
                      id="cp-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Sarah Chen"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setFieldErrors((prev) => {
                          const n = new Set(prev);
                          n.delete("name");
                          return n;
                        });
                        setValidationMessage(null);
                        setGenerationRetry(false);
                      }}
                      className={cn(
                        "w-full rounded-lg border bg-surface px-4 py-3 text-fg placeholder:text-fg3",
                        "outline-none transition focus:ring-2",
                        inputRing("name"),
                      )}
                    />
                  </div>

                  <div>
                    <label htmlFor="cp-role" className={labelClass}>
                      Job Title
                    </label>
                    <input
                      id="cp-role"
                      name="role"
                      type="text"
                      required
                      placeholder="VP of Customer Success"
                      value={role}
                      onChange={(e) => {
                        setRole(e.target.value);
                        setFieldErrors((prev) => {
                          const n = new Set(prev);
                          n.delete("role");
                          return n;
                        });
                        setValidationMessage(null);
                        setGenerationRetry(false);
                      }}
                      className={cn(
                        "w-full rounded-lg border bg-surface px-4 py-3 text-fg placeholder:text-fg3",
                        "outline-none transition focus:ring-2",
                        inputRing("role"),
                      )}
                    />
                  </div>

                  <div>
                    <label htmlFor="cp-company" className={labelClass}>
                      Company
                    </label>
                    <input
                      id="cp-company"
                      name="company"
                      type="text"
                      required
                      placeholder="Datadog"
                      value={company}
                      onChange={(e) => {
                        setCompany(e.target.value);
                        setFieldErrors((prev) => {
                          const n = new Set(prev);
                          n.delete("company");
                          return n;
                        });
                        setValidationMessage(null);
                        setGenerationRetry(false);
                      }}
                      className={cn(
                        "w-full rounded-lg border bg-surface px-4 py-3 text-fg placeholder:text-fg3",
                        "outline-none transition focus:ring-2",
                        inputRing("company"),
                      )}
                    />
                  </div>

                  <div>
                    <label htmlFor="cp-linkedin" className={labelClass}>
                      LinkedIn URL
                    </label>
                    <input
                      id="cp-linkedin"
                      name="linkedinUrl"
                      type="url"
                      inputMode="url"
                      placeholder="https://linkedin.com/in/..."
                      value={linkedinUrl}
                      onChange={(e) => {
                        setLinkedinUrl(e.target.value);
                        setGenerationRetry(false);
                      }}
                      className={cn(
                        "w-full rounded-lg border border-line bg-surface px-4 py-3 text-fg placeholder:text-fg3",
                        "outline-none transition focus:border-accent/50 focus:ring-2 focus:ring-accent/20",
                      )}
                    />
                  </div>

                  <div>
                    <label htmlFor="cp-snippet" className={labelClass}>
                      Profile snippet
                    </label>
                    <textarea
                      id="cp-snippet"
                      name="sourceSnippet"
                      rows={4}
                      placeholder="Optional — paste their LinkedIn About section, headline, or any bio details. The more context, the more realistic your practice partner."
                      value={sourceSnippet}
                      onChange={(e) => {
                        setSourceSnippet(e.target.value);
                        setGenerationRetry(false);
                      }}
                      className={cn(
                        "w-full resize-y rounded-lg border border-line bg-surface px-4 py-3 text-fg placeholder:text-fg3",
                        "outline-none transition focus:border-accent/50 focus:ring-2 focus:ring-accent/20",
                      )}
                    />
                    <p className="mt-2 text-xs leading-relaxed text-fg3">
                      Paste manually — we don&apos;t scrape LinkedIn (their ToS,
                      plus it&apos;s unreliable). The more you give us, the better
                      the result.
                    </p>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className={cn(
                        "inline-flex w-full items-center justify-center gap-2 rounded-lg border border-accent/40",
                        "bg-accent/15 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent",
                        "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] transition",
                        "hover:bg-accent/25 hover:border-accent/55 disabled:pointer-events-none disabled:opacity-40",
                        "md:w-auto md:min-w-[240px]",
                      )}
                    >
                      <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
                      GENERATE PROSPECT
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
