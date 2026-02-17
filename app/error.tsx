"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/logger";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    void reportClientError(error, "app_error_boundary", {
      digest: error.digest ?? null,
      stack: error.stack ?? null,
    });
  }, [error]);

  return (
    <div className="min-h-screen grid place-items-center px-6 py-12 text-white">
      <div className="glass-card w-full max-w-xl p-6 text-center sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">SYSTEM ERROR</p>
        <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm muted">
          The event has been logged. You can retry this action or return to the homepage.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => reset()}>
            Try Again
          </button>
          <Link href="/" className="btn-ghost px-4 py-2 text-sm">
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
