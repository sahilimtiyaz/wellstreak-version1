import crypto from "node:crypto";
import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { buildSimplePdf } from "@/lib/reporting";
import { logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type VerifyPayload = {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

export async function POST(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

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
    .select("id, plan_type, amount_paid")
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
  const monthly = existingSubscription.plan_type?.includes("monthly");
  endsAt.setMonth(endsAt.getMonth() + (monthly ? 1 : 12));
  const invoiceNo = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getTime()).slice(-6)}`;

  const { error } = await supabaseServer
    .from("subscriptions")
    .update({
      status: "active",
      razorpay_payment_id: body.razorpayPaymentId,
      started_at: now.toISOString(),
      ends_at: endsAt.toISOString(),
      next_billing_at: endsAt.toISOString(),
      trial_ends_at: null,
      amount_paid: Number(existingSubscription.amount_paid ?? 0),
    })
    .eq("id", existingSubscription.id);

  if (error) {
    return fail("Payment verified but subscription update failed.", 500, error.message);
  }

  const invoicePdf = buildSimplePdf({
    title: "Well Streak Payment Invoice",
    lines: [
      `Invoice No: ${invoiceNo}`,
      `Company ID: ${scope.companyId}`,
      `Subscription ID: ${existingSubscription.id}`,
      `Razorpay Order ID: ${body.razorpayOrderId}`,
      `Razorpay Payment ID: ${body.razorpayPaymentId}`,
      `Issued At: ${now.toISOString()}`,
    ],
  });

  const invoiceDataUrl = `data:application/pdf;base64,${invoicePdf.toString("base64")}`;
  await supabaseServer.from("invoices").insert({
    company_id: scope.companyId,
    subscription_id: existingSubscription.id,
    invoice_no: invoiceNo,
    amount: 0,
    currency: "INR",
    status: "paid",
    pdf_url: invoiceDataUrl,
    metadata: {
      orderId: body.razorpayOrderId,
      paymentId: body.razorpayPaymentId,
    },
    issued_at: now.toISOString(),
  });

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "payment_verified",
    resource: "subscriptions",
    details: {
      subscriptionId: existingSubscription.id,
      razorpayOrderId: body.razorpayOrderId,
    },
  });

  const referralRecord = await supabaseServer
    .from("referrals")
    .select("id, commission_percent, status")
    .eq("referred_company_id", scope.companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (referralRecord.data && ["pending", "qualified"].includes(referralRecord.data.status ?? "")) {
    const amountPaid = Number(existingSubscription.amount_paid ?? 0);
    const commissionPercent = Number(referralRecord.data.commission_percent ?? 10);
    const commissionAmount = Number(((amountPaid * commissionPercent) / 100).toFixed(2));

    await supabaseServer
      .from("referrals")
      .update({
        status: "paid",
        qualified_at: now.toISOString(),
        paid_at: now.toISOString(),
        commission_amount: commissionAmount,
      })
      .eq("id", referralRecord.data.id);
  }

  return ok({ verified: true, subscriptionId: existingSubscription.id, invoiceNo });
}

