import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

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
      const updateResult = await supabaseServer
        .from("subscriptions")
        .update({
          status: "active",
          razorpay_payment_id: paymentEntity.id,
        })
        .eq("razorpay_order_id", paymentEntity.order_id)
        .select("id, company_id, amount_paid")
        .maybeSingle();

      if (updateResult.data?.company_id) {
        const referralRecord = await supabaseServer
          .from("referrals")
          .select("id, commission_percent, status")
          .eq("referred_company_id", updateResult.data.company_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (referralRecord.data && ["pending", "qualified"].includes(referralRecord.data.status ?? "")) {
          const amountPaid = Number(updateResult.data.amount_paid ?? 0);
          const commissionPercent = Number(referralRecord.data.commission_percent ?? 10);
          const commissionAmount = Number(((amountPaid * commissionPercent) / 100).toFixed(2));

          await supabaseServer
            .from("referrals")
            .update({
              status: "paid",
              qualified_at: new Date().toISOString(),
              paid_at: new Date().toISOString(),
              commission_amount: commissionAmount,
            })
            .eq("id", referralRecord.data.id);
        }
      }
    }
  }

  return ok({ received: true });
}
