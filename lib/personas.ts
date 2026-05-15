export type PersonaId =
  | "saas_eng"
  | "startup_cto"
  | "enterprise_data"
  | "engineer"
  | "marketing";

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
    id: "saas_eng",
    name: "Alex Chen",
    role: "Head of Engineering, Lumen Ops (400-person FinOps SaaS)",
    difficulty: "Hard",
    blurb:
      "Engineering is the bottleneck for every internal data request. Skeptical of new infra.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_SAAS_ENG ?? "",
    emoji: "💻",
  },
  {
    id: "startup_cto",
    name: "Maria Santos",
    role: "CTO, Foundry (90-person Series C construction tech)",
    difficulty: "Hard",
    blurb:
      "Inherited a Django admin held together with tape. Burned before by Directus's earlier maturity.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_STARTUP_CTO ?? "",
    emoji: "🏗️",
  },
  {
    id: "enterprise_data",
    name: "Derek Okafor",
    role:
      "Director of Data Platform, Caswell Industries (2,500-person manufacturer)",
    difficulty: "Hard",
    blurb:
      "Thinks this is a CMS pitch. Owns MuleSoft. Reposition or lose him.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_ENTERPRISE_DATA ?? "",
    emoji: "🏭",
  },
  {
    id: "engineer",
    name: "Priya Nair",
    role: "Senior SWE, Mosaic Media (600-person digital publisher)",
    difficulty: "Technical",
    blurb:
      "Already self-hosted. Wants $30k for cloud. Will catch BS instantly.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_ENGINEER ?? "",
    emoji: "🛠️",
  },
  {
    id: "marketing",
    name: "Tom Brewer",
    role: "VP Marketing, Northpoint Goods (800-person retail brand)",
    difficulty: "Warm",
    blurb: "Sick of Contentful costs. Non-technical. Show him the admin UI.",
    agentId: process.env.NEXT_PUBLIC_AGENT_ID_MARKETING ?? "",
    emoji: "🛍️",
  },
];

/** True when this snapshot is from a custom persona (not one of the five built-ins). */
export function isCustomSessionPersona(persona: SessionReportPersona): boolean {
  return !PERSONAS.some((p) => p.id === persona.id);
}
