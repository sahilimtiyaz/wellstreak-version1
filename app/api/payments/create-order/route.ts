import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { PLAN_CONFIG } from "@/lib/constants";
import { createRazorpayClient } from "@/lib/razorpay";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { PlanType } from "@/lib/types";

type CreateOrderPayload = {
  planType: PlanType;
};

function buildRazorpayReceipt(companyId: string) {
  const compactCompanyId = companyId.replace(/-/g, "").slice(0, 12);
  const compactTime = Date.now().toString().slice(-10);
  return `ws_${compactCompanyId}_${compactTime}`.slice(0, 40);
}

function formatRazorpayError(error: unknown) {
  if (!error) {
    return "Unknown payment provider error.";
  }

  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message || "Unknown payment provider error.";
  }

  if (typeof error === "object") {
    const candidate = error as {
      error?: { description?: string; reason?: string; code?: string; source?: string; step?: string };
      description?: string;
      reason?: string;
      code?: string;
      source?: string;
      step?: string;
      message?: string;
      statusCode?: number;
    };

    const nested = candidate.error;
    const parts = [
      nested?.description,
      candidate.description,
      nested?.reason,
      candidate.reason,
      candidate.message,
      nested?.code,
      candidate.code,
      nested?.source,
      candidate.source,
      nested?.step,
      candidate.step,
      candidate.statusCode ? `status:${candidate.statusCode}` : null,
    ].filter(Boolean);

    if (parts.length > 0) {
      return parts.join(" | ");
    }

    try {
      return JSON.stringify(error);
    } catch {
      return "Unknown payment provider error.";
    }
  }

  return "Unknown payment provider error.";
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

  if (!["owner", "admin", "super_admin"].includes(scoped.role ?? "")) {
    return fail("Owner/Admin access required.", 403);
  }

  const limiter = checkRateLimit(`payments:create-order:${scope.companyId}`, 20, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json()) as CreateOrderPayload;
  const plan = body.planType ? PLAN_CONFIG[body.planType] : undefined;
  if (!plan) {
    return fail("Invalid planType.", 400);
  }

  const companyResult = await supabaseServer
    .from("companies")
    .select("*")
    .eq("id", scope.companyId)
    .maybeSingle();
  if (companyResult.error) {
    return fail("Failed to resolve company pricing context.", 500, companyResult.error.message);
  }

  const discountPercent = Math.max(
    0,
    Math.min(Number((companyResult.data as { referral_discount_percent?: number } | null)?.referral_discount_percent ?? 0), 5),
  );
  const paidHistory = await supabaseServer
    .from("subscriptions")
    .select("id")
    .eq("company_id", scope.companyId)
    .neq("plan_type", "trial")
    .in("status", ["active", "expired", "cancelled", "past_due"])
    .limit(1);
  if (paidHistory.error) {
    return fail("Failed to resolve discount eligibility.", 500, paidHistory.error.message);
  }
  const isFirstPaidCycle = (paidHistory.data ?? []).length === 0;
  const hasReferralDiscount =
    Boolean((companyResult.data as { referral_code_applied?: string | null } | null)?.referral_code_applied) &&
    discountPercent > 0 &&
    isFirstPaidCycle;
  const discountedAmountInPaise = hasReferralDiscount
    ? Math.round(plan.amountInPaise * ((100 - discountPercent) / 100))
    : plan.amountInPaise;
  const discountedAmountInInr = discountedAmountInPaise / 100;

  try {
    const razorpay = createRazorpayClient();
    const order = await razorpay.orders.create({
      amount: discountedAmountInPaise,
      currency: "INR",
      receipt: buildRazorpayReceipt(scope.companyId),
      notes: {
        company_id: scope.companyId,
        plan_type: body.planType,
        referral_discount_percent: String(discountPercent),
      },
    });

    await supabaseServer.from("subscriptions").insert({
      company_id: scope.companyId,
      plan_type: body.planType,
      status: "pending",
      razorpay_order_id: order.id,
      currency: "INR",
      amount_paid: discountedAmountInInr,
    });

    await logAuditEvent({
      companyId: scope.companyId,
      userId: scope.userId ?? null,
      action: "payment_order_created",
      resource: "subscriptions",
      details: {
        planType: body.planType,
        orderId: order.id,
        amountInInr: discountedAmountInInr,
        discountPercent,
      },
    });

    return ok({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID ?? "",
      planLabel: plan.label,
      discountPercent,
      finalAmountInInr: discountedAmountInInr,
    });
  } catch (error) {
    return fail("Failed to create payment order.", 500, formatRazorpayError(error));
  }
}
