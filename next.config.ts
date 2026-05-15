import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

const appDir = __dirname;

/**
 * Next calls `loadEnvConfig(appDir)` before `next.config` runs and caches the result.
 * A plain `loadEnvConfig(parent)` is then a no-op, so parent `.env.local` (e.g.
 * `ElevenLabs/.env.local`) never loads. Force-reload from the parent directory so
 * `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc. are available.
 */
loadEnvConfig(path.join(appDir, ".."), process.env.NODE_ENV === "development", undefined, true);

const nextConfig: NextConfig = {
  turbopack: {
    root: appDir,
  },
};

export default nextConfig;
