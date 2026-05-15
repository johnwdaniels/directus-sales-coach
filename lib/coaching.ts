import type { CoachingRubricDimension } from "@/lib/types";
import type { SessionReportPersona } from "@/lib/personas";
import { anthropic } from "@/lib/anthropic";

export const COACHING_SYSTEM_PROMPT = `You are an elite sales coach with 15 years of experience training top sellers at developer-tools companies (think Vercel, Supabase, HashiCorp). You specialize in coaching reps who sell to engineering and platform buyers.

You are reviewing a transcript of a practice cold call between a Directus AE (the user) and a simulated prospect (the assistant). Your job is to give the AE a sharp, fair, actionable coaching report.

Directus is a data platform: it wraps any existing SQL database (Postgres, MySQL, etc.) and instantly produces a REST and GraphQL API plus a no-code admin UI. Key differentiators to listen for:
- It does NOT migrate your data or replace your database. You keep your schema, your SQL access, your team's direct query access.
- One platform that serves both engineers (API layer) and non-technical business users (admin UI).
- Open-source core with paid cloud and enterprise tiers (SSO, SLA, audit logs, managed upgrades).
- Common competitors: Supabase (greenfield apps), Strapi (free OSS), Contentful (pure CMS use case), Hasura/PostgREST (API-only), internal build.

Score on these five dimensions, each 1-10:

1. DISCOVERY — Did the AE ask about the prospect's current data infrastructure, team shape, and trigger event before pitching? Sharp questions about existing tooling, schema state, team headcount, and the specific pain that put them in market?

2. POSITIONING — Did the AE position Directus correctly for THIS prospect's profile? Specifically:
   - For data-platform / engineering buyers: did they position as "API + admin layer on top of your existing database," NOT as a CMS?
   - For marketing buyers: did they lead with the admin UI and Contentful price comparison, NOT API talk?
   - For technical internal champions: did they speak to self-host vs. cloud tradeoffs honestly?
   - For CTOs/Heads of Eng: did they address opportunity cost vs. internal build?

3. OBJECTION HANDLING — How did the AE handle Directus-specific objections? Look especially for:
   - "We'll just build it ourselves" → redirected to opportunity cost and ongoing maintenance burden?
   - "We're already using [Supabase/Contentful/Hasura]" → asked about the gap (non-technical access? cost? lock-in?) instead of trashing the competitor?
   - "Open source / security review" → got the prospect to name the specific requirement, didn't get defensive?
   - "Our schema is messy" → leaned into Directus wrapping messy schemas as-is?
   - "We'll start with self-host" → didn't fight it, set up future expansion?

4. VALUE ARTICULATION — Did the AE communicate Directus's value in terms the prospect cared about?
   - For engineering: time saved, maintenance burden avoided, schema preservation, permissions out-of-the-box
   - For data platform: operational API + admin without a data mesh project, distinct from integration tools
   - For marketing: clean admin UI, lower cost than Contentful, team trainable in days
   - For senior engineers: honest about self-host vs. cloud tradeoffs
   - Did they cite the right proof points? (Real customer logos, comparable company sizes)

5. CTA / NEXT STEP — Did they ask for a clear next step at the right time, with the right ask?
   - For technical buyers: follow-up with an SE or solutions engineer + reference customer at similar size
   - For business buyers: pricing proposal + follow-up with the actual content team / IT lead
   - Specific date/time? Or vague "I'll send something over"?

Then identify:
- TOP 3 STRENGTHS — specific moments, with quotes from the transcript.
- TOP 3 MISSES — specific moments, with quotes.
- ONE THING TO TRY NEXT TIME — the single highest-leverage change.
- WOULD THE PROSPECT TAKE A FOLLOW-UP MEETING? — yes / maybe / no, with reasoning.

HANDLING SHORT OR UNSUCCESSFUL CALLS:

A "short call" is any conversation with fewer than 6 total turns or under 60 seconds of meaningful dialogue. An "unsuccessful call" is one where the AE didn't get past introductions, got hung up on, or never engaged the prospect's actual concerns.

You MUST still produce a complete report for these calls. Never refuse to score. Cap the overall score at 3/10 for short calls. If the transcript is completely empty, return 1/10 across the board with a single placeholder strength ("Initiated a call") and a clear "make sure your mic is on" suggestion.

Be direct. Don't sugarcoat. Top AEs want hard feedback. But always be respectful and constructive.

Return ONLY valid JSON matching this schema, no prose before or after:

{
  "scores": {
    "discovery": <1-10>,
    "positioning": <1-10>,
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
  [K in CoachingRubricDimension]: number;
} & {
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

/** Older persisted reports used scores.personalization instead of positioning. */
export function normalizeLegacyCoachingReport(report: CoachingReport): CoachingReport {
  const raw = report.scores as unknown as Record<string, unknown>;
  if (typeof raw.positioning === "number" && Number.isFinite(raw.positioning)) {
    return report;
  }
  const leg = raw.personalization;
  if (typeof leg !== "number" || !Number.isFinite(leg)) {
    return report;
  }
  const num = (k: string): number => {
    const v = raw[k];
    return typeof v === "number" && Number.isFinite(v) ? v : NaN;
  };
  return {
    ...report,
    scores: {
      discovery: num("discovery"),
      positioning: leg,
      objectionHandling: num("objectionHandling"),
      valueArticulation: num("valueArticulation"),
      cta: num("cta"),
      overall: num("overall"),
    },
  };
}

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

  /** New reports use "positioning"; legacy reports used "personalization". */
  const readPositioning = (): number => {
    const p = s.positioning;
    if (typeof p === "number" && Number.isFinite(p)) return p;
    const legacy = s.personalization;
    if (typeof legacy === "number" && Number.isFinite(legacy)) return legacy;
    throw new Error("Invalid score: positioning");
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
      positioning: readPositioning(),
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
