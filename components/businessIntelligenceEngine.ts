export type IndustryKey =
  | "Real Estate"
  | "EdTech"
  | "Healthcare"
  | "SaaS"
  | "E-commerce"
  | "Coaching/Consulting"
  | "Recruitment Agency"
  | "Custom Business";

export type AuditLevel = "quick" | "growth" | "advanced";

export type BusinessAuditInputs = {
  leadsPerMonth: string;
  averageDealValue: string;
  currentConversionRate: string;
  averageResponseTimeMinutes: string;
  missedFollowUpRate: string;
  salesTeamSize: string;
  monthlySalaryPerRep: string;
  supportTicketsPerMonth: string;
  averageSupportResolutionHours: string;
  monthlyRevenue: string;
  grossMarginPercent: string;
  activeCustomers: string;
  monthlyMarketingSpend: string;
  costPerLead: string;
  marketingConversionRate: string;
  churnRatePercent: string;
  averageLifetimeMonths: string;
  salesCycleLengthDays: string;
  pipelineValue: string;
  winRatePercent: string;
  monthlyBurnRate: string;
  employeeCount: string;
};

export type RevenueMetrics = {
  leads: number;
  dealValue: number;
  conversionRate: number;
  potentialRevenue: number;
  actualRevenue: number;
  revenueGap: number;
};

export type LeakageMetrics = {
  lostRevenueResponse: number;
  lostRevenueFollowUp: number;
  salesInefficiencyCost: number;
  supportRiskLoss: number;
  marketingWasteLoss: number;
  retentionExposureLoss: number;
  totalLeakageMonthly: number;
  totalLeakageAnnual: number;
  biggestLossCategory: string;
};

export type UnitEconomicsMetrics = {
  monthlyRevenue: number;
  grossMarginPercent: number;
  grossMarginRatio: number;
  activeCustomers: number;
  monthlyMarketingSpend: number;
  convertedCustomers: number;
  averageRevenuePerCustomer: number;
  cac: number;
  ltv: number;
  ltvCac: number;
  roas: number;
  paybackMonths: number;
  churnRatePercent: number;
  averageLifetimeMonths: number;
  costPerAcquisition: number;
};

export type GrowthScoreBreakdown = {
  unitEconomics: number;
  marketingEfficiency: number;
  salesEfficiency: number;
  retentionHealth: number;
  pipelineHealth: number;
  productivityHealth: number;
};

export type GrowthScoreMetrics = {
  score: number;
  band: "High Risk" | "Improving" | "Strong Model";
  breakdown: GrowthScoreBreakdown;
};

export type OpportunityReframe = {
  additionalSalesReps: number;
  extraMarketingBudgetMonths: number;
  additionalCustomerAcquisitions: number;
};

const industryWeights: Record<
  IndustryKey,
  { response: number; followUp: number; efficiency: number; support: number }
> = {
  "Real Estate": { response: 1.2, followUp: 1.25, efficiency: 1, support: 0.8 },
  EdTech: { response: 1.05, followUp: 1.1, efficiency: 1.05, support: 1.1 },
  Healthcare: { response: 1.1, followUp: 0.95, efficiency: 1, support: 1.2 },
  SaaS: { response: 1, followUp: 1, efficiency: 1.15, support: 1.15 },
  "E-commerce": { response: 1.1, followUp: 1.05, efficiency: 0.95, support: 1.2 },
  "Coaching/Consulting": { response: 1.15, followUp: 1.2, efficiency: 1.1, support: 0.9 },
  "Recruitment Agency": { response: 0.95, followUp: 1.15, efficiency: 1.2, support: 0.9 },
  "Custom Business": { response: 1, followUp: 1, efficiency: 1, support: 1 },
};

function parseNonNegativeNumber(value: string) {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, value));
}

function safeDivide(numerator: number, denominator: number) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }
  return numerator / denominator;
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, value));
}

function scoreBand(score: number): GrowthScoreMetrics["band"] {
  if (score < 40) {
    return "High Risk";
  }
  if (score < 70) {
    return "Improving";
  }
  return "Strong Model";
}

