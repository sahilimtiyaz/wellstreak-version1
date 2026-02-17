import { fail, resolveCompanyScope } from "@/lib/api";
import { buildSimplePdf } from "@/lib/reporting";
import { supabaseServer } from "@/lib/supabase-server";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, context: RouteContext) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const { id } = await context.params;
  if (!id) {
    return fail("Invoice id is required.", 400);
  }

  const { data, error } = await supabaseServer
    .from("invoices")
    .select("*")
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return fail("Invoice not found.", 404, error?.message);
  }

  if (typeof data.pdf_url === "string" && data.pdf_url.startsWith("data:application/pdf;base64,")) {
    const buffer = Buffer.from(data.pdf_url.replace("data:application/pdf;base64,", ""), "base64");
    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${data.invoice_no}.pdf"`,
      },
    });
  }

  const pdf = buildSimplePdf({
    title: `Invoice ${data.invoice_no}`,
    lines: [
      `Amount: ${data.amount} ${data.currency}`,
      `Status: ${data.status}`,
      `Issued At: ${data.issued_at}`,
      `Company ID: ${data.company_id}`,
    ],
  });

  return new Response(pdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${data.invoice_no}.pdf"`,
    },
  });
}
