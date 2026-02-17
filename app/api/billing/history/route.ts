import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const limiter = checkRateLimit(`billing:history:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const [subscriptions, invoices] = await Promise.all([
    supabaseServer
      .from("subscriptions")
      .select("id, plan_type, status, amount_paid, currency, started_at, ends_at, next_billing_at, created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false }),
    supabaseServer
      .from("invoices")
      .select("id, invoice_no, amount, currency, status, issued_at, created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false }),
  ]);

  if (subscriptions.error) {
    return fail("Failed to fetch subscriptions.", 500, subscriptions.error.message);
  }
  if (invoices.error) {
    return fail("Failed to fetch invoices.", 500, invoices.error.message);
  }

  return ok({
    subscriptions: subscriptions.data ?? [],
    invoices: invoices.data ?? [],
  });
}

