import Link from "next/link";

export default function PaymentSuccessPage() {
  return (
    <div className="app-shell flex min-h-screen items-center justify-center px-6 py-12">
      <div className="card w-full max-w-xl p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Payment Status</p>
        <h1 className="mt-2 text-3xl font-bold">Payment Successful</h1>
        <p className="mt-3 text-[var(--ink-muted)]">
          Your plan activation workflow has started. Subscription status will update after signature verification.
        </p>

        <div className="mt-6 grid gap-2 text-left text-sm text-[var(--ink-muted)]">
          <p>1. Razorpay payment captured</p>
          <p>2. Signature verified in backend</p>
          <p>3. Subscription status moved to active</p>
          <p>4. Plan lock and feature access applied</p>
        </div>

        <div className="mt-8 flex justify-center gap-2">
          <Link href="/dashboard" className="rounded-lg bg-[var(--brand)] px-4 py-2 font-semibold text-white">
            Go to Dashboard
          </Link>
          <Link href="/pricing" className="rounded-lg border border-[var(--border)] px-4 py-2 font-semibold">
            Back to Pricing
          </Link>
        </div>
      </div>
    </div>
  );
}
