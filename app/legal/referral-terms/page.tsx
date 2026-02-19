import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Program Eligibility",
    points: [
      "Referral participation is available to registered Well Streak users with valid accounts.",
      "Each eligible user receives a unique referral code and link tied to their account.",
      "Referred organizations must be new customer entities not previously billed by Well Streak.",
    ],
  },
  {
    title: "2. Referred User Benefits",
    points: [
      "Qualified referred accounts may receive promotional discount benefits as defined in the active referral program.",
      "Discounts may be limited to first paid cycle and may not combine with all other promotions.",
      "Final discount application is validated at checkout and subject to anti-abuse review.",
    ],
  },
  {
    title: "3. Referrer Rewards",
    points: [
      "Referrers may earn commission when referred accounts complete verified paid conversion.",
      "Commission status progresses through pending, qualified, and paid states based on billing verification.",
      "Payout timing may depend on refund windows, fraud checks, and payment confirmation integrity.",
    ],
  },
  {
    title: "4. Prohibited Referral Activity",
    points: [
      "Self-referrals, duplicate account structures, fake identities, and circular referrals are prohibited.",
      "Automated code abuse, coupon manipulation, and fraudulent traffic generation are prohibited.",
      "Any attempt to exploit referral economics may result in reward forfeiture and account action.",
    ],
  },
  {
    title: "5. Validation and Disputes",
    points: [
      "Well Streak retains sole authority to validate referral attribution and payout eligibility.",
      "Customers must report referral disputes within 30 days of conversion event date.",
      "Incomplete evidence or delayed claims may prevent successful dispute resolution.",
    ],
  },
  {
    title: "6. Program Changes",
    points: [
      "Well Streak may modify referral rates, discount structure, qualification logic, or program availability at any time.",
      "Program updates apply prospectively unless otherwise required by law or explicit contractual commitments.",
      "Continuing participation after updates indicates acceptance of revised referral terms.",
    ],
  },
];

export default function ReferralTermsPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Referral Program Terms
          </h1>
          <p className="mt-3 text-sm muted">
            These terms govern referral eligibility, discount use, reward qualification, and anti-abuse controls.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{section.title}</h2>
              <ul className="mt-3 space-y-2">
                {section.points.map((point) => (
                  <li key={point} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}


