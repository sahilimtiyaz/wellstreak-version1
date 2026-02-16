import crypto from "node:crypto";
import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type VerifyPayload = {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

export async function POST(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as VerifyPayload;
  if (!body.razorpayOrderId || !body.razorpayPaymentId || !body.razorpaySignature) {
    return fail("Payment verification payload is incomplete.", 400);
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return fail("Missing Razorpay secret.", 500);
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
    .digest("hex");

  if (expectedSignature !== body.razorpaySignature) {
    return fail("Invalid Razorpay signature.", 400);
  }

  const { data: existingSubscription } = await supabaseServer
    .from("subscriptions")
    .select("id")
    .eq("company_id", scope.companyId)
    .eq("razorpay_order_id", body.razorpayOrderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!existingSubscription) {
    return fail("Subscription record not found for this payment.", 404);
  }

  const now = new Date();
  const endsAt = new Date(now);
  endsAt.setMonth(endsAt.getMonth() + 1);

  const { error } = await supabaseServer
    .from("subscriptions")
    .update({
      status: "active",
      razorpay_payment_id: body.razorpayPaymentId,
      started_at: now.toISOString(),
      ends_at: endsAt.toISOString(),
    })
    .eq("id", existingSubscription.id);

  if (error) {
    return fail("Payment verified but subscription update failed.", 500, error.message);
  }

  return ok({ verified: true, subscriptionId: existingSubscription.id });
}
