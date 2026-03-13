import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type SignedRequestPayload = {
  user_id?: string;
  issued_at?: number;
  algorithm?: string;
};

function decodeBase64Url(input: string) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Buffer.from(padded, "base64");
}

function verifySignedRequest(signedRequest: string, appSecret: string): SignedRequestPayload | null {
  const parts = signedRequest.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedSignature, encodedPayload] = parts;
  const signature = decodeBase64Url(encodedSignature);
  const expected = crypto.createHmac("sha256", appSecret).update(encodedPayload).digest();

  if (signature.length !== expected.length) {
    return null;
  }

  try {
    if (!crypto.timingSafeEqual(signature, expected)) {
      return null;
    }
  } catch {
    return null;
  }

  try {
    return JSON.parse(decodeBase64Url(encodedPayload).toString("utf8")) as SignedRequestPayload;
  } catch {
    return null;
  }
}

export async function GET() {
  return ok({
    endpoint: "/api/meta/deauthorize",
    method: "POST",
    description: "Meta deauthorization callback endpoint.",
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/x-www-form-urlencoded")) {
    return fail("Expected x-www-form-urlencoded payload.", 400);
  }

  const raw = await request.text();
  const params = new URLSearchParams(raw);
  const signedRequest = params.get("signed_request") ?? "";
  const appSecret = process.env.META_APP_SECRET ?? process.env.FACEBOOK_APP_SECRET ?? "";

  if (!signedRequest || !appSecret) {
    return fail("signed_request or Meta app secret is missing.", 400);
  }

  const payload = verifySignedRequest(signedRequest, appSecret);
  if (!payload) {
    return fail("Invalid signed_request.", 403);
  }

  const userId = (payload.user_id ?? "").trim();

  await supabaseServer.from("support_tickets").insert({
    company_id: null,
    name: "Meta Deauthorization",
    email: "privacy@wellstreakai.com",
    subject: "Meta user deauthorized the app",
    message: [
      "Meta deauthorization callback received.",
      userId ? `User ID: ${userId}` : "User ID: not provided",
      payload.issued_at ? `Issued At: ${payload.issued_at}` : "",
      payload.algorithm ? `Algorithm: ${payload.algorithm}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    category: "general",
    status: "open",
    metadata: {
      kind: "meta_deauthorize",
      userId: userId || null,
      issuedAt: payload.issued_at ?? null,
      algorithm: payload.algorithm ?? null,
    },
  });

  return ok({ status: "received", userId: userId || null });
}
