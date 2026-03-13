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
    permission: "pages_show_list",
    purpose: "List the Facebook Pages the business owner manages during Meta connection.",
    apiCalls: ["/me/accounts"],
    uiPath: "Login -> Dashboard -> Integrations -> Connect Meta Business",
  },
  {
    permission: "pages_read_engagement",
    purpose: "Read Page details required to confirm the correct business Page and attach it to the workspace.",
    apiCalls: ["/{page-id}?fields=id,name,fan_count"],
    uiPath: "Dashboard -> Integrations",
  },
  {
    permission: "pages_messaging",
    purpose: "Read and respond to Messenger conversations after a business owner connects their Page.",
    apiCalls: ["/{page-id}/conversations", "/{page-id}/messages"],
    uiPath: "Dashboard -> Integrations -> Connected Meta Channels",
  },
  {
    permission: "business_management",
    purpose: "Read business asset context so connected Facebook, Instagram, and WhatsApp assets are linked to the correct workspace.",
    apiCalls: ["/me/businesses"],
    uiPath: "Dashboard -> Integrations",
  },
  {
    permission: "instagram_basic",
    purpose: "Read the connected Instagram business account profile so the platform can identify and display the linked account.",
    apiCalls: ["/{instagram-business-id}?fields=id,username"],
    uiPath: "Dashboard -> Integrations -> Connected Meta Channels",
  },
  {
    permission: "instagram_manage_messages",
    purpose: "Read and respond to Instagram Direct messages for the connected business account.",
    apiCalls: ["/{instagram-business-id}/messages"],
    uiPath: "Dashboard -> Integrations -> Connected Meta Channels",
  },
  {
    permission: "whatsapp_business_management",
    purpose: "Read and validate connected WhatsApp Business assets such as WABA and phone number information.",
    apiCalls: ["/{business-id}/owned_whatsapp_business_accounts", "/{waba-id}/phone_numbers"],
    uiPath: "Dashboard -> Integrations -> Connect Meta Business",
  },
  {
    permission: "whatsapp_business_messaging",
    purpose: "Send and receive WhatsApp customer messages through the connected business account.",
    apiCalls: ["/{phone-number-id}/messages"],
    uiPath: "Dashboard -> Integrations -> Connected Meta Channels",
  },
];

const reviewerChecklist = [
  "Open wellstreakai.com/login and sign in with the reviewer test account.",
  "Open Dashboard > Integrations.",
  "Click Connect Meta Business and complete the Meta embedded signup flow.",
  "Return to Integrations and confirm the connected business, Page, Instagram account, and WhatsApp details are displayed.",
  "Call the data deletion endpoint and confirm the deletion status page returns a confirmation code.",
  "Call the deauthorize endpoint and confirm the callback returns a received response.",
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
                Review entry page:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/meta-review</code>
              </p>
              <p>
                Demo page:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/meta-demo</code>
              </p>
              <p>
                Redirect URI:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/dashboard/integrations</code>
              </p>
              <p>
                Meta webhook callback:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">{baseUrl}/api/meta/webhook</code>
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
          <p className="mt-2 text-sm muted">
            This matrix matches the current Meta App Review submission for the embedded signup flow used on the live
            integrations page.
          </p>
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