export function calculateRevenue(inputs: BusinessAuditInputs): RevenueMetrics {
  const leads = parseNonNegativeNumber(inputs.leadsPerMonth);
  const dealValue = parseNonNegativeNumber(inputs.averageDealValue);
  const conversionRate = clampPercent(parseNonNegativeNumber(inputs.currentConversionRate));

  const potentialRevenue = leads * dealValue;
  const actualRevenue = leads * (conversionRate / 100) * dealValue;
  const revenueGap = Math.max(0, potentialRevenue - actualRevenue);

  return {
    leads,
    dealValue,
    conversionRate,
    potentialRevenue,
    actualRevenue,
    revenueGap,
  };
}

export function calculateLeakage(
  industry: IndustryKey,
  auditLevel: AuditLevel,
  inputs: BusinessAuditInputs,
  revenue: RevenueMetrics,
): LeakageMetrics {
  const responseTime = parseNonNegativeNumber(inputs.averageResponseTimeMinutes);
  const missedFollowUpRate = clampPercent(parseNonNegativeNumber(inputs.missedFollowUpRate));
  const salesTeamSize = parseNonNegativeNumber(inputs.salesTeamSize);
  const salaryPerRep = parseNonNegativeNumber(inputs.monthlySalaryPerRep);
  const supportTickets = parseNonNegativeNumber(inputs.supportTicketsPerMonth);
  const resolutionHours = parseNonNegativeNumber(inputs.averageSupportResolutionHours);

  const conversionPenalty = responseTime > 5 ? (responseTime - 5) * 0.5 : 0;
  const adjustedConversion = Math.max(0, revenue.conversionRate - conversionPenalty);
  const baseLostRevenueResponse =
    responseTime > 5
      ? revenue.leads * ((revenue.conversionRate - adjustedConversion) / 100) * revenue.dealValue
      : 0;
  const baseLostRevenueFollowUp =
    revenue.leads * (missedFollowUpRate / 100) * revenue.dealValue * 0.6;
  const salesCost = salesTeamSize * salaryPerRep;
  const baseSalesInefficiencyCost = salesCost * 0.2;
  const baseSupportRiskLoss =
    resolutionHours > 4 ? (revenue.dealValue * 0.05) * (supportTickets / 100) : 0;

  const weight = industryWeights[industry];
  const lostRevenueResponse = baseLostRevenueResponse * weight.response;
  const lostRevenueFollowUp = baseLostRevenueFollowUp * weight.followUp;
  const salesInefficiencyCost = baseSalesInefficiencyCost * weight.efficiency;
  const supportRiskLoss = baseSupportRiskLoss * weight.support;

  let marketingWasteLoss = 0;
  let retentionExposureLoss = 0;
  if (auditLevel !== "quick") {
    const monthlyMarketingSpend = parseNonNegativeNumber(inputs.monthlyMarketingSpend);
    const marketingConversionRate = clampPercent(parseNonNegativeNumber(inputs.marketingConversionRate));
    const churnRatePercent = clampPercent(parseNonNegativeNumber(inputs.churnRatePercent));
    const monthlyRevenue = parseNonNegativeNumber(inputs.monthlyRevenue);

    marketingWasteLoss = monthlyMarketingSpend * ((100 - marketingConversionRate) / 100) * 0.45;
    retentionExposureLoss = monthlyRevenue * (churnRatePercent / 100) * 0.35;
  }

  const totalLeakageMonthly =
    lostRevenueResponse +
    lostRevenueFollowUp +
    salesInefficiencyCost +
    supportRiskLoss +
    marketingWasteLoss +
    retentionExposureLoss;

  const totalLeakageAnnual = totalLeakageMonthly * 12;
  const biggestLossEntry = [
    { label: "Slow Response", value: lostRevenueResponse },
    { label: "Missed Follow-ups", value: lostRevenueFollowUp },
    { label: "Sales Inefficiency", value: salesInefficiencyCost },
    { label: "Support Risk", value: supportRiskLoss },
    { label: "Marketing Waste", value: marketingWasteLoss },
    { label: "Retention Exposure", value: retentionExposureLoss },
  ].sort((left, right) => right.value - left.value)[0];

  return {
    lostRevenueResponse,
    lostRevenueFollowUp,
    salesInefficiencyCost,
    supportRiskLoss,
    marketingWasteLoss,
    retentionExposureLoss,
    totalLeakageMonthly,
    totalLeakageAnnual,
    biggestLossCategory: biggestLossEntry?.label ?? "Operational Leakage",
  };
}

