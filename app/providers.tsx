"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { reportClientError } from "@/lib/logger";

type ProvidersProps = {
  children: ReactNode;
};

export default function Providers({ children }: ProvidersProps) {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      void reportClientError(event.error ?? event.message, "window_error", {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      void reportClientError(event.reason, "window_unhandled_rejection");
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return <>{children}</>;
}
