import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type DataDeletionPayload = {
  email?: string;
  userId?: string;
  companyId?: string;
  reason?: string;
};

function buildReference() {
  return `del_${crypto.randomBytes(6).toString("hex")}`;
}

export async function GET() {
  return ok({
    endpoint: "/api/meta/data-deletion",
    method: "POST",
    description: "Submit data deletion requests for Meta App Review and customer privacy workflows.",
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as DataDeletionPayload;
  const email = (body.email ?? "").trim().toLowerCase();
  const userId = (body.userId ?? "").trim();
  const companyId = (body.companyId ?? "").trim() || null;

  if (!email && !userId) {
    return fail("email or userId is required.", 400);
  }

  const reference = buildReference();
  const note = [
    "Data deletion request received.",
    `Reference: ${reference}`,
    email ? `Email: ${email}` : "",
    userId ? `User ID: ${userId}` : "",
    companyId ? `Company ID: ${companyId}` : "",
    body.reason ? `Reason: ${body.reason}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  await supabaseServer.from("support_tickets").insert({
    company_id: companyId,
    name: "Data Deletion Request",
    email: email || "privacy@wellstreakai.local",
    subject: `Data deletion request (${reference})`,
    message: note,
    category: "general",
    status: "open",
    metadata: {
      kind: "data_deletion",
      reference,
      userId: userId || null,
    },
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

