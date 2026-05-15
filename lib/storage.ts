/**
 * Server-only persistence for coaching reports.
 *
 * Uses the Supabase service role for writes (never the anon key). Do not import
 * this module from Client Components — `SUPABASE_SERVICE_ROLE_KEY` must never
 * ship to the browser.
 *
 * Env (Vercel Supabase integration naming):
 * - NEXT_PUBLIC_SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const REPORT_PREFIX = "sdr-coach:report:";

/** Postgres table — `reports` in Supabase (see README). */
const REPORTS_TABLE = "reports";

const MEMORY_GLOBAL_KEY = "__sdr_coach_report_store_v1__" as const;

function getMemoryStore(): Map<string, unknown> {
  const g = globalThis as unknown as Record<string, Map<string, unknown>>;
  if (!g[MEMORY_GLOBAL_KEY]) {
    g[MEMORY_GLOBAL_KEY] = new Map();
  }
  return g[MEMORY_GLOBAL_KEY];
}

function isPlaceholderUrl(url: string): boolean {
  const u = url.toLowerCase();
  return (
    u.includes("your-project") ||
    u.includes("placeholder") ||
    u.includes("example.com") ||
    u.length < 12
  );
}

function isPlaceholderServiceKey(key: string): boolean {
  const k = key.toLowerCase();
  return (
    k.includes("your_") ||
    k.includes("placeholder") ||
    key.length < 20
  );
}

/**
 * True when Supabase is configured for server-side use (matches Vercel
 * integration: public project URL + service role secret).
 */
function hasUsableSupabaseEnv(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  if (!url || !serviceKey) return false;
  if (isPlaceholderUrl(url) || isPlaceholderServiceKey(serviceKey)) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Dev / partial config: use in-memory store when `NEXT_PUBLIC_SUPABASE_URL` is
 * missing or not yet wired (local practice without a Supabase project).
 */
function useMemoryFallbackOnly(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  return !url || isPlaceholderUrl(url);
}

let supabase: SupabaseClient | null = null;

/**
 * Shared service-role Supabase client for server-side tables (reports, custom
 * personas, etc.). Returns null when env is missing or placeholder — callers
 * that require persistence should throw or fall back explicitly.
 */
export function getSupabaseServiceRoleClient(): SupabaseClient | null {
  if (!hasUsableSupabaseEnv()) return null;
  if (!supabase) {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.SUPABASE_SERVICE_ROLE_KEY as string,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );
  }
  return supabase;
}

function getSupabase(): SupabaseClient | null {
  return getSupabaseServiceRoleClient();
}

/** Vercel serverless: each invocation has its own isolate — in-memory Maps are not shared. */
export function isVercelDeployment(): boolean {
  return process.env.VERCEL === "1";
}

export async function saveReport(id: string, data: unknown): Promise<void> {
  const payload = data as Record<string, unknown>;
  const transcript =
    payload && typeof payload.transcript === "string" ? payload.transcript : "";
  const persona =
    payload && payload.persona !== undefined && payload.persona !== null
      ? payload.persona
      : null;
  const createdAtMs =
    payload && typeof payload.createdAt === "number"
      ? payload.createdAt
      : Date.now();

  if (useMemoryFallbackOnly()) {
    if (isVercelDeployment()) {
      throw new Error(
        "Reports cannot be saved without Supabase on Vercel. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on this project, add the public.reports table, then redeploy.",
      );
    }
    getMemoryStore().set(`${REPORT_PREFIX}${id}`, data);
    return;
  }

  const client = getSupabase();
  if (!client) {
    if (isVercelDeployment()) {
      throw new Error(
        "Supabase is not usable (check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY). Reports cannot be stored on Vercel without it.",
      );
    }
    getMemoryStore().set(`${REPORT_PREFIX}${id}`, data);
    return;
  }

  // Schema: public.reports(id text PK, report jsonb, transcript text, persona jsonb, created_at timestamptz).
  // `report` holds the full session blob (coaching output + conversationId, turnCount, rawConversation, etc.).
  const { error } = await client.from(REPORTS_TABLE).upsert(
    {
      id,
      report: data,
      transcript,
      persona,
      created_at: new Date(createdAtMs).toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) {
    console.error("[storage] Supabase upsert failed:", error);
    throw new Error(
      `Could not save report to Supabase: ${error.message}. Check the reports table, RLS policies (service role should bypass RLS), and env vars.`,
    );
  }
}

export async function getReport<T = unknown>(id: string): Promise<T | null> {
  const memoryKey = `${REPORT_PREFIX}${id}`;

  if (useMemoryFallbackOnly()) {
    if (isVercelDeployment()) {
      return null;
    }
    return (getMemoryStore().get(memoryKey) as T) ?? null;
  }

  const client = getSupabase();
  if (client) {
    const { data, error } = await client
      .from(REPORTS_TABLE)
      .select("report")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("[storage] Supabase select failed:", error);
      throw new Error(
        `Could not load report: ${error.message}. Check Supabase configuration.`,
      );
    }
    if (data?.report != null) {
      return data.report as T;
    }
    return null;
  }

  if (isVercelDeployment()) {
    return null;
  }
  return (getMemoryStore().get(memoryKey) as T) ?? null;
}
