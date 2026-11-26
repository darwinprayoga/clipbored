import { createClient } from "@supabase/supabase-js";

const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** False when env vars are missing; the client then points at a placeholder. */
export const isSupabaseConfigured = !!envUrl && !!envKey;

export const supabase = createClient(
  envUrl || "http://localhost:54321",
  envKey || "public-anon-key",
);