export function calculateUnitEconomics(
  auditLevel: AuditLevel,
  inputs: BusinessAuditInputs,
  revenue: RevenueMetrics,
): UnitEconomicsMetrics {
  const monthlyRevenueInput = parseNonNegativeNumber(inputs.monthlyRevenue);
  const monthlyRevenue = monthlyRevenueInput > 0 ? monthlyRevenueInput : revenue.actualRevenue;
  const grossMarginPercent = clampPercent(parseNonNegativeNumber(inputs.grossMarginPercent));
  const grossMarginRatio = grossMarginPercent > 0 ? grossMarginPercent / 100 : 0.6;
  const activeCustomers = parseNonNegativeNumber(inputs.activeCustomers);
  const monthlyMarketingSpend = parseNonNegativeNumber(inputs.monthlyMarketingSpend);
  const convertedCustomers = revenue.leads * (revenue.conversionRate / 100);
  const averageRevenuePerCustomer = activeCustomers > 0
    ? monthlyRevenue / activeCustomers
    : safeDivide(revenue.actualRevenue, Math.max(convertedCustomers, 1));

  const churnRatePercent = clampPercent(parseNonNegativeNumber(inputs.churnRatePercent));
  const averageLifetimeMonths = parseNonNegativeNumber(inputs.averageLifetimeMonths);
  const lifetimeMonths = averageLifetimeMonths > 0 ? averageLifetimeMonths : 12;

  const cac = safeDivide(monthlyMarketingSpend, Math.max(convertedCustomers, 1));
  const ltv = averageRevenuePerCustomer * grossMarginRatio * lifetimeMonths;
  const ltvCac = safeDivide(ltv, cac);
  const roas = safeDivide(revenue.actualRevenue, monthlyMarketingSpend);
  const paybackMonths = safeDivide(cac, averageRevenuePerCustomer * grossMarginRatio);

  const marketingConversionRate = clampPercent(parseNonNegativeNumber(inputs.marketingConversionRate));
  const costPerLead = parseNonNegativeNumber(inputs.costPerLead);
  const costPerAcquisition = cac > 0
    ? cac
    : marketingConversionRate > 0
      ? safeDivide(costPerLead, marketingConversionRate / 100)
      : 0;

  if (auditLevel === "quick") {
    return {
      monthlyRevenue,
      grossMarginPercent,
      grossMarginRatio,
      activeCustomers,
      monthlyMarketingSpend,
      convertedCustomers,
      averageRevenuePerCustomer,
      cac,
      ltv,
      ltvCac,
      roas,
      paybackMonths,
      churnRatePercent,
      averageLifetimeMonths,
      costPerAcquisition,
    };
  }

  return {
    monthlyRevenue,
    grossMarginPercent,
    grossMarginRatio,
    activeCustomers,
    monthlyMarketingSpend,
    convertedCustomers,
    averageRevenuePerCustomer,
    cac,
    ltv,
    ltvCac,
    roas,
    paybackMonths,
    churnRatePercent,
    averageLifetimeMonths,
    costPerAcquisition,
  };
}

