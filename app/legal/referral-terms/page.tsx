const sections = [
  {
    title: "Eligibility",
    points: [
      "Referral program is available for registered WellStreak users with an active account.",
      "Each user receives one unique referral code and shareable referral link.",
      "Referred workspace must be a new customer account.",
    ],
  },
  {
    title: "Rewards",
    points: [
      "Referrer earns 10% commission on successful paid conversion.",
      "Referred workspace receives up to 5% discount on first paid cycle.",
      "Commission is credited only after payment is confirmed.",
    ],
  },
  {
    title: "Restrictions",
    points: [
      "Self-referral is not allowed and will be rejected.",
      "Only one referral/coupon code can be applied per workspace.",
      "Fraud, duplicate accounts, and abuse may result in reward cancellation.",
    ],
  },
  {
    title: "Program Control",
    points: [
      "WellStreak may pause or modify referral terms to prevent abuse.",
      "Final validation of referral payout remains with WellStreak compliance review.",
      "Disputed referrals must be raised within 30 days of conversion.",
    ],
  },
];

export default function ReferralTermsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
        <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Referral Program Terms</h1>
        <p className="mt-3 text-sm muted">
          These terms define referral eligibility, rewards, restrictions, and payout conditions for the WellStreak referral program.
        </p>
      </section>

      <section className="mt-6 grid gap-4">
        {sections.map((section) => (
          <article key={section.title} className="glass-card p-5 sm:p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">{section.title}</h2>
            <ul className="mt-3 space-y-2 text-sm muted">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </main>
  );
}

