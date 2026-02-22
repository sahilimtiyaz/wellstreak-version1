"use client";

export const dynamic = "force-dynamic";

import { Copy, LinkIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type ReferralStats = {
  referralCode: string | null;
  referralLink: string | null;
  totalReferrals: number;
  paidReferrals: number;
  totalCommissionPercent: number;
  totalCommissionAmount: number;
  items: Array<{
    id: string;
    status: string;
    referral_code: string;
    commission_percent: number;
    commission_amount: number;
    discount_percent: number;
    created_at: string;
    paid_at: string | null;
  }>;
};

export default function ReferralPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active) {
        return;
      }
      if (!context?.companyId) {
        setError("Workspace context not found.");
        setLoading(false);
        return;
      }
      const nextHeaders = buildClientScopeHeaders(context);
      if (!nextHeaders) {
        setError("Session not ready. Retry login.");
        setLoading(false);
        return;
      }
      setHeaders(nextHeaders);
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      const [codeRes, statsRes] = await Promise.all([
        fetch("/api/referral/my-code", { headers }),
        fetch("/api/referral/stats", { headers }),
      ]);

      if (!active) {
        return;
      }

      if (!codeRes.ok || !statsRes.ok) {
        setError("Failed to load referral dashboard.");
        setLoading(false);
        return;
      }

      const codePayload = (await codeRes.json()) as {
        data: { referralCode: string; referralLink: string };
      };
      const statsPayload = (await statsRes.json()) as { data: ReferralStats };
      setStats({
        ...statsPayload.data,
        referralCode: codePayload.data.referralCode,
        referralLink: codePayload.data.referralLink,
      });
      setLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, [headers]);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(`${label} copied.`);
      setError(null);
    } catch {
      setError(`Failed to copy ${label.toLowerCase()}.`);
    }
  };

  return (
    <DashboardShell
      title="Referral Program"
      description="Share your unique Well Streak referral link, track paid conversions, and monitor commission payouts."
    >
      <section className="grid gap-4 md:grid-cols-3">
        <article className="glass-card p-5">
          <p className="text-xs tracking-[0.14em] text-blue-300">TOTAL REFERRALS</p>
          <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">{loading ? "-" : stats?.totalReferrals ?? 0}</p>
        </article>
        <article className="glass-card p-5">
          <p className="text-xs tracking-[0.14em] text-blue-300">PAID REFERRALS</p>
          <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">{loading ? "-" : stats?.paidReferrals ?? 0}</p>
        </article>
        <article className="glass-card p-5">
          <p className="text-xs tracking-[0.14em] text-blue-300">TOTAL COMMISSION</p>
          <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">
            {loading ? "-" : `INR ${(stats?.totalCommissionAmount ?? 0).toFixed(2)}`}
          </p>
        </article>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        <article className="glass-card p-5">
          <p className="text-xs tracking-[0.14em] text-blue-300">YOUR UNIQUE CODE</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm">
              {loading ? "Loading..." : stats?.referralCode ?? "-"}
            </code>
            {stats?.referralCode ? (
              <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3 py-2 text-sm" onClick={() => void copy(stats.referralCode!, "Referral code")}>
                <Copy size={14} /> Copy Code
              </button>
            ) : null}
          </div>

          <p className="mt-4 text-xs tracking-[0.14em] text-blue-300">YOUR REFERRAL LINK</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="max-w-full overflow-x-auto rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs">
              {loading ? "Loading..." : stats?.referralLink ?? "-"}
            </code>
            {stats?.referralLink ? (
              <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3 py-2 text-sm" onClick={() => void copy(stats.referralLink!, "Referral link")}>
                <LinkIcon size={14} /> Copy Link
              </button>
            ) : null}
          </div>
        </article>

        <article className="glass-card p-5">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Referral Terms</h2>
          <ul className="mt-3 space-y-2 text-sm muted">
            <li>10% commission is issued only after successful paid conversion.</li>
            <li>Referred user gets up to 5% discount on the first paid cycle.</li>
            <li>One referral/coupon code per new workspace only.</li>
            <li>Self-referrals and abuse are rejected automatically.</li>
            <li>Well Streak may reject suspicious/fraudulent referrals.</li>
          </ul>
        </article>
      </section>

      <section className="mt-4 glass-card p-5">
        <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Referral History</h2>
        <div className="mt-3 space-y-2">
          {loading ? <div className="h-20 animate-pulse rounded-xl bg-white/10" /> : null}
          {!loading && (stats?.items?.length ?? 0) === 0 ? <p className="text-sm muted">No referrals yet.</p> : null}
          {!loading
            ? (stats?.items ?? []).map((item) => (
                <div key={item.id} className="glass-card-soft flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{item.referral_code}</p>
                    <p className="text-xs muted">
                      {new Date(item.created_at).toLocaleDateString()} | Discount {item.discount_percent}% | Commission {item.commission_percent}%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-cyan-200">{item.status.toUpperCase()}</p>
                    <p className="text-sm">INR {Number(item.commission_amount ?? 0).toFixed(2)}</p>
                  </div>
                </div>
              ))
            : null}
        </div>
      </section>

      {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
      {error ? <p className="mt-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
    </DashboardShell>
  );
}


