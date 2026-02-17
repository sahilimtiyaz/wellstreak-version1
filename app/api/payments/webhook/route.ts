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
      await supabaseServer
        .from("subscriptions")
        .update({
          status: "active",
          razorpay_payment_id: paymentEntity.id,
        })
        .eq("razorpay_order_id", paymentEntity.order_id);
    }
  }

  return ok({ received: true });
}
