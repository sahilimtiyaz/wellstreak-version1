import crypto from "node:crypto";
import { supabaseServer } from "@/lib/supabase-server";

type RateState = {
  count: number;
  resetAt: number;
};

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 90;

declare global {
  // eslint-disable-next-line no-var
  var __wellstreakRateLimitMap__: Map<string, RateState> | undefined;
}

function getRateMap() {
  if (!global.__wellstreakRateLimitMap__) {
    global.__wellstreakRateLimitMap__ = new Map<string, RateState>();
  }
  return global.__wellstreakRateLimitMap__;
}

export function checkRateLimit(key: string, limit = DEFAULT_LIMIT, windowMs = DEFAULT_WINDOW_MS) {
  const now = Date.now();
  const map = getRateMap();
  const current = map.get(key);

  if (!current || current.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt };
  }

  current.count += 1;
  map.set(key, current);
  return { allowed: true, remaining: Math.max(limit - current.count, 0), resetAt: current.resetAt };
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  try {
    const normalizeHost = (input: string) => {
      const trimmed = input.trim();
      if (!trimmed) {
        return null;
      }

      let hostname = "";
      try {
        hostname = new URL(trimmed).hostname;
      } catch {
        try {
          hostname = new URL(`https://${trimmed}`).hostname;
        } catch {
          return null;
        }
      }

      const normalized = hostname.toLowerCase().replace(/\.$/, "");
      return normalized.startsWith("www.") ? normalized.slice(4) : normalized;
    };

    const originHost = normalizeHost(origin);
    if (!originHost) {
      return false;
    }

    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0] ?? "";
    const requestHost = request.headers.get("host") ?? "";
    const requestUrlHost = new URL(request.url).host;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    const canonicalHost = process.env.CANONICAL_HOST ?? "";

    const allowedHosts = new Set(
      [forwardedHost, requestHost, requestUrlHost, appUrl, canonicalHost]
        .map((value) => normalizeHost(value))
        .filter((value): value is string => Boolean(value)),
    );

    return allowedHosts.has(originHost);
  } catch {
    return false;
  }
}

function normalizeEncryptionKey(key: string) {
  if (key.length === 64) {
    return Buffer.from(key, "hex");
  }
  return crypto.createHash("sha256").update(key).digest();
}

export function encryptSecret(value: string) {
  const key = process.env.INTEGRATION_ENCRYPTION_KEY;
  if (!key || !value) {
    return value;
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", normalizeEncryptionKey(key), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(value: string | null) {
  if (!value) {
    return "";
  }

  const key = process.env.INTEGRATION_ENCRYPTION_KEY;
  if (!key || !value.includes(":")) {
    return value;
  }

  const [ivHex, tagHex, encryptedHex] = value.split(":");
  if (!ivHex || !tagHex || !encryptedHex) {
    return value;
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      normalizeEncryptionKey(key),
      Buffer.from(ivHex, "hex"),
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return value;
  }
}

export async function logAuditEvent(params: {
  companyId: string | null;
  userId: string | null;
  action: string;
  resource: string;
  details?: Record<string, unknown>;
}) {
  const { companyId, userId, action, resource, details } = params;
  try {
    await supabaseServer.from("audit_logs").insert({
      company_id: companyId,
      user_id: userId,
      action,
      resource,
      details: details ?? {},
    });
  } catch {
    // non-blocking
  }
}

export function buildCsrfToken(input: string) {
  const secret = process.env.CSRF_SECRET || "wellstreak-default-csrf";
  return crypto.createHmac("sha256", secret).update(input).digest("hex");
}
