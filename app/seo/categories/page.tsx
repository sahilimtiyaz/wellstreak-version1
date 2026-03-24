import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { getSeoPagesByKind } from "@/lib/seo-expansion";

const GROUPS = [
  { title: "Industry Pages", kind: "industry" as const },
  { title: "Industry Lead Pages", kind: "industry_lead" as const },
  { title: "Industry Support Pages", kind: "industry_support" as const },
  { title: "Role + Industry Pages", kind: "role_industry" as const },
  { title: "Tool + Industry Pages", kind: "tool_industry" as const },
  { title: "How-To Pages", kind: "problem" as const },
];

export default function SeoCategoriesPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">SEO DISCOVERY</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI Automation Categories</h1>
          <p className="mt-4 max-w-4xl text-sm muted sm:text-base">
            Explore category hubs for industries, workflows, support, AI roles, and high-intent automation use cases.
          </p>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          {GROUPS.map((group) => {
            const pages = getSeoPagesByKind(group.kind).slice(0, 24);
            return (
              <article key={group.kind} className="glass-card p-5 sm:p-6">
                <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{group.title}</h2>
                <div className="mt-4 flex flex-col gap-2 text-sm">
                  {pages.map((page) => (
                    <Link key={page.slug} href={`/${page.slug}`} className="text-cyan-200 transition hover:text-cyan-100">
                      {page.h1}
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
