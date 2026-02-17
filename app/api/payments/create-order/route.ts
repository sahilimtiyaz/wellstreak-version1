import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { PLAN_CONFIG } from "@/lib/constants";
import { createRazorpayClient } from "@/lib/razorpay";
import { logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { PlanType } from "@/lib/types";

type CreateOrderPayload = {
  planType: PlanType;
};

export async function POST(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as CreateOrderPayload;
  const plan = body.planType ? PLAN_CONFIG[body.planType] : undefined;
  if (!plan) {
    return fail("Invalid planType.", 400);
  }

  try {
    const razorpay = createRazorpayClient();
    const order = await razorpay.orders.create({
      amount: plan.amountInPaise,
      currency: "INR",
      receipt: `wellstreak_${scope.companyId}_${Date.now()}`,
      notes: {
        company_id: scope.companyId,
        plan_type: body.planType,
      },
    });

    await supabaseServer.from("subscriptions").insert({
      company_id: scope.companyId,
      plan_type: body.planType,
      status: "pending",
      razorpay_order_id: order.id,
      currency: "INR",
      amount_paid: plan.amountInInr,
    });

    await logAuditEvent({
      companyId: scope.companyId,
      userId: scope.userId ?? null,
      action: "payment_order_created",
      resource: "subscriptions",
      details: {
        planType: body.planType,
        orderId: order.id,
        amountInInr: plan.amountInInr,
      },
    });

    return ok({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID ?? "",
      planLabel: plan.label,
    });
  } catch (error) {
    return fail("Failed to create payment order.", 500, String(error));
  }
}
