import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";
import { generateBusinessCommandCenterSnapshot } from "@/services/businessInsightEngine";

function isAuthorized(request: Request) {
  const configured = process.env.COMMAND_CENTER_CRON_SECRET || process.env.CRON_SECRET;
  if (!configured) {
    return false;
  }
  const provided = request.headers.get("x-command-center-secret") || request.headers.get("x-cron-secret");
  return provided === configured;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return fail("Unauthorized.", 401);
  }

  const url = new URL(request.url);
  const companyId = url.searchParams.get("company_id");
  const dryRun = url.searchParams.get("dry_run") === "1";

  const targets: string[] = [];
  if (companyId) {
    targets.push(companyId);
  } else {
    const companiesResult = await supabaseServer.from("companies").select("id").order("created_at", { ascending: false }).limit(200);
    if (companiesResult.error) {
      return fail("Failed to load companies for command center cron.", 500, companiesResult.error.message);
    }
    targets.push(...(companiesResult.data ?? []).map((item) => item.id));
  }

  const processed: Array<{ companyId: string; ok: boolean; details?: string }> = [];
  for (const target of targets) {
    try {
      await generateBusinessCommandCenterSnapshot(target, { persist: !dryRun });
      processed.push({ companyId: target, ok: true });
    } catch (error) {
      processed.push({ companyId: target, ok: false, details: String(error) });
    }
  }

  return ok({
    processedCount: processed.length,
    successCount: processed.filter((item) => item.ok).length,
    failedCount: processed.filter((item) => !item.ok).length,
    dryRun,
    results: processed,
  });
}

