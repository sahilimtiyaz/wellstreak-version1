import { NextResponse } from "next/server";
import type { CompanyScopedHeaders } from "@/lib/types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        message,
        details: details ?? null,
      },
    },
    { status },
  );
}

export function readCompanyScopedHeaders(request: Request): CompanyScopedHeaders | null {
  const companyId = request.headers.get("x-company-id");
  const userId = request.headers.get("x-user-id") ?? undefined;

  if (!companyId) {
    return null;
  }

  return { companyId, userId };
}
