export type RuntimeEnv = "development" | "staging" | "production";

function resolveRuntimeEnv(): RuntimeEnv {
  const env =
    process.env.VERCEL_ENV ??
    process.env.APP_ENV ??
    process.env.NODE_ENV ??
    "development";

  if (env === "production") {
    return "production";
  }
  if (env === "preview" || env === "staging") {
    return "staging";
  }
  return "development";
}

const runtimeEnv = resolveRuntimeEnv();

const environmentUrls: Record<RuntimeEnv, string> = {
  development: process.env.NEXT_PUBLIC_DEV_APP_URL ?? "http://localhost:3000",
  staging:
    process.env.NEXT_PUBLIC_STAGING_APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "https://wellstreakai.com",
  production:
    process.env.NEXT_PUBLIC_PROD_APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "https://wellstreakai.com",
};

export const appConfig = {
  appName: "WellStreak-io",
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@wellstreak.io",
  env: runtimeEnv,
  isProd: runtimeEnv === "production",
  publicBaseUrl: environmentUrls[runtimeEnv],
  canonicalHost:
    process.env.CANONICAL_HOST ??
    (runtimeEnv === "production" ? "wellstreakai.com" : ""),
  enforceCanonicalHost:
    (process.env.ENFORCE_CANONICAL_HOST ?? (runtimeEnv === "production" ? "true" : "false")).toLowerCase() ===
    "true",
  enforceHttps:
    (process.env.ENFORCE_HTTPS ?? (runtimeEnv === "production" ? "true" : "false")).toLowerCase() ===
    "true",
};

export function assertEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
