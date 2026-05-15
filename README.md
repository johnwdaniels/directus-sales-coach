# SDR Role-Play Coach

Voice practice against five realistic AI prospect personas, with structured Claude coaching after each call.

## Live demo

**https://sdr-roleplay.vercel.app/** 

## Screenshot

_Add a screenshot of the home page and coaching report here._

## How it works

You pick a persona, start a voice session powered by ElevenLabs Conversational AI, and run a cold-call style conversation. When you end the call, the app pulls the transcript, scores you on a fixed rubric, and saves a shareable coaching report you can send to hiring managers or recruiters.

## Custom personas

You can **build your own prospect** from real-world details (name, title, company, optional LinkedIn URL and bio snippet). **Claude** (`claude-sonnet-4-6`) generates a full prospect **system prompt**, **first line**, difficulty, blurb, and objection previews. That content is stored in Supabase and used for practice and coaching metadata.

### Override architecture (ElevenLabs)

Custom practice uses **one shared ElevenLabs agent** (`NEXT_PUBLIC_AGENT_ID_CUSTOM`) with **Allow Overrides** enabled in the dashboard for **system prompt** and **first message**. At session start the app passes Claude’s generated prompt and opening line as **overrides** so the same agent can play any custom persona. The five built-in personas still use their **per-persona agent IDs** with no overrides.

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
- **Anthropic** (`@anthropic-ai/sdk`) for `claude-sonnet-4-6` coaching reports
- **Supabase** (`@supabase/supabase-js`) for report storage (service role on the server), with an in-memory fallback when `NEXT_PUBLIC_SUPABASE_URL` is unset or Supabase errors
- **Tailwind CSS v4** (design tokens in `app/globals.css`, `tailwind.config.mjs` for content paths)
- **Geist** (`geist/font`) — sans + mono
- **Framer Motion**, **lucide-react**, **CVA**, **clsx**, **tailwind-merge** for UI polish

## Local development

```bash
git clone https://github.com/your-github-username/sdr-roleplay.git
cd sdr-roleplay
npm install
```

Create **`.env.local` at the repo root** (`ElevenLabs/.env.local`) or under `sdr-roleplay/` — `next.config.ts` **force-reloads** env from the parent folder after Next’s own pass (otherwise a cached empty load skips your root file). **Restart `npm run dev`** after changing env vars. Include:

```bash
ELEVENLABS_API_KEY=
ANTHROPIC_API_KEY=
NEXT_PUBLIC_AGENT_ID_BANKING=
NEXT_PUBLIC_AGENT_ID_FINTECH=
NEXT_PUBLIC_AGENT_ID_MEDIA=
NEXT_PUBLIC_AGENT_ID_HEALTHCARE=
NEXT_PUBLIC_AGENT_ID_SAAS=
NEXT_PUBLIC_AGENT_ID_CUSTOM=

# Supabase (names match Vercel ↔ Supabase integration)
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Optional — canonical site URL for metadata / OG (e.g. https://your-app.vercel.app)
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

You do **not** need another table for coaching. Optional extras (e.g. `updated_at`, RLS) are up to you.

Example DDL if you are creating the table from scratch:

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

## Built by

**John Daniels** for the ElevenLabs GTM Agentic Enablement Lead role.
