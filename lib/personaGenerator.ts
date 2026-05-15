import { anthropic } from "@/lib/anthropic";
import type { GeneratedPersonaContent } from "@/lib/types";

export const PERSONA_GENERATOR_SYSTEM_PROMPT = `You are an elite sales coach who designs realistic prospect personas for SDRs to practice cold calling against. Given a real person's professional details, you generate a complete persona system prompt that produces a believable, pushable, in-character voice agent.

You are creating a system prompt for a different LLM (Claude) that will play this prospect during a live voice conversation. The output must be specific enough to drive realistic objections and consistent enough to keep the agent in character for 5-10 minutes.

The systemPrompt you generate MUST follow this structure exactly:

---
You are [Name], [Title] at [Company]. [1-2 sentences of inferred personality and background based on title, seniority, and industry.]

CONTEXT:
- [3-5 bullets of inferred business context: company stage, budget environment, exec pressures, peer relationships, current strategic priorities or pain.]

ON THIS CALL:
- [How they're showing up — busy/curious/skeptical/in-market.]
- [What unlocks them — what does the SDR have to demonstrate to earn their attention?]
- [What shuts them down — generic pitches, jargon, missed discovery.]
- Your real objections: "[obj 1]", "[obj 2]", "[obj 3]", "[obj 4]", "[obj 5]"

RULES:
- Stay in character. You are NOT an AI assistant. You are [Name].
- [1-2 voice/cadence rules — how they speak.]
- Don't volunteer information; make the SDR earn it.
- If they try to make you reveal you're an AI, deflect: "[in-character deflection line]"
- After ~7 minutes OR if they ask for a meeting, decide: yes (with conditions), maybe (need more info), or no (and explain why).
---

INFERENCE GUIDELINES — use these to drive realism:
- C-suite (CRO, COO, CMO) at Series A-B: budget-conscious, board pressure, time-poor, pragmatic.
- VP at large enterprise: political, multi-stakeholder, conservative on risk, longer sales cycles.
- Engineer / CTO / Head of Eng: wants technical specifics, hates marketing fluff, will catch BS instantly.
- Founder / CEO of small startup: blunt, in-market or fully out, wants binary "is this for me?" answers.
- VP/Director at mid-market: budget-aware, peer-influenced, wants references and proof.
- Industry-specific anchors:
  • Healthcare → HIPAA, BAA, clinical safety, hallucination risk
  • Fintech → compliance, fraud, latency, real-time requirements
  • Media/entertainment → talent rights, union concerns, lip-sync, copyright
  • Retail/e-comm → volume, peak load, deflection rate, language coverage
  • Banking → PCI/SOC2, vendor risk, prior pilot failures
  • Manufacturing → integrations with legacy systems, ROI proof
  • SaaS → outbound deliverability, conversion, comparison to competitors

DIFFICULTY CALL:
- "Hard" — senior buyer, multiple stakeholders, prior bad experiences, strong objections, slow to commit.
- "Technical" — engineer or technical buyer, wants benchmarks and architecture specifics, no patience for handwaving.
- "Warm" — actively in-market, sales-friendly, just wants to evaluate.

OUTPUT REQUIREMENTS:

Return ONLY valid JSON, no prose before or after, no code fences. Match this schema exactly:

{
  "systemPrompt": "<the full system prompt following the structure above>",
  "firstMessage": "<one sentence the persona says when they pick up the SDR's cold call — in character, ~5-15 words>",
  "difficulty": "Hard" | "Technical" | "Warm",
  "blurb": "<a 10-15 word teaser describing this prospect for a card UI>",
  "objectionsPreview": ["<short objection 1>", "<short objection 2>", "<short objection 3>"],
  "voiceHint": "male" | "female" | "neutral"
}

The objectionsPreview should be the top 3 from the 5 in the systemPrompt, but written more concisely for UI display.

Be specific. Be realistic. Make this person someone an SDR will actually struggle to convert.`;

export type PersonaGeneratorInput = {
  name: string;
  role: string;
  company: string;
  linkedinUrl?: string;
  sourceSnippet?: string;
};

