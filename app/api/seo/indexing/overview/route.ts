import { fail, ok } from "@/lib/api";
import { getIndexingOverview } from "@/lib/indexing-engine";

function isAuthorized(request: Request) {
  const configured = process.env.CRON_SECRET || process.env.COMMAND_CENTER_CRON_SECRET;
  if (!configured) {
    return false;
  }
  const provided = request.headers.get("x-cron-secret") || request.headers.get("x-command-center-secret");
  return provided === configured;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return fail("Unauthorized.", 401);
  }

  const overview = await getIndexingOverview();
  return ok(overview);
}
