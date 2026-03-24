import { fail, ok } from "@/lib/api";
import { runIndexingCycle } from "@/lib/indexing-engine";

function isAuthorized(request: Request) {
  const configured = process.env.CRON_SECRET || process.env.COMMAND_CENTER_CRON_SECRET;
  if (!configured) {
    return false;
  }
  const provided = request.headers.get("x-cron-secret") || request.headers.get("x-command-center-secret");
  return provided === configured;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return fail("Unauthorized.", 401);
  }

  const url = new URL(request.url);
  const batchLimit = Number(url.searchParams.get("limit") || process.env.SEO_INDEXING_BATCH_SIZE || 200);
  const result = await runIndexingCycle({
    batchLimit: Number.isFinite(batchLimit) && batchLimit > 0 ? batchLimit : 200,
  });

  return ok(result);
}
