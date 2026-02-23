import crypto from "node:crypto";
import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { buildSimplePdf } from "@/lib/reporting";
import { isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type VerifyPayload = {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

function computeCycleEndDate(planType: string | null, startedAt: Date) {
  const cycleEnd = new Date(startedAt);
  cycleEnd.setMonth(cycleEnd.getMonth() + (planType?.includes("yearly") ? 12 : 1));
  return cycleEnd;
}

function buildInvoiceNo(date: Date) {
  return `INV-${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getTime()).slice(-6)}`;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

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
    .select("id, plan_type, amount_paid, status, razorpay_payment_id, started_at")
    .eq("company_id", scope.companyId)
    .eq("razorpay_order_id", body.razorpayOrderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!existingSubscription) {
    return fail("Subscription record not found for this payment.", 404);
  }

  const now = new Date();
  const amountPaid = Number(existingSubscription.amount_paid ?? 0);
  const alreadyVerified =
    existingSubscription.status === "active" &&
    existingSubscription.razorpay_payment_id === body.razorpayPaymentId;

  if (!alreadyVerified) {
    const cycleStart = now;
    const cycleEnd = computeCycleEndDate(existingSubscription.plan_type ?? null, cycleStart);
    const { error } = await supabaseServer
      .from("subscriptions")
      .update({
        status: "active",
        razorpay_payment_id: body.razorpayPaymentId,
        started_at: existingSubscription.started_at ?? cycleStart.toISOString(),
        ends_at: cycleEnd.toISOString(),
        next_billing_at: cycleEnd.toISOString(),
        trial_ends_at: null,
        amount_paid: amountPaid,
      })
      .eq("id", existingSubscription.id);

    if (error) {
      return fail("Payment verified but subscription update failed.", 500, error.message);
    }

    await supabaseServer
      .from("companies")
      .update({
        subscription_plan: existingSubscription.plan_type ?? "single_monthly",
        trial_ends_at: null,
      })
      .eq("id", scope.companyId);
  }

  const existingInvoice = await supabaseServer
    .from("invoices")
    .select("id, invoice_no")
    .eq("company_id", scope.companyId)
    .eq("subscription_id", existingSubscription.id)
    .contains("metadata", {
      orderId: body.razorpayOrderId,
      paymentId: body.razorpayPaymentId,
    })
    .limit(1)
    .maybeSingle();
  if (existingInvoice.error) {
    return fail("Payment verified but failed to validate invoice.", 500, existingInvoice.error.message);
  }

  let invoiceNo = existingInvoice.data?.invoice_no ?? null;
  if (!invoiceNo) {
    invoiceNo = buildInvoiceNo(now);
    const invoicePdf = buildSimplePdf({
      title: "Well Streak Payment Invoice",
      lines: [
        `Invoice No: ${invoiceNo}`,
        `Company ID: ${scope.companyId}`,
        `Subscription ID: ${existingSubscription.id}`,
        `Plan: ${existingSubscription.plan_type ?? "unknown"}`,
        `Amount: INR ${amountPaid.toFixed(2)}`,
        `Razorpay Order ID: ${body.razorpayOrderId}`,
        `Razorpay Payment ID: ${body.razorpayPaymentId}`,
        `Issued At: ${now.toISOString()}`,
      ],
    });

    const invoiceDataUrl = `data:application/pdf;base64,${invoicePdf.toString("base64")}`;
    const invoiceInsert = await supabaseServer.from("invoices").insert({
      company_id: scope.companyId,
      subscription_id: existingSubscription.id,
      invoice_no: invoiceNo,
      amount: amountPaid,
      currency: "INR",
      status: "paid",
      pdf_url: invoiceDataUrl,
      metadata: {
        orderId: body.razorpayOrderId,
        paymentId: body.razorpayPaymentId,
      },
      issued_at: now.toISOString(),
    });
    if (invoiceInsert.error) {
      return fail("Payment verified but failed to create invoice.", 500, invoiceInsert.error.message);
    }
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: alreadyVerified ? "payment_verify_idempotent" : "payment_verified",
    resource: "subscriptions",
    details: {
      subscriptionId: existingSubscription.id,
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      amountPaid,
      invoiceNo,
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

