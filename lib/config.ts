export const appConfig = {
  appName: "WellStreak-io",
  supportEmail: "support@wellstreak.io",
  env: process.env.NODE_ENV ?? "development",
  publicBaseUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
};

export function assertEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
