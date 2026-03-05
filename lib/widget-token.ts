import crypto from "node:crypto";

const COMPANY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type WidgetTokenPayload = {
  v: 1;
  companyId: string;
  origin: string;
  exp: number;
};

function base64UrlEncode(value: string | Buffer) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = normalized.length % 4 === 0 ? 0 : 4 - (normalized.length % 4);
  return Buffer.from(normalized + "=".repeat(padLength), "base64").toString("utf8");
}

function normalizeOrigin(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  try {
    const parsed = new URL(value);
    return parsed.origin.toLowerCase();
  } catch {
    try {
      const parsed = new URL(`https://${value}`);
      return parsed.origin.toLowerCase();
    } catch {
      return null;
    }
  }
}

function resolveWidgetTokenSecret() {
  const raw =
    process.env.WIDGET_TOKEN_SECRET ||
    process.env.INTEGRATION_ENCRYPTION_KEY ||
    process.env.CSRF_SECRET ||
    "";
  if (!raw) {
    return null;
  }
  if (raw.length === 64) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw).digest();
}

export function parseWidgetAllowedOrigins() {
  const configured = process.env.WIDGET_ALLOWED_ORIGINS ?? "";
  return configured
    .split(",")
    .map((item) => normalizeOrigin(item))
    .filter((item): item is string => Boolean(item));
}

export function createWidgetToken(params: {
  companyId: string;
  origin: string;
  ttlSeconds?: number;
}) {
  const secret = resolveWidgetTokenSecret();
  if (!secret) {
    throw new Error("Missing widget token secret configuration.");
  }
  if (!COMPANY_ID_PATTERN.test(params.companyId)) {
    throw new Error("Invalid company id for widget token.");
  }

  const normalizedOrigin = normalizeOrigin(params.origin);
  if (!normalizedOrigin) {
    throw new Error("Invalid widget origin.");
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const ttlSeconds = Math.max(300, params.ttlSeconds ?? 60 * 60 * 24 * 30);
  const payload: WidgetTokenPayload = {
    v: 1,
    companyId: params.companyId,
    origin: normalizedOrigin,
    exp: nowSeconds + ttlSeconds,
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
  const token = `${encodedPayload}.${signature}`;

  return {
    token,
    origin: normalizedOrigin,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  };
}

export function verifyWidgetToken(params: {
  token: string;
  companyId: string | null | undefined;
  requestOrigin: string | null | undefined;
}) {
  if (!params.token || !params.companyId || !params.requestOrigin) {
    return { ok: false as const, reason: "Missing token, company id, or origin." };
  }

  const secret = resolveWidgetTokenSecret();
  if (!secret) {
    return { ok: false as const, reason: "Missing widget token secret configuration." };
  }

  const [encodedPayload, signature] = params.token.split(".");
  if (!encodedPayload || !signature) {
    return { ok: false as const, reason: "Malformed widget token." };
  }

  const expectedSignature = crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
  if (signature !== expectedSignature) {
    return { ok: false as const, reason: "Invalid widget token signature." };
  }

  let payload: WidgetTokenPayload;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload)) as WidgetTokenPayload;
  } catch {
    return { ok: false as const, reason: "Invalid widget token payload." };
  }

  const normalizedOrigin = normalizeOrigin(params.requestOrigin);
  if (!normalizedOrigin) {
    return { ok: false as const, reason: "Invalid request origin." };
  }
  const allowedOrigins = parseWidgetAllowedOrigins();
  if (allowedOrigins.length > 0 && !allowedOrigins.includes(normalizedOrigin)) {
    return { ok: false as const, reason: "Origin is not allowlisted." };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (payload.exp <= nowSeconds) {
    return { ok: false as const, reason: "Widget token expired." };
  }
  if (payload.companyId !== params.companyId) {
    return { ok: false as const, reason: "Widget token company mismatch." };
  }
  if (payload.origin !== normalizedOrigin) {
    return { ok: false as const, reason: "Widget token origin mismatch." };
  }

  return {
    ok: true as const,
    origin: normalizedOrigin,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  };
}

export function buildWidgetCorsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type,x-company-id,x-widget-token",
  };
}

