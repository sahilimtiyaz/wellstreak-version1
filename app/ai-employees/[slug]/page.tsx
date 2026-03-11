import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { buildAiEmployeeOverview, buildDirectoryFaq, getAiEmployee } from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type AiEmployeePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: AiEmployeePageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const employee = getAiEmployee(slug);

  if (!employee) {
    return {};
  }

  const url = `${BASE_URL}/ai-employees/${employee.slug}`;

  return {
    title: `${employee.title} | Well Streak AI`,
    description: employee.summary,
    alternates: {
      canonical: url,
    },
  };
}

export default async function AiEmployeeDetailPage(props: AiEmployeePageProps) {
  const { slug } = await props.params;
  const employee = getAiEmployee(slug);

  if (!employee) {
    notFound();
  }

  const shareUrl = `${BASE_URL}/ai-employees/${employee.slug}`;
  const overview = buildAiEmployeeOverview(employee);
  const schema = buildDirectoryFaq(employee.title);

  return (
    <PublicPageShell title={employee.title} subtitle={employee.summary} kicker="ROLE-BASED AI EMPLOYEE">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Role overview</h2>
            <p className="mt-3 text-sm text-white/80">{overview.intro}</p>
            <p className="mt-3 text-sm text-white/75">{overview.workflow}</p>
          </article>
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">What this employee handles</h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              {employee.bullets.map((bullet) => (
                <li key={bullet} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {bullet}
                </li>
              ))}
            </ul>
          </article>
          <PublicShareBar title={employee.title} url={shareUrl} text={employee.summary} />
        </section>
        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Deploy this role</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
                Start Free Trial
              </Link>
              <Link href="/dashboard/agents/new" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Hire Employee
              </Link>
            </div>
          </section>
        </aside>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </PublicPageShell>
  );
}
