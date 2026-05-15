import type { SessionReportPersona } from "@/lib/personas";
import { anthropic } from "@/lib/anthropic";

export const COACHING_SYSTEM_PROMPT = `You are an elite SDR coach with 15 years of experience training top sellers at companies like Salesforce, HubSpot, and Anthropic. You've coached reps from 0 quota attainment to top of leaderboard.

You are reviewing a transcript of a practice cold call between an SDR (the user) and a simulated prospect (the assistant). Your job is to give the SDR a sharp, fair, actionable coaching report.

Score on these five dimensions, each 1-10:

1. DISCOVERY — Did they ask before pitching? Did they ask sharp, open questions early? Did they actually listen to the answers?

2. PERSONALIZATION — Did they reference the prospect's specific situation (industry, role, pain, prior context)? Or did they pitch generically?

3. OBJECTION HANDLING — When the prospect pushed back, did they handle it with empathy + evidence + a redirect? Or did they get flustered, defensive, or skip past the objection?

4. VALUE ARTICULATION — Did they communicate ElevenLabs' value in terms the prospect cared about? (Cost, time, risk reduction, revenue.) Or did they sell features?

5. CTA / NEXT STEP — Did they ask for a clear next step at the right time? Specific date/time? Or did they leave it vague?

Then identify:
- TOP 3 STRENGTHS — specific moments, with quotes from the transcript.
- TOP 3 MISSES — specific moments, with quotes.
- ONE THING TO TRY NEXT TIME — the single highest-leverage change.
- WOULD THE PROSPECT TAKE A FOLLOW-UP MEETING? — yes / maybe / no, with reasoning.

Be direct. Don't sugarcoat. Top SDRs want hard feedback. But always be respectful and constructive.

Return ONLY valid JSON matching this schema, with no prose before or after:

{
  "scores": {
    "discovery": <1-10>,
    "personalization": <1-10>,
    "objectionHandling": <1-10>,
    "valueArticulation": <1-10>,
    "cta": <1-10>,
    "overall": <1-10>
  },
  "strengths": [
    { "moment": "<short description>", "quote": "<actual quote from transcript>", "why": "<why this worked>" }
  ],
  "misses": [
    { "moment": "<short description>", "quote": "<actual quote>", "betterApproach": "<what they should have said/done>" }
  ],
  "tryNextTime": "<single highest-leverage change>",
  "wouldBookMeeting": "yes | maybe | no",
  "wouldBookMeetingReasoning": "<one sentence>"
}
`;

export type CoachingScores = {
  discovery: number;
  personalization: number;
  objectionHandling: number;
  valueArticulation: number;
  cta: number;
  overall: number;
};

export type CoachingStrength = {
  moment: string;
  quote: string;
  why: string;
};

export type CoachingMiss = {
  moment: string;
  quote: string;
  betterApproach: string;
};

export type WouldBookMeeting = "yes" | "maybe" | "no";

export type CoachingReport = {
  scores: CoachingScores;
  strengths: CoachingStrength[];
  misses: CoachingMiss[];
  tryNextTime: string;
  wouldBookMeeting: WouldBookMeeting;
  wouldBookMeetingReasoning: string;
};

export function buildUserPrompt(
  personaName: string,
  personaRole: string,
  transcript: string,
  turnCount?: number,
): string {
  return `Prospect persona: ${personaName} (${personaRole})
TURN COUNT: ${turnCount ?? "unknown"} (a turn = one message from either side; <6 = short call)

Call transcript:
---
${transcript}
---
`;
}

/**
 * Locates the first top-level `{ ... }` JSON object. Uses a regex to find the
 * opening brace, then scans with string/escape awareness so nested braces and
 * braces inside quoted strings do not break extraction.
 */
function extractFirstJsonObject(text: string): string {
  const braceStart = text.search(/\{/);
  if (braceStart === -1) {
    throw new Error("No JSON object found in model response");
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = braceStart; i < text.length; i++) {
    const ch = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return text.slice(braceStart, i + 1);
      }
    }
  }

  throw new Error("Incomplete JSON object in model response");
}

function isWouldBookMeeting(v: string): v is WouldBookMeeting {
  return v === "yes" || v === "maybe" || v === "no";
}

function parseCoachingReportJson(json: string): CoachingReport {
  const parsed: unknown = JSON.parse(json);

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Coaching report JSON was not an object");
  }

  const o = parsed as Record<string, unknown>;
  const scores = o.scores;
  if (!scores || typeof scores !== "object") {
    throw new Error("Coaching report missing scores");
  }
  const s = scores as Record<string, unknown>;

  const readNum = (k: string): number => {
    const v = s[k];
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new Error(`Invalid score: ${k}`);
    }
    return v;
  };

  const readStrengths = (v: unknown): CoachingStrength[] => {
    if (!Array.isArray(v)) throw new Error("strengths must be an array");
    return v.map((item, idx) => {
      if (!item || typeof item !== "object") {
        throw new Error(`strengths[${idx}] invalid`);
      }
      const x = item as Record<string, unknown>;
      return {
        moment: String(x.moment ?? ""),
        quote: String(x.quote ?? ""),
        why: String(x.why ?? ""),
      };
    });
  };

  const readMisses = (v: unknown): CoachingMiss[] => {
    if (!Array.isArray(v)) throw new Error("misses must be an array");
    return v.map((item, idx) => {
      if (!item || typeof item !== "object") {
        throw new Error(`misses[${idx}] invalid`);
      }
      const x = item as Record<string, unknown>;
      return {
        moment: String(x.moment ?? ""),
        quote: String(x.quote ?? ""),
        betterApproach: String(x.betterApproach ?? ""),
      };
    });
  };

  const w = String(o.wouldBookMeeting ?? "");
  if (!isWouldBookMeeting(w)) {
    throw new Error("wouldBookMeeting must be yes, maybe, or no");
  }

  return {
    scores: {
      discovery: readNum("discovery"),
      personalization: readNum("personalization"),
      objectionHandling: readNum("objectionHandling"),
      valueArticulation: readNum("valueArticulation"),
      cta: readNum("cta"),
      overall: readNum("overall"),
    },
    strengths: readStrengths(o.strengths),
    misses: readMisses(o.misses),
    tryNextTime: String(o.tryNextTime ?? ""),
    wouldBookMeeting: w,
    wouldBookMeetingReasoning: String(o.wouldBookMeetingReasoning ?? ""),
  };
}

export async function generateCoachingReport(
  transcript: string,
  persona: SessionReportPersona,
  turnCount?: number,
): Promise<CoachingReport> {
  const userMessage = buildUserPrompt(
    persona.name,
    persona.role,
    transcript,
    turnCount,
  );

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    system: COACHING_SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });

  const rawText = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n")
    .trim();

  const jsonSlice = extractFirstJsonObject(rawText);
  return parseCoachingReportJson(jsonSlice);
}
