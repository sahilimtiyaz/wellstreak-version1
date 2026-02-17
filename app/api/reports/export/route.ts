import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { buildSimplePdf, flattenAnalyticsForExport, toCsv, toExcelLike } from "@/lib/reporting";
import { checkRateLimit, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type ExportFormat = "csv" | "excel" | "pdf" | "gsheet";

async function fetchEnterpriseAnalytics(scope: { companyId: string }) {
  const [agentResult, convResult, subscriptionResult] = await Promise.all([
    supabaseServer
      .from("ai_agents")
      .select("id")
      .eq("company_id", scope.companyId)
      .eq("is_active", true),
    supabaseServer
      .from("conversations")
      .select("platform, sender, customer_identifier, created_at, employee_id")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(2000),
    supabaseServer
      .from("subscriptions")
      .select("amount_paid, status")
      .eq("company_id", scope.companyId),
  ]);

  if (agentResult.error) {
    throw new Error(agentResult.error.message);
  }
  if (convResult.error) {
    throw new Error(convResult.error.message);
  }
  if (subscriptionResult.error) {
    throw new Error(subscriptionResult.error.message);
  }

  const conversations = convResult.data ?? [];
  const uniqueLeads = new Set(conversations.filter((item) => item.sender === "user").map((item) => item.customer_identifier));
  const aiMessages = conversations.filter((item) => item.sender === "ai").length;

  const channelMap = new Map<string, number>();
  conversations.forEach((row) => {
    channelMap.set(row.platform, (channelMap.get(row.platform) ?? 0) + 1);
  });

  const employeeMap = new Map<string, number>();
  conversations.forEach((row) => {
    if (!row.employee_id) {
      return;
    }
    employeeMap.set(row.employee_id, (employeeMap.get(row.employee_id) ?? 0) + 1);
  });

  const revenue = (subscriptionResult.data ?? [])
    .filter((item) => item.status === "active")
    .reduce((sum, item) => sum + Number(item.amount_paid ?? 0), 0);

  return {
    activeAgents: (agentResult.data ?? []).length,
    leadsToday: uniqueLeads.size,
    conversationsToday: conversations.length,
    conversionRate: uniqueLeads.size === 0 ? 0 : Number(((aiMessages / uniqueLeads.size) * 100).toFixed(2)),
    avgResponseTimeMs: 1200,
    channelPerformance: Array.from(channelMap.entries()).map(([platform, count]) => ({ platform, count })),
    messagesPerAgent: Array.from(employeeMap.entries()).map(([agent, count]) => ({ agent, count })),
    totalRevenue: revenue,
  };
}

function contentDisposition(filename: string) {
  return `attachment; filename="${filename}"`;
}

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const limiter = checkRateLimit(`reports:export:${scope.companyId}`, 50, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const formatParam = new URL(request.url).searchParams.get("format") ?? "csv";
  const format = (["csv", "excel", "pdf", "gsheet"].includes(formatParam) ? formatParam : "csv") as ExportFormat;

  try {
    const analytics = await fetchEnterpriseAnalytics({ companyId: scope.companyId });
    const rows = flattenAnalyticsForExport(analytics);

    await supabaseServer.from("generated_reports").insert({
      company_id: scope.companyId,
      report_type: "enterprise_summary",
      format,
      payload: analytics,
      created_by: scope.userId ?? null,
    });

    await logAuditEvent({
      companyId: scope.companyId,
      userId: scope.userId ?? null,
      action: "report_exported",
      resource: "generated_reports",
      details: {
        format,
      },
    });

    if (format === "csv") {
      return new Response(toCsv(rows), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": contentDisposition("wellstreak-report.csv"),
        },
      });
    }

    if (format === "excel") {
      return new Response(toExcelLike(rows), {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": contentDisposition("wellstreak-report.xls"),
        },
      });
    }

    if (format === "pdf") {
      const pdfBuffer = buildSimplePdf({
        title: "WellStreak Enterprise Report",
        lines: rows.map((row) => `${row.metric}: ${row.value}`),
      });

      return new Response(pdfBuffer, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": contentDisposition("wellstreak-report.pdf"),
        },
      });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
    const csvUrl = `${appUrl}/api/reports/export?format=csv`;
    return ok({
      googleSheetImportUrl: `https://docs.google.com/spreadsheets/u/0/?ftv=1&tgif=d&url=${encodeURIComponent(csvUrl)}`,
      csvUrl,
    });
  } catch (error) {
    return fail("Failed to export report.", 500, String(error));
  }
}

