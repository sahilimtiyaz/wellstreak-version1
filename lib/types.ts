export type EmployeeRole = "sales" | "support" | "hr";

export type IntegrationPlatform =
  | "webchat"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "telegram";

export type PlanType = "single_monthly" | "single_yearly" | "team_monthly" | "team_yearly";

export type PlanStatus = "trial" | "active" | "expired" | "cancelled" | "past_due";

export type CompanyScopedHeaders = {
  companyId: string;
  userId?: string;
};

export type TrainingKnowledgeType =
  | "company_description"
  | "service"
  | "pricing"
  | "faq"
  | "objection_handling"
  | "sales_script"
  | "hr_screening"
  | "policy";

export interface AnalyticsSummary {
  activeEmployees: number;
  conversationCount: number;
  avgResponseTimeMs: number;
  planStatus: PlanStatus;
  trialEndsAt: string | null;
}