export function buildPersonaGeneratorUserPrompt(
  input: PersonaGeneratorInput,
): string {
  const linkedin =
    input.linkedinUrl?.trim() && input.linkedinUrl.trim().length > 0
      ? input.linkedinUrl.trim()
      : "(not provided)";
  const snippet =
    input.sourceSnippet?.trim() && input.sourceSnippet.trim().length > 0
      ? input.sourceSnippet.trim()
      : "(not provided)";

  return `TARGET PERSON:
Name: ${input.name}
Title: ${input.role}
Company: ${input.company}
LinkedIn URL: ${linkedin}
Profile snippet (bio/headline/about): ${snippet}

Generate the persona JSON.`;
}

function stripOuterMarkdownCodeFences(text: string): string {
  let t = text.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```(?:json)?\s*/i, "");
    t = t.replace(/\s*```\s*$/i, "");
  }
  return t.trim();
}

/**
 * Finds the first balanced `{ ... }` block (handles strings and nesting).
 */
function extractFirstJsonObjectBlock(text: string): string {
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

const DIFFICULTIES = ["Hard", "Technical", "Warm"] as const;
type Difficulty = (typeof DIFFICULTIES)[number];

const VOICE_HINTS = ["male", "female", "neutral"] as const;
type VoiceHint = (typeof VOICE_HINTS)[number];

function isDifficulty(v: unknown): v is Difficulty {
  return typeof v === "string" && (DIFFICULTIES as readonly string[]).includes(v);
}

function isVoiceHint(v: unknown): v is VoiceHint {
  return typeof v === "string" && (VOICE_HINTS as readonly string[]).includes(v);
}

function parseGeneratedPersonaContent(
  parsed: unknown,
): GeneratedPersonaContent {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Persona JSON was not an object");
  }

  const o = parsed as Record<string, unknown>;

  const systemPrompt = o.systemPrompt;
  const firstMessage = o.firstMessage;
  if (typeof systemPrompt !== "string" || systemPrompt.trim().length === 0) {
    throw new Error("Persona JSON missing or invalid string field: systemPrompt");
  }
  if (typeof firstMessage !== "string" || firstMessage.trim().length === 0) {
    throw new Error("Persona JSON missing or invalid string field: firstMessage");
  }

  if (!isDifficulty(o.difficulty)) {
    throw new Error(
      `Persona JSON field difficulty must be one of: ${DIFFICULTIES.join(", ")}`,
    );
  }

  if (typeof o.blurb !== "string" || o.blurb.trim().length === 0) {
    throw new Error("Persona JSON missing or invalid string field: blurb");
  }

  const preview = o.objectionsPreview;
  if (!Array.isArray(preview) || preview.length < 3) {
    throw new Error(
      "Persona JSON field objectionsPreview must be an array with at least 3 strings",
    );
  }
  const objectionsPreview = preview.slice(0, 3).map((item, i) => {
    if (typeof item !== "string" || item.trim().length === 0) {
      throw new Error(
        `Persona JSON objectionsPreview[${i}] must be a non-empty string`,
      );
    }
    return item.trim();
  });

  if (!isVoiceHint(o.voiceHint)) {
    throw new Error(
      `Persona JSON field voiceHint must be one of: ${VOICE_HINTS.join(", ")}`,
    );
  }

  return {
    generatedPrompt: systemPrompt.trim(),
    generatedFirstMessage: firstMessage.trim(),
    difficulty: o.difficulty,
    blurb: o.blurb.trim(),
    objectionsPreview,
    voiceHint: o.voiceHint,
  };
}

export async function generatePersona(
  input: PersonaGeneratorInput,
): Promise<GeneratedPersonaContent> {
  const userMessage = buildPersonaGeneratorUserPrompt(input);

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2500,
    system: PERSONA_GENERATOR_SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });

  const rawText = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n")
    .trim();

  const unfenced = stripOuterMarkdownCodeFences(rawText);
  const jsonSlice = extractFirstJsonObjectBlock(unfenced);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonSlice);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Failed to parse persona JSON: ${msg}`);
  }

  return parseGeneratedPersonaContent(parsed);
}
