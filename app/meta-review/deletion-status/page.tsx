import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

type DeletionStatusPageProps = {
  searchParams?: Promise<{
    code?: string;
  }>;
};

export default async function DeletionStatusPage(props: DeletionStatusPageProps) {
  const searchParams = (await props.searchParams) ?? {};
  const code = (searchParams.code ?? "").trim();

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">META DATA DELETION</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Data Deletion Request Received
          </h1>
          <p className="mt-3 text-sm muted">
            Your data deletion request has been recorded by the Well Streak AI compliance system and queued for
            processing.
          </p>

          <div className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            Confirmation code: <span className="font-semibold">{code || "not_provided"}</span>
          </div>

          <p className="mt-4 text-sm text-white/75">
            For additional follow-up, contact{" "}
            <a href="mailto:privacy@wellstreakai.com" className="font-semibold text-cyan-200 hover:text-cyan-100">
              privacy@wellstreakai.com
            </a>
            .
          </p>

          <div className="mt-6">
            <Link href="/meta-review" className="btn-ghost inline-flex px-4 py-2 text-sm font-semibold">
              Back to Meta Review Guide
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

