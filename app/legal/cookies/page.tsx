import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Purpose of this Cookie Policy",
    points: [
      "This Cookie Policy describes how WellStreak AI uses cookies and similar technologies to operate, secure, and improve the Services.",
      "This policy should be read with the Privacy Policy and Terms of Service.",
    ],
  },
  {
    heading: "2.1 Categories of Cookies and Storage Technologies",
    points: [
      "Strictly necessary technologies: required for authentication, account security, session continuity, and basic platform functionality.",
      "Functional preference technologies: remember UI preferences such as theme settings, onboarding progress, and user interface controls.",
      "Performance technologies: measure service performance, reliability, and product interaction trends to improve operations.",
    ],
  },
  {
    heading: "2.2 What We Do Not Use for Sale of Data",
    points: [
      "WellStreak AI does not use cookies to sell personal data to third-party data brokers.",
      "Cookie and storage controls are designed primarily for service operation, security, and product quality.",
    ],
  },
  {
    heading: "3.1 Essential Cookies",
    points: [
      "Essential technologies cannot be disabled without affecting secure login, workspace access, and API interaction reliability.",
      "If essential storage is blocked at browser level, core service functions may fail or become unavailable.",
    ],
  },
  {
    heading: "3.2 Cookie Controls and Consent Choices",
    points: [
      "Where applicable, users may choose non-essential cookie preferences through product controls or browser settings.",
      "Consent changes may not remove logs already required for legal, fraud prevention, or security purposes.",
      "Users can clear browser-level storage based on their browser controls and device policies.",
    ],
  },
  {
    heading: "4.1 Third-Party Technologies",
    points: [
      "Some integrations or embedded services may set their own cookies, subject to their independent privacy and cookie terms.",
      "WellStreak AI does not control all third-party cookie behavior and recommends reviewing provider policies.",
    ],
  },
  {
    heading: "5.1 Retention and Security",
    points: [
      "Cookie and local storage retention depends on security, session, and operational requirements.",
      "Security-related storage can be retained as needed for abuse detection, incident response, and compliance obligations.",
    ],
  },
  {
    heading: "6.1 Jurisdiction and Updates",
    points: [
      "This policy is interpreted with applicable laws of India and related contractual frameworks.",
      "WellStreak AI may update this Cookie Policy periodically to reflect legal, technical, or operational changes.",
    ],
  },
];

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Cookie Policy</h1>
          <p className="mt-3 text-sm muted">
            Cookie and storage control framework for the WellStreak AI Business Performance Operating System.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 24, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {clauses.map((clause) => (
            <article key={clause.heading} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{clause.heading}</h2>
              <ul className="mt-3 space-y-2">
                {clause.points.map((point) => (
                  <li key={point} className="text-sm muted sm:text-base">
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
