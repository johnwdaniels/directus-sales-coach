const ELEVENLABS_CONVERSATION_URL =
  "https://api.elevenlabs.io/v1/convai/conversations";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getApiKey(): string {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is not set");
  }
  return apiKey;
}

function getMessages(data: Record<string, unknown>): Array<Record<string, unknown>> {
  const transcript = data.transcript;
  const messages = data.messages;
  if (Array.isArray(transcript)) {
    return transcript.filter(
      (x): x is Record<string, unknown> => !!x && typeof x === "object",
    );
  }
  if (Array.isArray(messages)) {
    return messages.filter(
      (x): x is Record<string, unknown> => !!x && typeof x === "object",
    );
  }
  return [];
}

/** Plain text for one ConvAI transcript row (handles multivoice / fallbacks). */
function transcriptEntryText(m: Record<string, unknown>): string {
  for (const key of ["message", "text", "content"] as const) {
    const v = m[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  const orig = m.original_message;
  if (typeof orig === "string" && orig.trim()) return orig.trim();

  const mv = m.multivoice_message;
  if (mv && typeof mv === "object" && mv !== null && "parts" in mv) {
    const parts = (mv as { parts?: unknown }).parts;
    if (Array.isArray(parts)) {
      const texts = parts
        .map((p) => {
          if (!p || typeof p !== "object") return "";
          const t = (p as { text?: unknown }).text;
          return typeof t === "string" ? t.trim() : "";
        })
        .filter(Boolean);
      if (texts.length) return texts.join(" ");
    }
  }
  return "";
}

function formatMessages(messages: Array<Record<string, unknown>>): string {
  return messages
    .map((m) => {
      const roleRaw = String(m.role ?? "").toLowerCase();
      const role =
        roleRaw === "user" || roleRaw === "human" ? "SDR" : "PROSPECT";
      const text = transcriptEntryText(m);
      return `${role}: ${text}`;
    })
    .filter((line) => line.split(": ")[1]?.trim())
    .join("\n");
}

export async function fetchConversationRaw(conversationId: string): Promise<unknown> {
  const res = await fetch(
    `${ELEVENLABS_CONVERSATION_URL}/${encodeURIComponent(conversationId)}`,
    {
      headers: {
        "xi-api-key": getApiKey(),
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  const text = await res.text();
  if (!res.ok) {
    throw new Error(
      `ElevenLabs GET conversation failed (${res.status}): ${text.slice(0, 500)}`,
    );
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`ElevenLabs response was not JSON: ${text.slice(0, 200)}`);
  }
}

export async function fetchTranscript(conversationId: string): Promise<{
  transcript: string;
  turnCount: number;
  rawData: unknown;
}> {
  const MAX_ATTEMPTS = 12;
  const INITIAL_DELAY = 2000;
  const POLL_INTERVAL = 2000;

  await sleep(INITIAL_DELAY);

  let lastResponse: Record<string, unknown> | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const res = await fetch(
      `${ELEVENLABS_CONVERSATION_URL}/${encodeURIComponent(conversationId)}`,
      {
        headers: {
          "xi-api-key": getApiKey(),
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    if (!res.ok) {
      console.error(
        `[fetchTranscript] HTTP ${res.status} on attempt ${attempt}:`,
        await res.text(),
      );
      await sleep(POLL_INTERVAL);
      continue;
    }

    const data = (await res.json()) as Record<string, unknown>;
    lastResponse = data;

    const statusRaw = data.status ?? data.conversation_status;
    const status = typeof statusRaw === "string" ? statusRaw.toLowerCase() : "";
    const messages = getMessages(data);

    console.log(
      `[fetchTranscript] attempt ${attempt}: status=${status || "(none)"}, messages=${messages.length}`,
    );

    const terminal =
      status === "done" ||
      status === "completed" ||
      status === "failed" ||
      status.length === 0;

    if (messages.length > 0 && terminal) {
      return {
        transcript: formatMessages(messages),
        turnCount: messages.length,
        rawData: data,
      };
    }

    await sleep(POLL_INTERVAL);
  }

  console.warn(
    "[fetchTranscript] exhausted retries; returning best-effort. Last status:",
    lastResponse?.status ?? lastResponse?.conversation_status,
  );
  const messages = lastResponse ? getMessages(lastResponse) : [];
  return {
    transcript: formatMessages(messages),
    turnCount: messages.length,
    rawData: lastResponse,
  };
}
