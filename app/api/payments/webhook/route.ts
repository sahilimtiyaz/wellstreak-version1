import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { buildSimplePdf } from "@/lib/reporting";
import { logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

function computeCycleEndDate(planType: string | null, startedAt: Date) {
  const cycleEnd = new Date(startedAt);
  cycleEnd.setMonth(cycleEnd.getMonth() + (planType?.includes("yearly") ? 12 : 1));
  return cycleEnd;
}

function buildInvoiceNo(date: Date) {
  return `INV-${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getTime()).slice(-6)}`;
}

async function markReferralPaid(companyId: string, amountPaid: number, nowIso: string) {
  const referralRecord = await supabaseServer
    .from("referrals")
    .select("id, commission_percent, status")
    .eq("referred_company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!referralRecord.data || !["pending", "qualified"].includes(referralRecord.data.status ?? "")) {
    return;
  }

  const commissionPercent = Number(referralRecord.data.commission_percent ?? 10);
  const commissionAmount = Number(((amountPaid * commissionPercent) / 100).toFixed(2));

  await supabaseServer
    .from("referrals")
    .update({
      status: "paid",
      qualified_at: nowIso,
      paid_at: nowIso,
      commission_amount: commissionAmount,
    })
    .eq("id", referralRecord.data.id);
}

async function applyCapturedPayment(params: { orderId: string; paymentId: string }) {
  const subscriptionResult = await supabaseServer
    .from("subscriptions")
    .select("id, company_id, plan_type, amount_paid, status, razorpay_payment_id, started_at")
    .eq("razorpay_order_id", params.orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (subscriptionResult.error || !subscriptionResult.data) {
    return;
  }

  const subscription = subscriptionResult.data;
  const now = new Date();
  const nowIso = now.toISOString();
  const amountPaid = Number(subscription.amount_paid ?? 0);
  const alreadyProcessed =
    subscription.status === "active" && subscription.razorpay_payment_id === params.paymentId;

  if (!alreadyProcessed) {
    const cycleStart = now;
    const cycleEnd = computeCycleEndDate(subscription.plan_type ?? null, cycleStart);
    await supabaseServer
      .from("subscriptions")
      .update({
        status: "active",
        razorpay_payment_id: params.paymentId,
        started_at: subscription.started_at ?? cycleStart.toISOString(),
        ends_at: cycleEnd.toISOString(),
        next_billing_at: cycleEnd.toISOString(),
        trial_ends_at: null,
      })
      .eq("id", subscription.id);

    await supabaseServer
      .from("companies")
      .update({
        subscription_plan: subscription.plan_type ?? "single_monthly",
        trial_ends_at: null,
      })
      .eq("id", subscription.company_id);
  }

  const existingInvoice = await supabaseServer
    .from("invoices")
    .select("id")
    .eq("company_id", subscription.company_id)
    .eq("subscription_id", subscription.id)
    .contains("metadata", {
      orderId: params.orderId,
      paymentId: params.paymentId,
    })
    .limit(1)
    .maybeSingle();

  if (!existingInvoice.error && !existingInvoice.data) {
    const invoiceNo = buildInvoiceNo(now);
    const invoicePdf = buildSimplePdf({
      title: "Well Streak Payment Invoice",
      lines: [
        `Invoice No: ${invoiceNo}`,
        `Company ID: ${subscription.company_id}`,
        `Subscription ID: ${subscription.id}`,
        `Plan: ${subscription.plan_type ?? "unknown"}`,
        `Amount: INR ${amountPaid.toFixed(2)}`,
        `Razorpay Order ID: ${params.orderId}`,
        `Razorpay Payment ID: ${params.paymentId}`,
        `Issued At: ${nowIso}`,
      ],
    });
    const invoiceDataUrl = `data:application/pdf;base64,${invoicePdf.toString("base64")}`;

    await supabaseServer.from("invoices").insert({
      company_id: subscription.company_id,
      subscription_id: subscription.id,
      invoice_no: invoiceNo,
      amount: amountPaid,
      currency: "INR",
      status: "paid",
      pdf_url: invoiceDataUrl,
      metadata: {
        orderId: params.orderId,
        paymentId: params.paymentId,
      },
      issued_at: nowIso,
    });
  }

  await markReferralPaid(subscription.company_id, amountPaid, nowIso);

  await logAuditEvent({
    companyId: subscription.company_id,
    userId: null,
    action: alreadyProcessed ? "payment_webhook_idempotent" : "payment_webhook_captured",
    resource: "subscriptions",
    details: {
      subscriptionId: subscription.id,
      orderId: params.orderId,
      paymentId: params.paymentId,
      amountPaid,
    },
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return fail("Missing webhook signature or secret.", 400);
  }

  const expectedSignature = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const matches = (() => {
    try {
      return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
    } catch {
      return false;
    }
  })();
  if (!matches) {
    return fail("Invalid webhook signature.", 400);
  }

  const event = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          order_id?: string;
          id?: string;
          status?: string;
        };
      };
    };
  };

  if (event.event === "payment.captured") {
    const paymentEntity = event.payload?.payment?.entity;
    if (paymentEntity?.order_id && paymentEntity.id) {
      await applyCapturedPayment({
        orderId: paymentEntity.order_id,
        paymentId: paymentEntity.id,
      });
    }
  }

  if (event.event === "payment.failed") {
    const paymentEntity = event.payload?.payment?.entity;
    if (paymentEntity?.order_id) {
      await supabaseServer
        .from("subscriptions")
        .update({
          status: "past_due",
        })
        .eq("razorpay_order_id", paymentEntity.order_id);
    }
  }

  return ok({ received: true });
}
