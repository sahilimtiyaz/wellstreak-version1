import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "Security Architecture",
    paragraphs: [
      "Well Streak applies a tenant-isolated architecture so customer records are scoped to workspace boundaries. Application routes, subscription checks, and company-scoped data resolution are enforced before business operations execute.",
      "The platform is designed with least-privilege principles in mind. Access paths are validated through authenticated context, role checks, and workspace ownership controls across sensitive workflows.",
    ],
  },
  {
    title: "Identity and Access Controls",
    paragraphs: [
      "Authentication supports secure account access with provider-based login, session handling, and email verification controls. Internal authorization logic distinguishes owner, admin, member, and super admin capabilities.",
      "For team operations, Well Streak supports controlled access management so workspace administrators can govern who can configure integrations, billing, and AI behavior settings.",
    ],
  },
  {
    title: "Integration and Token Security",
    paragraphs: [
      "Integration secrets are stored using encrypted handling patterns and are never intended for client-side exposure. Webhook endpoints are validated with signature checks where supported, including billing and channel callbacks.",
      "Connection testing and status visibility are built into integration flows to reduce misconfiguration risk and provide operators with clear activation state before traffic is routed.",
    ],
  },
  {
    title: "Application Protection and Abuse Controls",
    paragraphs: [
      "API routes use rate limiting and origin validation to reduce abuse, scripted misuse, and cross-origin request risk. Security-sensitive actions are recorded into audit logs for traceability and operational review.",
      "Well Streak continuously prioritizes secure defaults in production paths, including billing operations, admin workflows, and externally reachable integration endpoints.",
    ],
  },
  {
    title: "Monitoring, Reporting, and Response",
    paragraphs: [
      "The platform maintains operational observability through analytics, audit trails, and workflow status telemetry. This enables faster investigation when unusual behavior or integration anomalies are detected.",
      "If you discover a security concern, report it to support@wellstreakai.com with reproduction details, affected route, and impact scope. Responsible disclosure is encouraged and reviewed with priority.",
    ],
  },
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">SECURITY</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Security and Platform Trust
          </h1>
          <p className="mt-3 max-w-4xl text-sm muted sm:text-base">
            Well Streak is engineered for production-grade AI workforce operations, combining secure defaults, auditable actions,
            and controlled access patterns designed for modern SaaS teams.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{section.title}</h2>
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


