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
      redirectUri: `${baseUrl}/dashboard/integrations`,
      oauthExchange: `${baseUrl}/api/meta/oauth`,
      webhook: `${baseUrl}/api/meta/webhook`,
      dataDeletion: `${baseUrl}/api/meta/data-deletion`,
      deauthorize: `${baseUrl}/api/meta/deauthorize`,
    },
    permissionUsage: [
      {
        permission: "pages_show_list",
        purpose: "List Facebook Pages managed by the authorized business owner during Meta connect.",
        apiCalls: ["/me/accounts"],
        uiPath: "/dashboard/integrations -> Connect Meta Business",
      },
      {
        permission: "pages_read_engagement",
        purpose: "Read Page metadata needed to confirm the correct Page and attach it to the workspace.",
        apiCalls: ["/{page-id}?fields=id,name,fan_count"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "pages_messaging",
        purpose: "Read and respond to Messenger conversations for the connected Page.",
        apiCalls: ["/{page-id}/conversations", "/{page-id}/messages"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "business_management",
        purpose: "Read business-owned Meta asset context during connection.",
        apiCalls: ["/me/businesses"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "instagram_basic",
        purpose: "Read the connected Instagram business account profile to identify the linked account.",
        apiCalls: ["/{instagram-business-id}?fields=id,username"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "instagram_manage_messages",
        purpose: "Read and respond to Instagram Direct messages for the connected business account.",
        apiCalls: ["/{instagram-business-id}/messages"],
        uiPath: "/dashboard/integrations",
      },
      {
        permission: "whatsapp_business_management",
        purpose: "Read and validate connected WhatsApp business assets such as WABA and phone number information.",
        apiCalls: ["/{business-id}/owned_whatsapp_business_accounts", "/{waba-id}/phone_numbers"],
        uiPath: "/dashboard/integrations -> Connect Meta Business",
      },
      {
        permission: "whatsapp_business_messaging",
        purpose: "Send and receive WhatsApp customer messages after connection.",
        apiCalls: ["/{phone-number-id}/messages"],
        uiPath: "/dashboard/integrations",
      },
    ],
    reviewerFlow: [
      "Open /meta-review for complete reviewer instructions.",
      "Login using reviewer credentials and open /dashboard/integrations.",
      "Click Connect Meta Business and complete the embedded signup flow.",
      "Confirm the connected business, Page, Instagram account, and WhatsApp details are displayed in Integrations.",
      "Trigger data deletion callback via /api/meta/data-deletion.",
      "Trigger deauthorize callback via /api/meta/deauthorize.",
    ],
  });
}
