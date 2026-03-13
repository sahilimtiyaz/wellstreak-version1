import { supabaseServer } from "@/lib/supabase-server";

type WorkspaceWelcomeEmailInput = {
  userId: string;
  companyId: string;
  email: string | null | undefined;
  fullName?: string | null;
};

type DeliveryResult =
  | { ok: true; sent: boolean; skipped?: string }
  | { ok: false; sent: false; error: string };

function normalizeEmail(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase() ?? "";
  return normalized.length > 0 ? normalized : null;
}

function fallbackName(email: string | null, fullName?: string | null) {
  const trimmed = fullName?.trim();
  if (trimmed) {
    return trimmed;
  }
  if (email) {
    return email.split("@")[0] || "there";
  }
  return "there";
}

async function hasAlreadySent(userId: string, companyId: string) {
  const result = await supabaseServer
    .from("audit_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .eq("action", "workspace_signup_email_sent")
    .limit(1)
    .maybeSingle();

  if (result.error) {
    return false;
  }
  return Boolean(result.data?.id);
}

async function markSent(userId: string, companyId: string, email: string) {
  await supabaseServer.from("audit_logs").insert({
    company_id: companyId,
    user_id: userId,
    action: "workspace_signup_email_sent",
    resource: "workspace_onboarding",
    details: {
      email,
      sent_at: new Date().toISOString(),
    },
  });
}

function buildWelcomeEmailHtml(name: string) {
  return `
    <div style="background:#060b18;padding:32px 16px;font-family:Arial,sans-serif;color:#e5eefb;">
      <div style="max-width:600px;margin:0 auto;background:#0d1730;border:1px solid rgba(99,179,237,0.22);border-radius:18px;padding:32px;">
        <div style="font-size:13px;letter-spacing:0.16em;color:#6ec8ff;font-weight:700;">WELL STREAK AI</div>
        <h1 style="margin:16px 0 10px;font-size:28px;line-height:1.2;color:#ffffff;">Welcome to WellStreak AI — Your AI Workforce is Ready</h1>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#c7d4ee;">Hello ${name},</p>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#c7d4ee;">
          Congratulations! Your WellStreak AI workspace has been successfully created.
        </p>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#c7d4ee;">You now have access to your AI workforce platform where you can:</p>
        <ul style="margin:0 0 20px 18px;padding:0;color:#c7d4ee;line-height:1.8;font-size:15px;">
          <li>Hire AI employees for Sales, Support, and HR</li>
          <li>Train employees using your company knowledge</li>
          <li>Connect WhatsApp, Instagram, and other channels</li>
          <li>Automate conversations and workflows</li>
          <li>Monitor performance from your dashboard</li>
        </ul>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#c7d4ee;">Next steps to get started:</p>
        <ol style="margin:0 0 24px 18px;padding:0;color:#c7d4ee;line-height:1.8;font-size:15px;">
          <li>Hire your first AI employee</li>
          <li>Add company knowledge for training</li>
          <li>Connect your communication channels</li>
          <li>Start automating conversations</li>
        </ol>
        <a href="https://wellstreakai.com/dashboard" style="display:inline-block;padding:12px 18px;border-radius:999px;background:linear-gradient(90deg,#4f8cff,#31d6c8);color:#051120;text-decoration:none;font-weight:700;">
          Open My Dashboard
        </a>
        <p style="margin:24px 0 0;font-size:14px;line-height:1.7;color:#9fb3d8;">
          If you need help setting up your workspace, our team is here to assist.<br /><br />
          Welcome to the future of business automation.<br />
          — WellStreak AI Team
        </p>
      </div>
    </div>
  `;
}

export async function sendWorkspaceWelcomeEmail(input: WorkspaceWelcomeEmailInput): Promise<DeliveryResult> {
  const email = normalizeEmail(input.email);
  if (!email) {
    return { ok: true, sent: false, skipped: "missing_email" };
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || process.env.SUPPORT_EMAIL?.trim();
  if (!resendApiKey || !fromEmail) {
    return { ok: true, sent: false, skipped: "email_not_configured" };
  }

  if (await hasAlreadySent(input.userId, input.companyId)) {
    return { ok: true, sent: false, skipped: "already_sent" };
  }

  const recipientName = fallbackName(email, input.fullName);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Welcome to WellStreak AI — Your AI Workforce is Ready",
        html: buildWelcomeEmailHtml(recipientName),
      }),
    });

    if (!response.ok) {
      const details = await response.text();
      return { ok: false, sent: false, error: `Resend failed: ${response.status} ${details}` };
    }

    await markSent(input.userId, input.companyId, email);
    return { ok: true, sent: true };
  } catch (error) {
    return {
      ok: false,
      sent: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
