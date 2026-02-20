import { createHash } from "crypto";
import { ok } from "@/lib/api";

export const dynamic = "force-dynamic";

function resolveClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return cfIp;
  }

  return "unknown";
}

export async function GET(request: Request) {
  const ip = resolveClientIp(request);
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 24);

  return ok({ ipHash });
}