export function calculateGrowthScore(
  auditLevel: AuditLevel,
  inputs: BusinessAuditInputs,
  revenue: RevenueMetrics,
  leakage: LeakageMetrics,
  unitEconomics: UnitEconomicsMetrics,
): GrowthScoreMetrics {
  const leakagePercent = safeDivide(leakage.totalLeakageMonthly, Math.max(revenue.potentialRevenue, 1)) * 100;

  const unitEconomicsScore = clampScore(
    (clampScore(unitEconomics.ltvCac * 25) * 0.5) +
      (clampScore(100 - Math.max(0, unitEconomics.paybackMonths - 6) * 10) * 0.3) +
      (clampScore(unitEconomics.grossMarginPercent) * 0.2),
  );

  const marketingConversionRate = clampPercent(parseNonNegativeNumber(inputs.marketingConversionRate));
  const marketingEfficiencyScore = clampScore(
    (clampScore(unitEconomics.roas * 30) * 0.55) +
      (clampScore(marketingConversionRate * 1.4) * 0.2) +
      (clampScore(100 - safeDivide(leakage.marketingWasteLoss, Math.max(unitEconomics.monthlyMarketingSpend, 1)) * 100) * 0.25),
  );

  const responseTime = parseNonNegativeNumber(inputs.averageResponseTimeMinutes);
  const missedFollowUpRate = clampPercent(parseNonNegativeNumber(inputs.missedFollowUpRate));
  const salesEfficiencyScore = clampScore(
    (clampScore(100 - Math.max(0, responseTime - 5) * 3) * 0.4) +
      (clampScore(100 - missedFollowUpRate) * 0.35) +
      (clampScore(revenue.conversionRate * 1.6) * 0.25),
  );

  const retentionHealthScore = clampScore(
    (clampScore(100 - unitEconomics.churnRatePercent * 6) * 0.7) +
      (clampScore(unitEconomics.averageLifetimeMonths * 4) * 0.3),
  );

  const salesCycleLengthDays = parseNonNegativeNumber(inputs.salesCycleLengthDays);
  const pipelineValue = parseNonNegativeNumber(inputs.pipelineValue);
  const winRatePercent = clampPercent(parseNonNegativeNumber(inputs.winRatePercent));
  const employeeCount = parseNonNegativeNumber(inputs.employeeCount);

  const pipelineVelocity = safeDivide(
    pipelineValue * (winRatePercent / 100),
    Math.max(salesCycleLengthDays, 1),
  );
  const pipelineHealth = clampScore(
    safeDivide(pipelineVelocity, Math.max(unitEconomics.monthlyRevenue * 0.02, 1)) * 100,
  );

  const revenuePerEmployee = safeDivide(unitEconomics.monthlyRevenue, Math.max(employeeCount, 1));
  const monthlyBurnRate = parseNonNegativeNumber(inputs.monthlyBurnRate);
  const salesEfficiencyRatio = safeDivide(unitEconomics.monthlyRevenue, monthlyBurnRate);
  const capitalEfficiencyHealth = monthlyBurnRate > 0 ? clampScore(salesEfficiencyRatio * 100) : 50;
  const productivityHealth = clampScore(
    (safeDivide(revenuePerEmployee, Math.max(unitEconomics.monthlyRevenue * 0.04, 1)) * 100) * 0.7 +
      capitalEfficiencyHealth * 0.3,
  );

  const quickScore = clampScore(100 - leakagePercent * 3);

  let score = quickScore;
  if (auditLevel === "growth") {
    score =
      unitEconomicsScore * 0.3 +
      marketingEfficiencyScore * 0.25 +
      salesEfficiencyScore * 0.25 +
      retentionHealthScore * 0.2;
  }
  if (auditLevel === "advanced") {
    score =
      unitEconomicsScore * 0.25 +
      marketingEfficiencyScore * 0.2 +
      salesEfficiencyScore * 0.2 +
      retentionHealthScore * 0.15 +
      pipelineHealth * 0.1 +
      productivityHealth * 0.1;
  }

  return {
    score: clampScore(score),
    band: scoreBand(clampScore(score)),
    breakdown: {
      unitEconomics: unitEconomicsScore,
      marketingEfficiency: marketingEfficiencyScore,
      salesEfficiency: salesEfficiencyScore,
      retentionHealth: retentionHealthScore,
      pipelineHealth,
      productivityHealth,
    },
  };
}

export function calculateOpportunityReframe(
  leakage: LeakageMetrics,
  unitEconomics: UnitEconomicsMetrics,
  inputs: BusinessAuditInputs,
): OpportunityReframe {
  const monthlySalaryPerRep = parseNonNegativeNumber(inputs.monthlySalaryPerRep);
  const monthlyMarketingSpend = unitEconomics.monthlyMarketingSpend;
  const additionalSalesReps = safeDivide(leakage.totalLeakageMonthly, monthlySalaryPerRep);
  const extraMarketingBudgetMonths = safeDivide(leakage.totalLeakageMonthly, monthlyMarketingSpend);
  const additionalCustomerAcquisitions = unitEconomics.costPerAcquisition > 0
    ? safeDivide(leakage.totalLeakageMonthly, unitEconomics.costPerAcquisition)
    : 0;

  return {
    additionalSalesReps,
    extraMarketingBudgetMonths,
    additionalCustomerAcquisitions,
  };
}
