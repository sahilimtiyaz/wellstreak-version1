import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const { data, error } = await supabaseServer
    .from("conversations")
    .select("platform, sender, created_at")
    .eq("company_id", scope.companyId);

  if (error) {
    return fail("Failed to fetch usage data.", 500, error.message);
  }

  const usageByPlatform = (data ?? []).reduce<Record<string, number>>((acc, item) => {
    const key = item.platform ?? "unknown";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const aiMessages = (data ?? []).filter((item) => item.sender === "ai").length;
  const userMessages = (data ?? []).filter((item) => item.sender === "user").length;

  return ok({
    totalMessages: (data ?? []).length,
    aiMessages,
    userMessages,
    usageByPlatform,
  });
}
