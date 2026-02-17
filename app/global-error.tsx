"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/logger";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    void reportClientError(error, "app_global_error", {
      digest: error.digest ?? null,
      stack: error.stack ?? null,
    });
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div className="min-h-screen grid place-items-center bg-[#0a0f1c] px-6 py-12 text-white">
          <div className="glass-card w-full max-w-xl p-6 text-center sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">CRITICAL ERROR</p>
            <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">
              Platform temporarily unavailable
            </h1>
            <p className="mt-2 text-sm muted">
              We logged this failure. Retry now or return to homepage.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => reset()}>
                Retry
              </button>
              <Link href="/" className="btn-ghost px-4 py-2 text-sm">
                Home
              </Link>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
