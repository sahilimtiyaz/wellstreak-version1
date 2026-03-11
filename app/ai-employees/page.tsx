import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getAiEmployeeDirectory } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "AI Employees Directory | Well Streak AI",
  description:
    "Browse the public AI employee directory for sales, support, HR, bookings, and retention workflows.",
  alternates: {
    canonical: "https://wellstreakai.com/ai-employees",
  },
};

export default function AiEmployeesDirectoryPage() {
  const employees = getAiEmployeeDirectory();

  return (
    <PublicPageShell
      title="AI Employees Directory"
      subtitle="Searchable public pages for role-based AI employees built around real business workflows."
      kicker="AI EMPLOYEE DIRECTORY"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {employees.map((employee) => (
          <article key={employee.slug} className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">{employee.title}</h2>
            <p className="mt-3 text-sm text-white/75">{employee.summary}</p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              {employee.bullets.map((bullet) => (
                <li key={bullet} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {bullet}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <Link href={`/ai-employees/${employee.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                Open Page
              </Link>
              <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Try It
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
