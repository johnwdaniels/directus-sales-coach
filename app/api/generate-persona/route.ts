import { NextRequest, NextResponse } from "next/server";
import { createCustomPersona } from "@/lib/customPersonas";
import { generatePersona } from "@/lib/personaGenerator";
import {
  getSupabaseServiceRoleClient,
  isVercelDeployment,
} from "@/lib/storage";

type GeneratePersonaBody = {
  name?: string;
  role?: string;
  company?: string;
  linkedinUrl?: string;
  sourceSnippet?: string;
};

type GeneratePersonaFieldError = "name" | "role" | "company";

function requireNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const t = value.trim();
  if (t.length === 0) {
    return null;
  }
  return t;
}

export async function POST(request: NextRequest) {
  try {
    let body: GeneratePersonaBody;
    try {
      body = (await request.json()) as GeneratePersonaBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body", fields: [] as GeneratePersonaFieldError[] },
        { status: 400 },
      );
    }

    const name = requireNonEmptyString(body.name);
    const role = requireNonEmptyString(body.role);
    const company = requireNonEmptyString(body.company);

    if (!name || !role || !company) {
      const missing: GeneratePersonaFieldError[] = [];
      if (!name) missing.push("name");
      if (!role) missing.push("role");
      if (!company) missing.push("company");
      return NextResponse.json(
        {
          error: "Name, job title, and company are required.",
          fields: missing,
        },
        { status: 400 },
      );
    }

    if (!process.env.ANTHROPIC_API_KEY?.trim()) {
      return NextResponse.json(
        {
          error:
            "ANTHROPIC_API_KEY is missing. Add it to your .env.local (repo root is loaded automatically).",
        },
        { status: 503 },
      );
    }

    if (!getSupabaseServiceRoleClient() && isVercelDeployment()) {
      return NextResponse.json(
        {
          error:
            "Supabase is required on Vercel to save custom prospects. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to this project, create the custom_personas table, then redeploy.",
        },
        { status: 503 },
      );
    }

    const linkedinUrlRaw =
      typeof body.linkedinUrl === "string" ? body.linkedinUrl.trim() : "";
    const sourceSnippetRaw =
      typeof body.sourceSnippet === "string"
        ? body.sourceSnippet.trim()
        : "";

    const generated = await generatePersona({
      name,
      role,
      company,
      ...(linkedinUrlRaw ? { linkedinUrl: linkedinUrlRaw } : {}),
      ...(sourceSnippetRaw ? { sourceSnippet: sourceSnippetRaw } : {}),
    });

    const persona = await createCustomPersona({
      name,
      role,
      company,
      ...(linkedinUrlRaw ? { linkedinUrl: linkedinUrlRaw } : {}),
      ...(sourceSnippetRaw ? { sourceSnippet: sourceSnippetRaw } : {}),
      generated,
    });

    return NextResponse.json({ customPersonaId: persona.id });
  } catch (err) {
    console.error("[api/generate-persona]", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
