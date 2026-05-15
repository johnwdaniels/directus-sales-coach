# Directus Sales Coach

Internal practice tool for **Directus account executives**: live voice cold-calls against realistic prospect personas, then **Claude** (`claude-sonnet-4-6`) coaching on discovery, **positioning** (data platform vs. CMS), Directus-specific objection handling, value articulation, and next steps.

## What it does

Pick a built-in ICP or **practice against a real prospect** from your pipeline (name, title, company, optional LinkedIn URL and context snippet). **ElevenLabs Conversational AI** runs the voice session. When the call ends, the app pulls the transcript, generates a scored coaching report, and persists a shareable link.

## Custom prospects

**Claude** generates a full voice-agent **system prompt**, **first line**, difficulty, blurb, and objection previews from the details you enter. With **Supabase** configured, rows live in **`custom_personas`** and are reused for practice and report metadata. **Local development without Supabase** uses an in-memory store instead (same Node process only; **Vercel still requires Supabase** for custom prospects).

### ElevenLabs overrides (custom only)

Custom practice uses **one shared ElevenLabs agent** (`NEXT_PUBLIC_AGENT_ID_CUSTOM`) with **Allow Overrides** enabled for **system prompt** and **first message**. At session start the app passes Claude’s generated prompt and opening line as overrides so the same agent can play any custom persona. The five built-in personas use **per-persona agent IDs** with no overrides.

If overrides are disabled on that agent, the SDK falls back to the dashboard prompt and the simulation will not match the generated persona.

### `custom_personas` table (Supabase)

Create in the SQL editor (adjust types if your project prefers `text[]` over `jsonb` for objections):

```sql
create table if not exists public.custom_personas (
  id text primary key,
  name text not null,
  role text not null,
  company text not null,
  linkedin_url text,
  source_snippet text,
  generated_prompt text not null,
  generated_first_message text not null,
  difficulty text not null,
  blurb text not null,
  objections_preview jsonb not null default '[]'::jsonb,
  voice_hint text,
  created_at timestamptz not null default now()
);

create index if not exists custom_personas_created_at_idx
  on public.custom_personas (created_at desc);

alter table public.custom_personas enable row level security;
```

The app maps columns to camelCase in application code (`lib/customPersonas.ts`). Writes use the **service role** key (same as coaching reports).

## Tech stack

- **Next.js 16** (App Router, React Server Components where applicable)
- **ElevenLabs** (`@elevenlabs/react`) for real-time voice agents
- **Anthropic** (`@anthropic-ai/sdk`) for persona generation and coaching reports
- **Supabase** (`@supabase/supabase-js`) for report and custom persona storage (service role on the server), with an in-memory fallback when `NEXT_PUBLIC_SUPABASE_URL` is unset or Supabase errors
- **Tailwind CSS v4** (design tokens in `app/globals.css`, `tailwind.config.mjs` for content paths)
- **Geist** (`geist/font`) — sans + mono
- **Framer Motion**, **lucide-react**, **CVA**, **clsx**, **tailwind-merge** for UI polish

## Local development

```bash
git clone https://github.com/johnwdaniels/directus-sales-coach.git
cd directus-sales-coach
npm install
```

Create **`.env.local` at the repo root** (or next to the app folder) — `next.config.ts` **force-reloads** env from the parent folder after Next’s own pass. **Restart `npm run dev`** after changing env vars.

```bash
ELEVENLABS_API_KEY=
ANTHROPIC_API_KEY=
NEXT_PUBLIC_AGENT_ID_SAAS_ENG=
NEXT_PUBLIC_AGENT_ID_STARTUP_CTO=
NEXT_PUBLIC_AGENT_ID_ENTERPRISE_DATA=
NEXT_PUBLIC_AGENT_ID_ENGINEER=
NEXT_PUBLIC_AGENT_ID_MARKETING=
NEXT_PUBLIC_AGENT_ID_CUSTOM=

# Supabase (names match Vercel ↔ Supabase integration)
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Optional — canonical site URL for metadata / OG
# NEXT_PUBLIC_SITE_URL=
```

### Supabase `reports` table

The app expects **`public.reports`** with at least:

| Column | Type | Purpose |
|--------|------|---------|
| `id` | text (PK) | Report id (`rpt_<conversationId>`) |
| `report` | jsonb | Full session payload (coaching object, `conversationId`, `turnCount`, `rawConversation`, etc.) |
| `transcript` | text | Call transcript (denormalized for easy browsing) |
| `persona` | jsonb | Prospect persona snapshot |
| `created_at` | timestamptz | When the report was saved |

Example DDL:

```sql
create table if not exists public.reports (
  id text primary key,
  report jsonb not null,
  transcript text not null default '',
  persona jsonb,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Credits

Built for the **Directus** sales team. Voice layer **ElevenLabs**.
