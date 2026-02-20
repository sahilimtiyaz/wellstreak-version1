import { ok } from "@/lib/api";

const baseUrl = "https://wellstreakai.com";

export async function GET() {
  return ok({
    app: {
      name: "Well Streak AI",
      domain: baseUrl,
      reviewerPage: `${baseUrl}/meta-review`,
      demoPage: `${baseUrl}/meta-demo`,
    },
    callbackEndpoints: {
      oauthStart: `${baseUrl}/api/integrations/oauth/start`,
      oauthCallback: `${baseUrl}/api/integrations/oauth/callback`,
      webhook: `${baseUrl}/api/integrations/webhook`,
      dataDeletion: `${baseUrl}/api/meta/data-deletion`,
      deauthorize: `${baseUrl}/api/meta/deauthorize`,
    },
    permissionUsage: [
      {
        permission: "public_profile",
        purpose: "Read signed-in account identity during OAuth connect flow.",
        apiCalls: ["/me"],
        uiPath: "/dashboard/integrations -> Connect Facebook/Instagram",
      },
      {
        permission: "pages_show_list",
        purpose: "List Facebook Pages managed by the authorized user for channel routing.",
        apiCalls: ["/me/accounts"],
        uiPath: "/dashboard/integrations -> Connect Facebook",
      },
      {
        permission: "pages_read_engagement",
        purpose: "Read page details to optimize AI response logic and analytics context.",
        apiCalls: ["/{page-id}?fields=id,name,fan_count"],
        uiPath: "/dashboard/integrations + /dashboard/analytics",
      },
      {
        permission: "pages_messaging",
        purpose: "Read and respond to customer messages through AI employees.",
        apiCalls: ["/{page-id}/conversations", "/{page-id}/messages"],
        uiPath: "/chat + /dashboard/integrations",
      },
      {
        permission: "pages_manage_metadata",
        purpose: "Manage webhook subscriptions and messaging metadata for connected pages.",
        apiCalls: ["/{page-id}/subscribed_apps"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "pages_utility_messaging",
        purpose: "Send utility follow-ups where applicable for support workflows.",
        apiCalls: ["/me/messages (utility type)"],
        uiPath: "/chat (support automation)",
      },
      {
        permission: "business_management",
        purpose: "Read business asset context required for enterprise workspace linking.",
        apiCalls: ["/me/businesses"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "whatsapp_business_management",
        purpose: "Configure and validate WhatsApp business assets.",
        apiCalls: ["/{phone-number-id}"],
        uiPath: "/dashboard/integrations -> WhatsApp Cloud API",
      },
      {
        permission: "whatsapp_business_messaging",
        purpose: "Send and receive WhatsApp customer conversations with AI routing.",
        apiCalls: ["/{phone-number-id}/messages"],
        uiPath: "/chat + /dashboard/integrations",
      },
    ],
    reviewerFlow: [
      "Open /meta-review for complete reviewer instructions.",
      "Login using reviewer credentials and open /dashboard/integrations.",
      "Connect Facebook or Instagram through OAuth flow.",
      "Validate webhook endpoint using provided callback token.",
      "Trigger data deletion callback via /api/meta/data-deletion.",
      "Trigger deauthorize callback via /api/meta/deauthorize.",
    ],
  });
}

