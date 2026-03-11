import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getReferralPromoCopy } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Referral Program | Well Streak AI",
  description:
    "Share Well Streak AI with another company and earn rewards when they activate their workspace.",
  alternates: {
    canonical: "https://wellstreakai.com/referral-program",
  },
};

export default function ReferralProgramPage() {
  const promo = getReferralPromoCopy();

  return (
    <PublicPageShell title={promo.title} subtitle={promo.description} kicker="REFERRAL LOOP">
      <section className="glass-card p-6 sm:p-7">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#0c1529] p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">STEP 1</p>
            <p className="mt-2 text-sm text-white/80">Create or open your workspace and generate your referral link.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0c1529] p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">STEP 2</p>
            <p className="mt-2 text-sm text-white/80">Share it with another business that wants AI employees or workflow automation.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0c1529] p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">STEP 3</p>
            <p className="mt-2 text-sm text-white/80">Track referral performance from your workspace once they activate.</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
            Start Free Trial
          </Link>
          <Link href="/dashboard/referrals" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Open Referral Dashboard
          </Link>
        </div>
      </section>
    </PublicPageShell>
  );
}
