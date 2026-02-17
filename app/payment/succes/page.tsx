export const dynamic = "force-dynamic";

import Link from "next/link";

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen grid-overlay px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-xl glass-card p-5 text-center sm:p-8">
        <p className="text-xs font-semibold tracking-[0.15em] text-emerald-300">PAYMENT STATUS</p>
        <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Payment Successful</h1>
        <p className="mt-3 muted">
          Subscription activation flow is running. Plan state will update after payment verification and webhook confirmation.
        </p>

        <div className="mt-6 space-y-2 rounded-xl border border-[#2f4672] bg-[#0f1c34] p-4 text-left text-sm muted">
          <p>1. Order created via backend</p>
          <p>2. Razorpay payment processed</p>
          <p>3. Signature verified</p>
          <p>4. Subscription switched to active</p>
        </div>

        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/dashboard" className="btn-brand px-4 py-2">Go to Dashboard</Link>
          <Link href="/dashboard/billing" className="btn-ghost px-4 py-2">Open Billing</Link>
        </div>
      </div>
    </div>
  );
}


