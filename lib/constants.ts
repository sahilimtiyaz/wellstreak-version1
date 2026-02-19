import type { EmployeeRole, PlanType } from "@/lib/types";

export const AI_ROLES: { value: EmployeeRole; label: string; description: string }[] = [
  {
    value: "sales",
    label: "Sales AI",
    description: "Lead qualification, objection handling, and conversion support.",
  },
  {
    value: "support",
    label: "Support AI",
    description: "Customer query handling, ticket deflection, and issue triage.",
  },
  {
    value: "hr",
    label: "HR AI",
    description: "Candidate screening, policy responses, and interview pre-qualification.",
  },
];

export const PLAN_CONFIG: Record<
  PlanType,
  { label: string; amountInPaise: number; amountInInr: number; cycle: "monthly" | "yearly" }
> = {
  single_monthly: {
    label: "Single AI - Monthly",
    amountInPaise: 299900,
    amountInInr: 2999,
    cycle: "monthly",
  },
  single_yearly: {
    label: "Single AI - Yearly",
    amountInPaise: 2999000,
    amountInInr: 29990,
    cycle: "yearly",
  },
  team_monthly: {
    label: "Full AI Team - Monthly",
    amountInPaise: 749900,
    amountInInr: 7499,
    cycle: "monthly",
  },
  team_yearly: {
    label: "Full AI Team - Yearly",
    amountInPaise: 7499000,
    amountInInr: 74990,
    cycle: "yearly",
  },
};

export const FREE_TRIAL_DAYS = 7;
export const REFERRAL_COMMISSION_PERCENT = 10;
export const REFERRAL_DISCOUNT_PERCENT = 5;
export const TRIAL_MAX_AI_EMPLOYEES = 1;
export const TRIAL_MAX_ACTIVE_INTEGRATIONS = 2;
export const TRIAL_MAX_CHANNELS_PER_EMPLOYEE = 2;
