import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";

function verifyMetaSignature(rawBody: string, signatureHeader: string | null) {
  const appSecret = process.env.FACEBOOK_APP_SECRET;
  if (!appSecret || !signatureHeader) {
    return false;
  }
  const expected = `sha256=${crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const verifyToken = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode !== "subscribe") {
    return fail("Invalid webhook mode.", 400);
  }

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (!expectedToken || verifyToken !== expectedToken) {
    return fail("Webhook verification token mismatch.", 403);
  }

  return new Response(challenge ?? "", {
    status: 200,
    headers: {
      "Content-Type": "text/plain",
    },
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyMetaSignature(rawBody, signature)) {
    return fail("Invalid webhook signature.", 403);
  }

  const payload = (JSON.parse(rawBody) ?? {}) as Record<string, unknown>;
  const entries = Array.isArray(payload.entry) ? payload.entry.length : 0;

  return ok({ received: true, entries });
}
