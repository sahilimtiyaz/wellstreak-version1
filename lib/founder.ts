export const FOUNDER_EMAIL = "wellstreak@gmail.com";

export function normalizeEmail(email: string | null | undefined) {
  return String(email ?? "").trim().toLowerCase();
}

export function isFounderEmail(email: string | null | undefined) {
  return normalizeEmail(email) === FOUNDER_EMAIL;
}
