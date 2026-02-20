import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

type PermissionUsage = {
  permission: string;
  purpose: string;
  apiCalls: string[];
  uiPath: string;
};

const permissionUsage: PermissionUsage[] = [
  {
    permission: "public_profile",
    purpose: "Identify reviewer account in OAuth session before workspace integration is stored.",
    apiCalls: ["/me"],
    uiPath: "Login -> Dashboard -> Integrations",
  },
  {
    permission: "pages_show_list",
    purpose: "List the pages the reviewer manages and attach selected page to company workspace.",
    apiCalls: ["/me/accounts"],
    uiPath: "Dashboard -> Integrations -> Connect Facebook",
  },
  {
    permission: "pages_read_engagement",
    purpose: "Read page details used for channel health status and analytics context.",
    apiCalls: ["/{page-id}?fields=id,name,fan_count"],
    uiPath: "Dashboard -> Integrations + Analytics",
  },
  {
    permission: "pages_messaging",
    purpose: "Receive and send customer messages using AI employees for support and sales automation.",
    apiCalls: ["/{page-id}/conversations", "/{page-id}/messages"],
    uiPath: "Chat Console + Integration Flow",
  },
  {
    permission: "pages_manage_metadata",
    purpose: "Configure subscriptions and metadata for messaging/webhook connectivity.",
    apiCalls: ["/{page-id}/subscribed_apps"],
    uiPath: "Dashboard -> Integrations",
  },
  {
    permission: "pages_utility_messaging",
    purpose: "Enable utility follow-up delivery for approved support communication cases.",
    apiCalls: ["/me/messages (utility delivery)"],
    uiPath: "Chat Console (support workflows)",
  },
  {
    permission: "business_management",
    purpose: "Read business asset context for company-level integration ownership.",
    apiCalls: ["/me/businesses"],
    uiPath: "Dashboard -> Integrations",
  },
  {
    permission: "whatsapp_business_management",
    purpose: "Validate WhatsApp business phone assets before activation.",
    apiCalls: ["/{phone-number-id}"],
    uiPath: "Dashboard -> Integrations -> WhatsApp",
  },
  {
    permission: "whatsapp_business_messaging",
    purpose: "Send and receive WhatsApp messages through AI routing.",
    apiCalls: ["/{phone-number-id}/messages"],
    uiPath: "Chat Console + Integrations",
  },
];

const reviewerChecklist = [
  "Login with the reviewer test account and complete workspace bootstrap.",
  "Open Dashboard > Integrations and connect Facebook or Instagram via OAuth.",
  "Validate webhook by setting callback URL and verify token in Meta.",
  "Run an integration connection test and confirm status changes to Connected.",
  "Open Chat Console and send a test message through connected channel context.",
  "Call data deletion callback endpoint and verify confirmation response.",
  "Call deauthorize callback endpoint and verify request is logged.",
];

export default function MetaReviewPage() {
  const baseUrl = "https://wellstreakai.com";

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">META APP REVIEW</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Well Streak AI Reviewer Instructions
          </h1>
          <p className="mt-2 text-sm muted">
            This page documents exact permission usage, reproducible test steps, callback endpoints, and reviewer entry
            points for Meta App Review.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/meta-demo" className="btn-brand inline-flex px-4 py-2 text-sm">
              Open Reviewer Demo
            </Link>
            <a href="/api/meta/review-manifest" className="btn-ghost inline-flex px-4 py-2 text-sm font-semibold">
              Open Review Manifest JSON
            </a>
          </div>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <article className="glass-card p-5 sm:p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Required Endpoints</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p>
                OAuth callback:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/api/integrations/oauth/callback</code>
              </p>
              <p>
                Webhook callback:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/api/integrations/webhook</code>
              </p>
              <p>
                Data deletion:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/api/meta/data-deletion</code>
              </p>
              <p>
                Deauthorize:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/api/meta/deauthorize</code>
              </p>
            </div>
          </article>

          <article className="glass-card p-5 sm:p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Reviewer Reproduction Steps</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm muted">
              {reviewerChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </article>
        </section>

        <section className="mt-6 glass-card p-5 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Permission Usage Matrix</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-white/80">
                  <th className="px-3 py-2">Permission</th>
                  <th className="px-3 py-2">Why Needed</th>
                  <th className="px-3 py-2">API Calls</th>
                  <th className="px-3 py-2">UI Path</th>
                </tr>
              </thead>
              <tbody>
                {permissionUsage.map((row) => (
                  <tr key={row.permission} className="border-b border-white/10 align-top">
                    <td className="px-3 py-2 font-semibold text-cyan-200">{row.permission}</td>
                    <td className="px-3 py-2 text-white/80">{row.purpose}</td>
                    <td className="px-3 py-2 text-white/70">
                      {row.apiCalls.map((call) => (
                        <code key={call} className="mr-1 inline-block rounded bg-white/10 px-1 py-0.5">
                          {call}
                        </code>
                      ))}
                    </td>
                    <td className="px-3 py-2 text-white/70">{row.uiPath}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

