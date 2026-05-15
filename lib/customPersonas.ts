import { getSupabaseServiceRoleClient } from "@/lib/storage";
import type { CustomPersona, GeneratedPersonaContent } from "@/lib/types";

const TABLE = "custom_personas";

type CustomPersonaRow = {
  id: string;
  name: string;
  role: string;
  company: string;
  linkedin_url: string | null;
  source_snippet: string | null;
  generated_prompt: string;
  generated_first_message: string;
  difficulty: string;
  blurb: string;
  objections_preview: unknown;
  voice_hint: string | null;
  created_at: string;
};

function isDifficulty(
  v: string,
): v is CustomPersona["difficulty"] {
  return v === "Hard" || v === "Technical" || v === "Warm";
}

function isVoiceHint(
  v: string | null,
): v is NonNullable<CustomPersona["voiceHint"]> {
  return v === "male" || v === "female" || v === "neutral";
}

function readObjectionsPreview(value: unknown): string[] {
  if (!Array.isArray(value)) {
    throw new Error("custom_personas.objections_preview must be a JSON array");
  }
  return value.map((item, i) => {
    if (typeof item !== "string") {
      throw new Error(
        `custom_personas.objections_preview[${i}] must be a string`,
      );
    }
    return item;
  });
}

function rowToCustomPersona(row: CustomPersonaRow): CustomPersona {
  if (!isDifficulty(row.difficulty)) {
    throw new Error(`Invalid difficulty in row ${row.id}: ${row.difficulty}`);
  }

  const objectionsPreview = readObjectionsPreview(row.objections_preview);

  const base: CustomPersona = {
    id: row.id,
    name: row.name,
    role: row.role,
    company: row.company,
    generatedPrompt: row.generated_prompt,
    generatedFirstMessage: row.generated_first_message,
    difficulty: row.difficulty,
    blurb: row.blurb,
    objectionsPreview,
    createdAt: row.created_at,
  };

  if (row.linkedin_url != null && row.linkedin_url !== "") {
    base.linkedinUrl = row.linkedin_url;
  }
  if (row.source_snippet != null && row.source_snippet !== "") {
    base.sourceSnippet = row.source_snippet;
  }
  if (row.voice_hint != null && isVoiceHint(row.voice_hint)) {
    base.voiceHint = row.voice_hint;
  }

  return base;
}

export async function createCustomPersona(input: {
  name: string;
  role: string;
  company: string;
  linkedinUrl?: string;
  sourceSnippet?: string;
  generated: GeneratedPersonaContent;
}): Promise<CustomPersona> {
  const client = getSupabaseServiceRoleClient();
  if (!client) {
    throw new Error(
      "Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required to save custom personas)",
    );
  }

  const id = `cp_${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();

  const insertRow = {
    id,
    name: input.name,
    role: input.role,
    company: input.company,
    linkedin_url: input.linkedinUrl?.trim() || null,
    source_snippet: input.sourceSnippet?.trim() || null,
    generated_prompt: input.generated.generatedPrompt,
    generated_first_message: input.generated.generatedFirstMessage,
    difficulty: input.generated.difficulty,
    blurb: input.generated.blurb,
    objections_preview: input.generated.objectionsPreview,
    voice_hint: input.generated.voiceHint ?? null,
    created_at: createdAt,
  };

  const { data, error } = await client
    .from(TABLE)
    .insert(insertRow)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to insert custom persona: ${error.message}`);
  }

  if (!data || typeof data !== "object") {
    throw new Error("Insert returned no row");
  }

  return rowToCustomPersona(data as CustomPersonaRow);
}

export type RecentCustomPersonaListItem = {
  id: string;
  name: string;
  role: string;
  company: string;
  difficulty: CustomPersona["difficulty"];
  createdAt: string;
};

type RecentRow = Pick<
  CustomPersonaRow,
  "id" | "name" | "role" | "company" | "difficulty" | "created_at"
>;

function rowToRecentListItem(row: RecentRow): RecentCustomPersonaListItem | null {
  if (!isDifficulty(row.difficulty)) return null;
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    company: row.company,
    difficulty: row.difficulty,
    createdAt: row.created_at,
  };
}

/**
 * Most recent custom personas for the landing page (newest first).
 * Returns an empty array when Supabase is not configured or on read error.
 */
export async function listRecentCustomPersonas(
  limit = 6,
): Promise<RecentCustomPersonaListItem[]> {
  const client = getSupabaseServiceRoleClient();
  if (!client) {
    return [];
  }

  const { data, error } = await client
    .from(TABLE)
    .select("id, name, role, company, difficulty, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[customPersonas] listRecentCustomPersonas:", error.message);
    return [];
  }

  if (!Array.isArray(data)) {
    return [];
  }

  const out: RecentCustomPersonaListItem[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;
    const mapped = rowToRecentListItem(raw as RecentRow);
    if (mapped) out.push(mapped);
  }
  return out;
}

export async function getCustomPersona(
  id: string,
): Promise<CustomPersona | null> {
  const client = getSupabaseServiceRoleClient();
  if (!client) {
    return null;
  }

  const { data, error } = await client
    .from(TABLE)
    .select()
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch custom persona: ${error.message}`);
  }

  if (!data || typeof data !== "object") {
    return null;
  }

  try {
    return rowToCustomPersona(data as CustomPersonaRow);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Invalid custom persona row: ${msg}`);
  }
}
