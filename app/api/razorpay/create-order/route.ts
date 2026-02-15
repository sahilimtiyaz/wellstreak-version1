import { NextResponse } from "next/server";
import Razorpay from "razorpay";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

const PLANS = {
  trial: { amount: 0, label: "7 Day Free Trial" },
  monthly_single: { amount: 299900, label: "Monthly – 1 AI Staff" },
  monthly_all: { amount: 749900, label: "Monthly – All AI Staff" },
  yearly_single: { amount: 3579900, label: "Yearly – 1 AI Staff" },
  yearly_all: { amount: 8989900, label: "Yearly – All AI Staff" },
};

export async function POST(req: Request) {
  try {
    const { planId } = await req.json();
    const plan = PLANS[planId as keyof typeof PLANS];

    if (!plan) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    if (plan.amount === 0) {
      return NextResponse.json({
        trial: true,
        plan: plan.label,
      });
    }

    const order = await razorpay.orders.create({
      amount: plan.amount,
      currency: "INR",
      receipt: `wellstreak_${Date.now()}`,
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: "INR",
      key: process.env.RAZORPAY_KEY_ID,
      plan: plan.label,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
