import { ok } from "@/lib/api";
import { getBlogPerformanceSnapshot } from "@/lib/blog";

export const dynamic = "force-dynamic";

export async function GET() {
  return ok(getBlogPerformanceSnapshot());
}

