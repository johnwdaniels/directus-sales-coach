export type PersonaId =
  | "banking"
  | "fintech"
  | "media"
  | "healthcare"
  | "saas";

export type Persona = {
  id: PersonaId;
  name: string;
  role: string;
  difficulty: string;
  blurb: string;
  agentId: string;
  emoji: string;
};

/** Persisted on coaching reports — static or custom practice persona. */
export type SessionReportPersona = {
  id: string;
  name: string;
  role: string;
  difficulty: string;
  blurb: string;
  agentId: string;
  emoji: string;
};

export const PERSONAS: readonly Persona[] = [
  {
    id: "banking",
    name: "Marcus Reilly",
    role: "VP CX, Hartford Trust (regional bank, 4.2k employees)",
    difficulty: "Hard",
    blurb: "Skeptical. Two failed AI pilots. Compliance-anchored.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_BANKING ?? "",
    emoji: "🏦",
  },
  {
    id: "fintech",
    name: "Priya Shah",
    role: "Head of Engineering, Stride (Series B fintech)",
    difficulty: "Technical",
    blurb: "Technical, evaluating Vapi. Will catch BS instantly.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_FINTECH ?? "",
    emoji: "🧪",
  },
  {
    id: "media",
    name: "Anna Lindqvist",
    role: "Head of Localization, Northstar Media",
    difficulty: "Hard",
    blurb: "Veteran, protective of voice actors, CEO mandate.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_MEDIA ?? "",
    emoji: "🎬",
  },
  {
    id: "healthcare",
    name: "David Chen",
    role: "COO, Lumen Health (Series A healthtech)",
    difficulty: "Hard",
    blurb: "HIPAA-anchored. Won't engage without compliance discussion.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_HEALTHCARE ?? "",
    emoji: "🏥",
  },
  {
    id: "saas",
    name: "Tomás Rivera",
    role: "CRO, FieldOps (SMB SaaS)",
    difficulty: "Warm",
    blurb: "In-market. Comparing to Bland & 11x. Wants commercial answers.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_SAAS ?? "",
    emoji: "📈",
  },
];

/** True when this snapshot is from a custom persona (not one of the five built-ins). */
export function isCustomSessionPersona(persona: SessionReportPersona): boolean {
  return !PERSONAS.some((p) => p.id === persona.id);
}
