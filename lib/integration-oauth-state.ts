import crypto from "node:crypto";

type IntegrationPlatform = "facebook" | "instagram";

type IntegrationOAuthStatePayload = {
  companyId: string;
  userId: string;
  platform: IntegrationPlatform;
  ts: number;
  nonce: string;
};

const STATE_TTL_MS = 15 * 60 * 1000;

function getStateSecret() {
  return (
    process.env.FACEBOOK_APP_SECRET ||
    process.env.INTEGRATION_ENCRYPTION_KEY ||
    process.env.CSRF_SECRET ||
    "wellstreak-integration-state-secret"
  );
}

function encodeBase64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decodeBase64Url(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payloadEncoded: string) {
  return crypto
    .createHmac("sha256", getStateSecret())
    .update(payloadEncoded)
    .digest("base64url");
}

export function buildIntegrationOAuthState(input: {
  companyId: string;
  userId: string;
  platform: IntegrationPlatform;
}) {
  const payload: IntegrationOAuthStatePayload = {
    companyId: input.companyId,
    userId: input.userId,
    platform: input.platform,
    ts: Date.now(),
    nonce: crypto.randomBytes(12).toString("base64url"),
  };

  const payloadEncoded = encodeBase64Url(JSON.stringify(payload));
  const signature = signPayload(payloadEncoded);
  return `${payloadEncoded}.${signature}`;
}

export function parseIntegrationOAuthState(value: string | null) {
  if (!value) {
    return { ok: false as const, error: "Missing state payload." };
  }

  const [payloadEncoded, signature] = value.split(".");
  if (!payloadEncoded || !signature) {
    return { ok: false as const, error: "Malformed state payload." };
  }

  const expectedSignature = signPayload(payloadEncoded);
  try {
    const valid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, "utf8"),
      Buffer.from(signature, "utf8"),
    );
    if (!valid) {
      return { ok: false as const, error: "Invalid state signature." };
    }
  } catch {
    return { ok: false as const, error: "Invalid state signature." };
  }

  let parsed: IntegrationOAuthStatePayload;
  try {
    parsed = JSON.parse(decodeBase64Url(payloadEncoded)) as IntegrationOAuthStatePayload;
  } catch {
    return { ok: false as const, error: "Invalid state payload encoding." };
  }

  if (!parsed.companyId || !parsed.userId || !parsed.platform || !parsed.ts) {
    return { ok: false as const, error: "State payload missing required fields." };
  }

  if (!["facebook", "instagram"].includes(parsed.platform)) {
    return { ok: false as const, error: "State platform is invalid." };
  }

  if (Date.now() - parsed.ts > STATE_TTL_MS) {
    return { ok: false as const, error: "OAuth state expired. Restart integration flow." };
  }

  return { ok: true as const, data: parsed };
}

