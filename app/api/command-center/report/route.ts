import { fail, resolveCompanyScope } from "@/lib/api";
import { buildSimplePdf, toCsv } from "@/lib/reporting";
import { checkRateLimit, logAuditEvent } from "@/lib/security";
import { generateBusinessCommandCenterSnapshot } from "@/services/businessInsightEngine";

type ExportFormat = "csv" | "pdf";

function contentDisposition(filename: string) {
  return `attachment; filename="${filename}"`;
}

function rowsFromSnapshot(snapshot: Awaited<ReturnType<typeof generateBusinessCommandCenterSnapshot>>) {
  const rows: Array<Record<string, string | number>> = [
    { metric: "conversations_today", value: snapshot.executiveOverview.conversationsToday },
    { metric: "leads_detected", value: snapshot.executiveOverview.leadsDetected },
    { metric: "high_intent_customers", value: snapshot.executiveOverview.highIntentCustomers },
    { metric: "support_issues", value: snapshot.executiveOverview.supportIssues },
    { metric: "avg_ai_response_time_seconds", value: snapshot.executiveOverview.avgAiResponseTimeSeconds },
    { metric: "top_channel", value: snapshot.trends.topChannel },
    { metric: "peak_hours", value: snapshot.trends.peakHours },
    { metric: "top_product_requested", value: snapshot.trends.topProductRequested },
    { metric: "common_support_issue", value: snapshot.trends.commonSupportIssue },
    { metric: "generated_at", value: snapshot.dailyReport.generatedAt },
  ];

  snapshot.hotLeads.slice(0, 10).forEach((lead, index) => {
    rows.push({
      metric: `hot_lead_${index + 1}`,
      value: `${lead.customer} (${lead.channel.toUpperCase()}) score=${lead.intentScore}`,
    });
  });

  snapshot.strategicInsights.slice(0, 8).forEach((insight, index) => {
    rows.push({
      metric: `insight_${index + 1}`,
      value: `${insight.title} :: ${insight.recommendation}`,
    });
  });

  return rows;
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`command-center:report:${scope.companyId}`, 50, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const formatParam = new URL(request.url).searchParams.get("format") ?? "pdf";
  const format = (["csv", "pdf"].includes(formatParam) ? formatParam : "pdf") as ExportFormat;

  try {
    const snapshot = await generateBusinessCommandCenterSnapshot(scope.companyId, { persist: true });
    const rows = rowsFromSnapshot(snapshot);

    await logAuditEvent({
      companyId: scope.companyId,
      userId: scope.userId ?? null,
      action: "command_center_report_export",
      resource: "command_center_reports",
      details: {
        format,
      },
    });

    if (format === "csv") {
      return new Response(toCsv(rows), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": contentDisposition("wellstreak-command-center-report.csv"),
        },
      });
    }

    const pdf = buildSimplePdf({
      title: "WellStreak AI Daily Business Report",
      lines: [
        ...rows.map((row) => `${row.metric}: ${row.value}`),
        "",
        "Narrative Summary:",
        ...snapshot.dailyReport.text.split("\n"),
      ],
    });

    return new Response(pdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition("wellstreak-command-center-report.pdf"),
      },
    });
  } catch (error) {
    return fail("Failed to export command center report.", 500, String(error));
  }
}

