import { fail, ok } from "@/lib/api";
import { PLAN_CONFIG } from "@/lib/constants";
import { createRazorpayClient } from "@/lib/razorpay";
import type { PlanType } from "@/lib/types";

const LEGACY_PLAN_MAP: Record<string, PlanType | "trial"> = {
  trial: "trial",
  monthly_single: "single_monthly",
  yearly_single: "single_yearly",
  monthly_all: "team_monthly",
  yearly_all: "team_yearly",
};

export async function POST(req: Request) {
  try {
    const { planId } = (await req.json()) as { planId?: string };
    if (!planId || !LEGACY_PLAN_MAP[planId]) {
      return fail("Invalid plan", 400);
    }

    if (LEGACY_PLAN_MAP[planId] === "trial") {
      return ok({
        trial: true,
        plan: "7 Day Free Trial",
      });
    }

    const plan = PLAN_CONFIG[LEGACY_PLAN_MAP[planId] as PlanType];
    const razorpay = createRazorpayClient();
    const order = await razorpay.orders.create({
      amount: plan.amountInPaise,
      currency: "INR",
      receipt: `wellstreak_${Date.now()}`,
    });

    return ok({
      orderId: order.id,
      amount: order.amount,
      currency: "INR",
      key: process.env.RAZORPAY_KEY_ID ?? "",
      plan: plan.label,
    });
  } catch (error) {
    return fail("Failed to create order", 500, String(error));
  }
}
