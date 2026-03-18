"use client";

export const dynamic = "force-dynamic";

import { Download, FileSpreadsheet, FileText, Sheet } from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type BillingHistoryPayload = {
  subscriptions: Array<{
    id: string;
    plan_type: string;
    status: string;
    amount_paid: number;
    currency: string;
    created_at: string;
  }>;
  invoices: Array<{
    id: string;
    invoice_no: string;
    amount: number;
    currency: string;
    status: string;
    issued_at: string;
  }>;
};

export default function ReportsPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<BillingHistoryPayload | null>(null);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        return;
      }
      const nextHeaders = buildClientScopeHeaders(context);
      if (!nextHeaders) {
        return;
      }
      setHeaders(nextHeaders);

      const historyRes = await fetch("/api/billing/history", { headers: nextHeaders });
      if (!historyRes.ok) {
        return;
      }
      const payload = (await historyRes.json()) as { data: BillingHistoryPayload };
      if (!active) {
        return;
      }
      setHistory(payload.data);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const openExport = async (format: "csv" | "excel" | "pdf" | "gsheet") => {
    if (!headers) {
      return;
    }

    setStatus(null);
    setError(null);

    if (format === "gsheet") {
      const response = await fetch("/api/reports/export?format=gsheet", { headers });
      if (!response.ok) {
        setError("Failed to generate Google Sheet import link.");
        return;
      }
      const payload = (await response.json()) as { data: { googleSheetImportUrl: string } };
      window.open(payload.data.googleSheetImportUrl, "_blank", "noopener,noreferrer");
      setStatus("Google Sheet import link opened.");
      return;
    }

    const response = await fetch(`/api/reports/export?format=${format}`, { headers });
    if (!response.ok) {
      setError("Failed to generate export.");
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      format === "csv"
        ? "wellstreak-report.csv"
        : format === "excel"
          ? "wellstreak-report.xls"
          : "wellstreak-report.pdf";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatus(`${format.toUpperCase()} export downloaded.`);
  };

  return (
    <DashboardShell
      title="Business Reports"
      description="Generate business-ready reports and export in PDF, CSV, Excel, or Google Sheet format."
    >
      <section className="grid gap-4 lg:grid-cols-4">
        <ExportCard icon={<FileText size={16} />} title="PDF Report" description="Business summary in printable format." onClick={() => void openExport("pdf")} />
        <ExportCard icon={<Download size={16} />} title="CSV Report" description="Raw performance insights for BI tooling." onClick={() => void openExport("csv")} />
        <ExportCard icon={<FileSpreadsheet size={16} />} title="Excel Report" description="Spreadsheet-ready export for operations." onClick={() => void openExport("excel")} />
        <ExportCard icon={<Sheet size={16} />} title="Google Sheet" description="Open business report import link directly in Sheets." onClick={() => void openExport("gsheet")} />
      </section>

      {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
      {error ? <p className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Billing History</h2>
          <div className="mt-3 space-y-2">
            {(history?.subscriptions ?? []).length === 0 ? <p className="text-sm muted">No subscription records available yet.</p> : null}
            {(history?.subscriptions ?? []).slice(0, 10).map((item) => (
              <div key={item.id} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                <p className="font-semibold uppercase">{item.plan_type}</p>
                <p className="text-xs muted">{item.status} | {item.currency} {item.amount_paid ?? 0}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Invoices</h2>
          <div className="mt-3 space-y-2">
            {(history?.invoices ?? []).length === 0 ? <p className="text-sm muted">No invoices generated yet.</p> : null}
            {(history?.invoices ?? []).slice(0, 10).map((invoice) => (
              <InvoiceRow key={invoice.id} invoice={invoice} headers={headers} />
            ))}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}

function ExportCard(props: { icon: React.ReactNode; title: string; description: string; onClick: () => void }) {
  return (
    <article className="glass-card p-4 sm:p-5">
      <div className="inline-flex rounded-lg border border-cyan-300/40 bg-cyan-500/10 p-2 text-cyan-200">{props.icon}</div>
      <p className="mt-3 font-[var(--font-space-grotesk)] text-lg font-bold">{props.title}</p>
      <p className="mt-1 text-sm muted">{props.description}</p>
      <button type="button" className="btn-brand mt-4 px-4 py-2 text-sm" onClick={props.onClick}>
        Generate
      </button>
    </article>
  );
}

function InvoiceRow(props: {
  invoice: {
    id: string;
    invoice_no: string;
    amount: number;
    currency: string;
    status: string;
    issued_at: string;
  };
  headers: Record<string, string> | null;
}) {
  const [downloading, setDownloading] = useState(false);

  const downloadInvoice = async () => {
    if (!props.headers) {
      return;
    }
    setDownloading(true);
    const response = await fetch(`/api/billing/invoice/${props.invoice.id}`, {
      headers: props.headers,
    });
    if (response.ok) {
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${props.invoice.invoice_no}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    }
    setDownloading(false);
  };

  return (
    <div className="glass-card-soft flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm">
      <div>
        <p className="font-semibold">{props.invoice.invoice_no}</p>
        <p className="text-xs muted">
          {props.invoice.currency} {props.invoice.amount} | {props.invoice.status}
        </p>
      </div>
      <button type="button" className="btn-ghost px-3 py-1 text-xs" onClick={() => void downloadInvoice()} disabled={downloading}>
        {downloading ? "..." : "PDF"}
      </button>
    </div>
  );
}


