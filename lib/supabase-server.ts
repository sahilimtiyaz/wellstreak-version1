import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const hasSupabaseServerConfig = Boolean(supabaseUrl && supabaseServiceRoleKey);

if (!hasSupabaseServerConfig && process.env.NODE_ENV !== "production") {
  console.warn("Supabase server env vars are missing. API routes cannot access DB securely.");
}

export const supabaseServer = createClient(
  hasSupabaseServerConfig ? supabaseUrl : "https://placeholder.supabase.co",
  hasSupabaseServerConfig ? supabaseServiceRoleKey : "placeholder-service-role-key",
  {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
},
);

export function assertSupabaseServerConfig() {
  if (!hasSupabaseServerConfig) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }
}

function extractProjectRefFromUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.split(".")[0] ?? null;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function extractProjectRefFromJwt(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length < 2) {
      return null;
    }
    const payload = JSON.parse(decodeBase64Url(parts[1])) as { ref?: string };
    return typeof payload.ref === "string" ? payload.ref : null;
  } catch {
    return null;
  }
}

export function getSupabaseConfigRefs() {
  const urlRef = extractProjectRefFromUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const serviceRef = extractProjectRefFromJwt(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "");
  const anonRef = extractProjectRefFromJwt(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "");

  const refs = [urlRef, serviceRef, anonRef].filter((value): value is string => Boolean(value));
  const uniqueRefs = Array.from(new Set(refs));

  return {
    urlRef,
    serviceRef,
    anonRef,
    hasMismatch: uniqueRefs.length > 1,
  };
}
