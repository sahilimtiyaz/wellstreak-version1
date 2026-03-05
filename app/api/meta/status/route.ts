import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

function toObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  if (!scope.userId) {
    return fail("Missing user scope.", 401);
  }

  const { data, error } = await supabaseServer
    .from("meta_integrations")
    .select("business_id,waba_id,phone_number_id,phone_number_display,facebook_page_id,instagram_business_id,metadata,status,last_message_received_at")
    .eq("user_id", scope.userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return fail("Failed to load Meta status.", 500, error.message);
  }

  if (!data) {
    return ok({
      connected: false,
      status: "pending",
      businessId: null,
      wabaId: null,
      phoneNumberId: null,
      phoneNumberDisplay: null,
      facebookPageId: null,
      facebookPageName: null,
      instagramBusinessId: null,
      instagramUsername: null,
      lastMessageReceivedAt: null,
      webhookSubscribed: false,
    });
  }

  const metadata = toObject(data.metadata);

  return ok({
    connected: Boolean(data.business_id || data.waba_id || data.facebook_page_id || data.instagram_business_id),
    status: data.status ?? "connected",
    businessId: data.business_id ?? null,
    wabaId: data.waba_id ?? null,
    phoneNumberId: data.phone_number_id ?? null,
    phoneNumberDisplay: data.phone_number_display ?? null,
    facebookPageId: data.facebook_page_id ?? null,
    facebookPageName: typeof metadata.facebook_page_name === "string" ? metadata.facebook_page_name : null,
    instagramBusinessId: data.instagram_business_id ?? null,
    instagramUsername: typeof metadata.instagram_username === "string" ? metadata.instagram_username : null,
    lastMessageReceivedAt: data.last_message_received_at ?? null,
    webhookSubscribed: Boolean(metadata.webhookSubscribed),
  });
}
