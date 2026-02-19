import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. What This Policy Covers",
    paragraphs: [
      "This Cookie Policy explains how Well Streak uses cookies and similar storage technologies across marketing pages, authentication flows, and dashboard operations.",
      "Some technologies are essential for secure access and cannot be disabled without affecting core service functionality.",
    ],
  },
  {
    title: "2. Essential Cookies and Session Storage",
    paragraphs: [
      "Essential cookies and storage tokens are used for authentication, session continuity, CSRF protection, and secure workspace operations.",
      "Without these controls, login flows, role validation, and secure API interactions may fail or become unreliable.",
    ],
  },
  {
    title: "3. Functional Preferences",
    paragraphs: [
      "Well Streak stores limited preference data to improve product usability, such as theme mode, tour progress, and selected UI state.",
      "These preference settings are designed to improve user experience and do not replace account-level security controls.",
    ],
  },
  {
    title: "4. Security and Abuse Prevention Signals",
    paragraphs: [
      "Security-related storage may be used to support request validation, rate limiting context, suspicious activity detection, and platform protection.",
      "These controls reduce abuse risk and help preserve service availability for all workspace users.",
    ],
  },
  {
    title: "5. Analytics and Product Improvement",
    paragraphs: [
      "Operational analytics in Well Streak focus on platform events and service health metrics rather than ad-tracking behavior. We use this information to improve reliability, usability, and performance.",
      "Analytics data is handled according to the Privacy Policy and scoped to service improvement and operational insight use cases.",
    ],
  },
  {
    title: "6. Managing Cookies",
    paragraphs: [
      "Users can manage cookies through browser settings. Blocking essential cookies may prevent access to authenticated workflows or degrade core platform behavior.",
      "For policy and privacy requests related to storage technologies, contact support@wellstreakai.com.",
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
            This page explains how cookies and related storage technologies are used to secure and operate Well Streak
            services.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{section.title}</h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-sm muted sm:text-base">
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}


