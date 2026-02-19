import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "Why Well Streak Exists",
    paragraphs: [
      "Well Streak was built for organizations that are tired of automation that looks good in demos but breaks under real operations. Most teams do not need another generic chatbot. They need a structured AI workforce system that can be assigned to real functions, trained against approved knowledge, and measured with business outcomes.",
      "Our focus is role clarity over novelty. Every AI employee in Well Streak is tied to a business objective such as lead conversion, support resolution, or hiring workflow support. The platform architecture is intentionally designed so operators can set boundaries, control behavior, and scale responses without adding operational chaos.",
    ],
  },
  {
    title: "What Makes the Platform Different",
    paragraphs: [
      "Well Streak uses role-based AI employees rather than one universal assistant for all use cases. This design improves consistency because each employee has a clear purpose, scoped instructions, and dedicated training context.",
      "Teams can define company profile, product lines, policies, pricing logic, objection handling, and scenario-specific guidance. The system then assembles prompts from structured data instead of relying on uncontrolled memory drift. This creates higher trust for founders, operations leads, and compliance teams.",
    ],
  },
  {
    title: "Enterprise Mindset for SMBs",
    paragraphs: [
      "Small and medium businesses deserve enterprise-grade infrastructure without enterprise overhead. Well Streak delivers the same governance principles used in larger systems: tenant isolation, subscription controls, audit visibility, role-based routing, and configurable data boundaries.",
      "The goal is practical leverage. Teams should be able to onboard quickly, deploy safely, and iterate intelligently. That means fewer disconnected tools, faster response operations, and better conversion reliability across channels.",
    ],
  },
  {
    title: "Operational Philosophy",
    paragraphs: [
      "Automation should reduce repetitive work while preserving accountability. Well Streak is designed so humans remain in control of policy, escalation, quality thresholds, and business-critical decisions.",
      "Our product approach is built around measurable outcomes: faster first response times, improved lead coverage, lower support queue pressure, and more stable customer communication quality across high-volume periods.",
    ],
  },
  {
    title: "Global Growth Vision",
    paragraphs: [
      "Well Streak is built to support businesses operating in multiple regions, languages, and channel ecosystems. Our long-term roadmap includes deeper AI employee specialization, more integration surfaces, and stronger governance tooling for larger organizations.",
      "We are building a category-defining AI workforce layer where businesses can hire, train, and operate digital employees with the same confidence they expect from core business infrastructure.",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.18em] text-cyan-200">ABOUT WELL STREAK AI</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold sm:text-6xl">
            Structured AI Workforce Infrastructure
          </h1>
          <p className="mt-5 max-w-4xl text-base muted sm:text-lg">
            Well Streak helps businesses deploy role-based AI employees that operate with clarity, control, and measurable
            business impact across sales, support, and HR workflows.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">{section.title}</h2>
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



