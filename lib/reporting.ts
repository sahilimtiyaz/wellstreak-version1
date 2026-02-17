import { formatISO } from "date-fns";

export type EnterpriseAnalytics = {
  activeAgents: number;
  leadsToday: number;
  conversationsToday: number;
  conversionRate: number;
  avgResponseTimeMs: number;
  aiCostToday: number;
  channelPerformance: Array<{ platform: string; count: number }>;
  messagesPerAgent: Array<{ agent: string; count: number }>;
  totalRevenue: number;
};

export function toCsv(rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) {
    return "metric,value\n";
  }

  const headers = Object.keys(rows[0]);
  const escape = (value: string | number) => {
    const safe = String(value ?? "");
    if (safe.includes(",") || safe.includes("\n") || safe.includes("\"")) {
      return `"${safe.replaceAll("\"", "\"\"")}"`;
    }
    return safe;
  };

  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escape(row[header] ?? "")).join(",")),
  ];

  return `${lines.join("\n")}\n`;
}

export function toExcelLike(rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) {
    return "metric\tvalue\n";
  }

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join("\t"),
    ...rows.map((row) => headers.map((header) => String(row[header] ?? "")).join("\t")),
  ];
  return `${lines.join("\n")}\n`;
}

// Minimal PDF generator for tabular text export.
export function buildSimplePdf(params: { title: string; lines: string[] }) {
  const esc = (value: string) =>
    value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");

  const safeLines = [params.title, ...params.lines].slice(0, 44);
  const textContent = safeLines
    .map((line, idx) => `${idx === 0 ? "BT /F1 16 Tf 48 790 Td" : "T* /F1 10 Tf"} (${esc(line)}) Tj`)
    .join("\n");

  const stream = `${textContent}\nET`;

  const objects: string[] = [];
  objects.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj");
  objects.push("2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj");
  objects.push(
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
  );
  objects.push("4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj");
  objects.push(`5 0 obj << /Length ${Buffer.byteLength(stream, "utf8")} >> stream\n${stream}\nendstream endobj`);

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${object}\n`;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index <= objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

export function flattenAnalyticsForExport(analytics: EnterpriseAnalytics) {
  const rows: Array<Record<string, string | number>> = [
    { metric: "active_agents", value: analytics.activeAgents },
    { metric: "leads_today", value: analytics.leadsToday },
    { metric: "conversations_today", value: analytics.conversationsToday },
    { metric: "conversion_rate", value: analytics.conversionRate.toFixed(2) },
    { metric: "avg_response_time_ms", value: analytics.avgResponseTimeMs.toFixed(0) },
    { metric: "ai_cost_today_usd", value: analytics.aiCostToday.toFixed(6) },
    { metric: "total_revenue", value: analytics.totalRevenue.toFixed(2) },
    { metric: "generated_at", value: formatISO(new Date()) },
  ];

  analytics.channelPerformance.forEach((item) => {
    rows.push({
      metric: `channel_${item.platform}`,
      value: item.count,
    });
  });

  analytics.messagesPerAgent.forEach((item) => {
    rows.push({
      metric: `agent_${item.agent}`,
      value: item.count,
    });
  });

  return rows;
}
