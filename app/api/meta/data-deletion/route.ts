import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type DataDeletionPayload = {
  email?: string;
  userId?: string;
  companyId?: string;
  reason?: string;
};

type SignedRequestPayload = {
  user_id?: string;
  issued_at?: number;
  algorithm?: string;
};

function buildReference() {
  return `del_${crypto.randomBytes(6).toString("hex")}`;
}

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
    const payload = JSON.parse(decodeBase64Url(encodedPayload).toString("utf8")) as SignedRequestPayload;
    return payload;
  } catch {
    return null;
  }
}

async function recordDeletionTicket(params: {
  reference: string;
  email: string;
  userId: string;
  companyId: string | null;
  reason: string;
}) {
  await supabaseServer.from("support_tickets").insert({
    company_id: params.companyId,
    name: "Data Deletion Request",
    email: params.email,
    subject: `Data deletion request (${params.reference})`,
    message: [
      "Data deletion request received.",
      `Reference: ${params.reference}`,
      `Email: ${params.email}`,
      `User ID: ${params.userId || "not_provided"}`,
      params.companyId ? `Company ID: ${params.companyId}` : "",
      params.reason ? `Reason: ${params.reason}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    category: "general",
    status: "open",
    metadata: {
      kind: "data_deletion",
      source: "meta_callback",
      reference: params.reference,
      userId: params.userId || null,
    },
  });
}

export async function GET() {
  return ok({
    endpoint: "/api/meta/data-deletion",
    method: "POST",
    description: "Submit data deletion requests for Meta App Review and customer privacy workflows.",
    supports: ["Meta signed_request callback", "Direct API JSON payload"],
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/x-www-form-urlencoded")) {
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

    const reference = buildReference();
    const userId = (payload.user_id ?? "").trim();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://wellstreakai.com";
    const statusUrl = `${appUrl}/meta-review/deletion-status?code=${encodeURIComponent(reference)}`;

    await recordDeletionTicket({
      reference,
      email: "privacy@wellstreakai.com",
      userId,
      companyId: null,
      reason: "Meta callback request",
    });

    return new Response(
      JSON.stringify({
        url: statusUrl,
        confirmation_code: reference,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  }

  const body = (await request.json().catch(() => ({}))) as DataDeletionPayload;
  const email = (body.email ?? "").trim().toLowerCase();
  const userId = (body.userId ?? "").trim();
  const companyId = (body.companyId ?? "").trim() || null;

  if (!email && !userId) {
    return fail("email or userId is required.", 400);
  }

  const reference = buildReference();
  await recordDeletionTicket({
    reference,
    email: email || "privacy@wellstreakai.local",
    userId,
    companyId,
    reason: body.reason ?? "",
  });

  return ok(
    {
      status: "accepted",
      reference,
      message:
        "Your request has been recorded. The compliance team will process deletion and confirm closure by email.",
    },
    202,
  );
}

