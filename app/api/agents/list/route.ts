import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type AgentRow = {
  id: string;
  display_name: string;
  role_key: string;
  role_label: string;
  monthly_price: number;
  status: string;
  is_active: boolean;
  tone: string;
  created_at: string;
};

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`agents:list:${scope.companyId}`, 160, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { data: agents, error: agentsError } = await supabaseServer
    .from("ai_agents")
    .select("id, display_name, role_key, role_label, monthly_price, status, is_active, tone, created_at")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false });

  if (agentsError) {
    return fail("Failed to load agents.", 500, agentsError.message);
  }

  const ids = (agents ?? []).map((item) => item.id);
  const { data: channels } =
    ids.length > 0
      ? await supabaseServer
          .from("agent_channels")
          .select("agent_id, platform, is_active")
          .in("agent_id", ids)
      : { data: [] as Array<{ agent_id: string; platform: string; is_active: boolean }> };

  const map = new Map<string, Array<{ platform: string; isActive: boolean }>>();
  (channels ?? []).forEach((channel) => {
    const list = map.get(channel.agent_id) ?? [];
    list.push({ platform: channel.platform, isActive: channel.is_active });
    map.set(channel.agent_id, list);
  });

  const normalized = (agents as AgentRow[]).map((agent) => ({
    id: agent.id,
    displayName: agent.display_name,
    roleKey: agent.role_key,
    roleLabel: agent.role_label,
    monthlyPrice: Number(agent.monthly_price ?? 0),
    status: agent.status,
    isActive: agent.is_active,
    tone: agent.tone,
    createdAt: agent.created_at,
    channels: map.get(agent.id) ?? [],
  }));

  return ok(normalized);
}
