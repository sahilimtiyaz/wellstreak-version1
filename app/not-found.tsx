import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen grid place-items-center px-6 py-12 text-white">
      <div className="glass-card w-full max-w-xl p-6 text-center sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">404</p>
        <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 text-sm muted">
          The route you requested does not exist in this workspace.
        </p>
        <Link href="/" className="btn-brand mt-5 inline-flex px-4 py-2 text-sm">
          Back Home
        </Link>
      </div>
    </div>
  );
}
