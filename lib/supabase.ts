import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const hasSupabaseClientConfig = Boolean(supabaseUrl && supabaseAnonKey);

if (!hasSupabaseClientConfig && process.env.NODE_ENV !== "production") {
  console.warn("Supabase public env vars are missing. Auth and DB client calls will fail.");
}

export function getSupabaseClientConfigError() {
  if (hasSupabaseClientConfig) {
    return null;
  }
  return "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment.";
}

export const supabase = createClient(
  hasSupabaseClientConfig ? supabaseUrl : "https://placeholder.supabase.co",
  hasSupabaseClientConfig ? supabaseAnonKey : "placeholder-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
