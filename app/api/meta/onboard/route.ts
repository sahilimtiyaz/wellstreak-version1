import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type OnboardPayload = {
  business_id?: string | null;
  waba_id?: string | null;
  phone_number_id?: string | null;
};

function toObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

async function graphGet(
  path: string,
  accessToken: string,
  fields: string,
) {
  const url = new URL(`https://graph.facebook.com/v21.0/${path.replace(/^\//, "")}`);
  url.searchParams.set("fields", fields);
  url.searchParams.set("access_token", accessToken);

  const response = await fetch(url.toString());
  if (!response.ok) {
    return null;
  }
  return response.json().catch(() => null) as Promise<Record<string, unknown> | null>;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  if (!scope.userId) {
    return fail("Missing user scope.", 401);
  }

  const body = (await request.json().catch(() => ({}))) as OnboardPayload;
  const businessId = (body.business_id ?? "").trim();
  const wabaId = (body.waba_id ?? "").trim();
  const phoneNumberId = (body.phone_number_id ?? "").trim();

  if (!businessId && !wabaId && !phoneNumberId) {
    return fail("Missing onboarding identifiers.", 400);
  }

  let query = supabaseServer
    .from("meta_integrations")
    .select("id,business_id,waba_id,access_token,metadata")
    .eq("user_id", scope.userId)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (businessId) {
    query = query.eq("business_id", businessId);
  } else if (wabaId) {
    query = query.eq("waba_id", wabaId);
  }

  const lookup = await query.maybeSingle();
  if (lookup.error || !lookup.data) {
    return ok({
      updated: false,
      reason: "No existing Meta token mapping found yet. Complete Meta OAuth code exchange first.",
    });
  }

  const row = lookup.data;
  const nextMetadata = {
    ...toObject(row.metadata),
    onboarding_event_received_at: new Date().toISOString(),
  };

  let phoneNumberDisplay: string | null = null;
  let phoneVerifiedName: string | null = null;
  if (phoneNumberId && row.access_token) {
    const phoneInfo = await graphGet(
      phoneNumberId,
      row.access_token,
      "id,display_phone_number,verified_name",
    );
    phoneNumberDisplay =
      phoneInfo && typeof phoneInfo.display_phone_number === "string"
        ? phoneInfo.display_phone_number
        : null;
    phoneVerifiedName =
      phoneInfo && typeof phoneInfo.verified_name === "string"
        ? phoneInfo.verified_name
        : null;
  }

  const updateResult = await supabaseServer
    .from("meta_integrations")
    .update({
      business_id: businessId || row.business_id,
      waba_id: wabaId || row.waba_id,
      phone_number_id: phoneNumberId || null,
      phone_number_display: phoneNumberDisplay,
      phone_verified_name: phoneVerifiedName,
      status: "connected",
      metadata: nextMetadata,
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);

  if (updateResult.error) {
    return fail("Failed to update Meta onboarding details.", 500, updateResult.error.message);
  }

  const whatsappIntegration = await supabaseServer
    .from("integrations")
    .select("metadata,is_active")
    .eq("company_id", scope.companyId)
    .eq("platform", "whatsapp")
    .maybeSingle();

  const existingMetadata = toObject(whatsappIntegration.data?.metadata);
  const mergedMetadata = {
    ...existingMetadata,
    businessId: businessId || row.business_id || null,
    wabaId: wabaId || row.waba_id || null,
    phoneNumberId: phoneNumberId || null,
    phoneNumberDisplay,
    phoneVerifiedName,
    source: "meta_embedded_signup",
    onboardingUpdatedAt: new Date().toISOString(),
  };

  const upsertResult = await supabaseServer.from("integrations").upsert(
    {
      company_id: scope.companyId,
      platform: "whatsapp",
      access_token: row.access_token,
      is_active: true,
      metadata: mergedMetadata,
    },
    { onConflict: "company_id,platform" },
  );

  if (upsertResult.error) {
    return fail("Meta onboarding updated, but WhatsApp integration sync failed.", 500, upsertResult.error.message);
  }

  return ok({
    updated: true,
    businessId: businessId || row.business_id || null,
    wabaId: wabaId || row.waba_id || null,
    phoneNumberId: phoneNumberId || null,
    phoneNumberDisplay,
    phoneVerifiedName,
  });
}
