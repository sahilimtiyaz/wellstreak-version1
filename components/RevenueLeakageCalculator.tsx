"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Loader2,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AuditLevel,
  BusinessAuditInputs,
  IndustryKey,
  LeakageMetrics,
  OpportunityReframe,
  RevenueMetrics,
  UnitEconomicsMetrics,
  calculateGrowthScore,
  calculateLeakage,
  calculateOpportunityReframe,
  calculateRevenue,
  calculateUnitEconomics,
} from "@/components/businessIntelligenceEngine";

type AdviceResponse = { advice: string; source: "groq" | "fallback" };

type FullAuditResult = {
  revenue: RevenueMetrics;
  leakage: LeakageMetrics;
  unitEconomics: UnitEconomicsMetrics;
  opportunity: OpportunityReframe;
  growthScore: ReturnType<typeof calculateGrowthScore>;
};

type InputFieldConfig = {
  key: keyof BusinessAuditInputs;
  label: string;
  helper: string;
  placeholder: string;
  inputMode: "numeric" | "decimal";
};

const industries: IndustryKey[] = [
  "Real Estate",
  "EdTech",
  "Healthcare",
  "SaaS",
  "E-commerce",
  "Coaching/Consulting",
  "Recruitment Agency",
  "Custom Business",
];

const auditLevelOptions: Array<{ value: AuditLevel; label: string }> = [
  { value: "quick", label: "Quick Audit (60 seconds - SMB)" },
  { value: "growth", label: "Growth Audit (Scaling Businesses)" },
  { value: "advanced", label: "Advanced Intelligence (Deep Strategic)" },
];

const defaultInputs: BusinessAuditInputs = {
  leadsPerMonth: "500",
  averageDealValue: "25000",
  currentConversionRate: "12",
  averageResponseTimeMinutes: "18",
  missedFollowUpRate: "28",
  salesTeamSize: "5",
  monthlySalaryPerRep: "40000",
  supportTicketsPerMonth: "220",
  averageSupportResolutionHours: "7",
  monthlyRevenue: "1800000",
  grossMarginPercent: "60",
  activeCustomers: "90",
  monthlyMarketingSpend: "320000",
  costPerLead: "1200",
  marketingConversionRate: "7",
  churnRatePercent: "4",
  averageLifetimeMonths: "18",
  salesCycleLengthDays: "22",
  pipelineValue: "3200000",
  winRatePercent: "24",
  monthlyBurnRate: "900000",
  employeeCount: "18",
};

const coreFields: InputFieldConfig[] = [
  { key: "leadsPerMonth", label: "Leads per month", helper: "Total new inbound opportunities your team receives monthly.", placeholder: "500", inputMode: "numeric" },
  { key: "averageDealValue", label: "Average deal value (INR)", helper: "Average revenue generated per closed customer.", placeholder: "25000", inputMode: "numeric" },
  { key: "currentConversionRate", label: "Current conversion rate (%)", helper: "Percentage of leads that convert into paying customers.", placeholder: "12", inputMode: "decimal" },
  { key: "averageResponseTimeMinutes", label: "Avg response time (minutes)", helper: "Speed directly influences buying intent.", placeholder: "18", inputMode: "decimal" },
  { key: "missedFollowUpRate", label: "Missed follow-up rate (%)", helper: "Uncontacted leads directly impact revenue leakage.", placeholder: "28", inputMode: "decimal" },
  { key: "salesTeamSize", label: "Sales team size", helper: "Current number of sales reps handling pipeline activity.", placeholder: "5", inputMode: "numeric" },
  { key: "monthlySalaryPerRep", label: "Monthly salary per sales rep (INR)", helper: "Used to estimate operational inefficiency leakage.", placeholder: "40000", inputMode: "numeric" },
  { key: "supportTicketsPerMonth", label: "Support tickets per month", helper: "Total customer support cases created monthly.", placeholder: "220", inputMode: "numeric" },
  { key: "averageSupportResolutionHours", label: "Avg support resolution time (hours)", helper: "Long resolution windows can increase churn exposure.", placeholder: "7", inputMode: "decimal" },
];

const growthFields: InputFieldConfig[] = [
  { key: "monthlyRevenue", label: "Monthly revenue (INR)", helper: "Current monthly recognized revenue baseline.", placeholder: "1800000", inputMode: "numeric" },
  { key: "grossMarginPercent", label: "Gross margin (%)", helper: "Margin quality defines how efficiently growth converts to profit.", placeholder: "60", inputMode: "decimal" },
  { key: "activeCustomers", label: "Active customers", helper: "Current active customer base contributing to monthly revenue.", placeholder: "90", inputMode: "numeric" },
  { key: "monthlyMarketingSpend", label: "Monthly marketing spend (INR)", helper: "Total monthly paid acquisition investment.", placeholder: "320000", inputMode: "numeric" },
  { key: "costPerLead", label: "Cost per lead (INR)", helper: "Average paid cost to acquire one new lead.", placeholder: "1200", inputMode: "numeric" },
  { key: "marketingConversionRate", label: "Marketing conversion rate (%)", helper: "Percentage of marketing leads that move into qualified conversion stages.", placeholder: "7", inputMode: "decimal" },
  { key: "churnRatePercent", label: "Churn rate (%)", helper: "Percentage of customers lost per month.", placeholder: "4", inputMode: "decimal" },
  { key: "averageLifetimeMonths", label: "Avg customer lifetime (months)", helper: "Average customer retention period used for LTV estimation.", placeholder: "18", inputMode: "decimal" },
];

const advancedFields: InputFieldConfig[] = [
  { key: "salesCycleLengthDays", label: "Sales cycle length (days)", helper: "Average days from first touch to closed-won decision.", placeholder: "22", inputMode: "decimal" },
  { key: "pipelineValue", label: "Pipeline value (INR)", helper: "Current weighted opportunity pipeline value.", placeholder: "3200000", inputMode: "numeric" },
  { key: "winRatePercent", label: "Win rate (%)", helper: "Percentage of qualified opportunities converted to closed-won.", placeholder: "24", inputMode: "decimal" },
  { key: "monthlyBurnRate", label: "Monthly burn rate (INR, optional)", helper: "Operating burn used for deeper growth stability context.", placeholder: "900000", inputMode: "numeric" },
  { key: "employeeCount", label: "Employee count", helper: "Used to estimate productivity intensity and revenue per employee.", placeholder: "18", inputMode: "numeric" },
];

function parsePositive(value: string) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function formatInr(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.max(0, value));
}

function formatFactor(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0.0x";
  return `${value.toFixed(1)}x`;
}

function formatDecimal(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0";
  return value >= 10 ? value.toFixed(0) : value.toFixed(1);
}

function useAnimatedNumber(target: number, durationMs = 900) {
  const [displayValue, setDisplayValue] = useState(target);
  const previousValueRef = useRef(target);

  useEffect(() => {
    let frame = 0;
    let startedAt = 0;
    const initial = previousValueRef.current;
    const delta = target - initial;
    const step = (timestamp: number) => {
      if (!startedAt) startedAt = timestamp;
      const progress = Math.min((timestamp - startedAt) / durationMs, 1);
      const eased = 1 - (1 - progress) * (1 - progress) * (1 - progress);
      setDisplayValue(initial + delta * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
        previousValueRef.current = target;
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return displayValue;
}

function AnimatedCurrency({ value }: { value: number }) {
  const animated = useAnimatedNumber(value);
  return <>{formatInr(animated)}</>;
}

function scoreTone(score: number) {
  if (score < 40) return "text-rose-200";
  if (score < 70) return "text-amber-200";
  return "text-emerald-200";
}

function CircularScore({ score, band }: { score: number; band: string }) {
  const radius = 52;
  const normalizedScore = Math.max(0, Math.min(100, score));
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - normalizedScore / 100);

  return (
    <div className="relative h-36 w-36">
      <svg className="h-36 w-36 -rotate-90" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r={radius} stroke="rgba(255,255,255,0.15)" strokeWidth="10" fill="none" />
        <circle cx="65" cy="65" r={radius} stroke="url(#scoreGradient)" strokeWidth="10" fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
        <defs>
          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className={`font-[var(--font-space-grotesk)] text-3xl font-bold ${scoreTone(score)}`}>{Math.round(score)}</p>
        <p className="mt-1 text-[11px] font-semibold tracking-[0.08em] text-white/70">{band}</p>
      </div>
    </div>
  );
}

function auditSteps(level: AuditLevel) {
  if (level === "quick") return ["Core Inputs", "Run Audit"];
  if (level === "growth") return ["Core Inputs", "Growth Inputs", "Run Audit"];
  return ["Core Inputs", "Growth Inputs", "Advanced Inputs", "Run Audit"];
}

function sectionForStep(level: AuditLevel, step: number): "core" | "growth" | "advanced" | "review" {
  if (level === "quick") return step === 0 ? "core" : "review";
  if (level === "growth") return step === 0 ? "core" : step === 1 ? "growth" : "review";
  return step === 0 ? "core" : step === 1 ? "growth" : step === 2 ? "advanced" : "review";
}

function fallbackAdvice(industry: IndustryKey, biggestLossCategory: string) {
  return [
    `For ${industry}, the primary performance drag currently appears around ${biggestLossCategory.toLowerCase()}.`,
    "Prioritize response discipline, tighter follow-up sequences, and workload automation to improve conversion efficiency.",
    "Structured role-based AI execution can reduce avoidable leakage while preserving operating consistency.",
  ].join(" ");
}

export function RevenueLeakageCalculator() {
  const [industry, setIndustry] = useState<IndustryKey>("SaaS");
  const [auditLevel, setAuditLevel] = useState<AuditLevel>("quick");
  const [wizardStep, setWizardStep] = useState(0);
  const [inputs, setInputs] = useState<BusinessAuditInputs>(defaultInputs);
  const [result, setResult] = useState<FullAuditResult | null>(null);
  const [advice, setAdvice] = useState("");
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceSource, setAdviceSource] = useState<"groq" | "fallback" | null>(null);
  const [revealStage, setRevealStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const revealTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const steps = useMemo(() => auditSteps(auditLevel), [auditLevel]);
  const currentSection = sectionForStep(auditLevel, wizardStep);
  const isReviewStep = currentSection === "review";
  const isLastStep = wizardStep === steps.length - 1;

  useEffect(() => {
    setWizardStep(0);
    setResult(null);
    setAdvice("");
    setAdviceSource(null);
    setRevealStage(0);
    setError(null);
  }, [auditLevel]);

  useEffect(() => {
    return () => {
      revealTimersRef.current.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const onInputChange = (field: keyof BusinessAuditInputs, value: string) => {
    setInputs((previous) => ({ ...previous, [field]: value }));
  };

  const startRevealSequence = () => {
    revealTimersRef.current.forEach((timer) => clearTimeout(timer));
    revealTimersRef.current = [];
    setRevealStage(0);
    revealTimersRef.current.push(setTimeout(() => setRevealStage(1), 120));
    revealTimersRef.current.push(setTimeout(() => setRevealStage(2), 340));
    revealTimersRef.current.push(setTimeout(() => setRevealStage(3), 560));
    revealTimersRef.current.push(setTimeout(() => setRevealStage(4), 960));
  };

  const requestAdvice = async (calculated: FullAuditResult) => {
    if (auditLevel === "quick") {
      setAdvice("");
      setAdviceSource(null);
      return;
    }

    setAdviceLoading(true);
    setAdvice("");
    setAdviceSource(null);
    try {
      const response = await fetch("/api/revenue/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          industry,
          monthlyLeakage: Math.round(calculated.leakage.totalLeakageMonthly),
          biggestLossCategory: calculated.leakage.biggestLossCategory,
          auditLevel,
          metrics: {
            ltvCac: calculated.unitEconomics.ltvCac,
            roas: calculated.unitEconomics.roas,
            paybackMonths: calculated.unitEconomics.paybackMonths,
            growthScore: calculated.growthScore.score,
          },
        }),
      });
      if (!response.ok) throw new Error("Advice request failed.");
      const payload = (await response.json().catch(() => null)) as { data?: AdviceResponse } | null;
      const advisoryText = payload?.data?.advice?.trim();
      if (!advisoryText) throw new Error("Empty advice output.");
      setAdvice(advisoryText);
      setAdviceSource(payload?.data?.source ?? "fallback");
    } catch {
      setAdvice(fallbackAdvice(industry, calculated.leakage.biggestLossCategory));
      setAdviceSource("fallback");
    } finally {
      setAdviceLoading(false);
    }
  };

  const runAudit = async () => {
    const leads = parsePositive(inputs.leadsPerMonth);
    const deal = parsePositive(inputs.averageDealValue);
    const conversion = parsePositive(inputs.currentConversionRate);
    if (!leads || !deal || !conversion) {
      setError("Leads, average deal value, and conversion rate must be greater than zero.");
      return;
    }
    if (auditLevel !== "quick") {
      const monthlyRevenue = parsePositive(inputs.monthlyRevenue);
      const activeCustomers = parsePositive(inputs.activeCustomers);
      const monthlyMarketingSpend = parsePositive(inputs.monthlyMarketingSpend);
      if (!monthlyRevenue || !activeCustomers || !monthlyMarketingSpend) {
        setError("Growth and advanced audits require monthly revenue, active customers, and marketing spend.");
        return;
      }
    }
    if (auditLevel === "advanced" && !parsePositive(inputs.employeeCount)) {
      setError("Advanced Intelligence requires employee count for productivity diagnostics.");
      return;
    }

    setError(null);
    const revenue = calculateRevenue(inputs);
    const leakage = calculateLeakage(industry, auditLevel, inputs, revenue);
    const unitEconomics = calculateUnitEconomics(auditLevel, inputs, revenue);
    const growthScore = calculateGrowthScore(auditLevel, inputs, revenue, leakage, unitEconomics);
    const opportunity = calculateOpportunityReframe(leakage, unitEconomics, inputs);
    const calculated: FullAuditResult = { revenue, leakage, unitEconomics, growthScore, opportunity };
    setResult(calculated);
    startRevealSequence();
    await requestAdvice(calculated);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isLastStep) {
      setWizardStep((previous) => Math.min(previous + 1, steps.length - 1));
      return;
    }
    await runAudit();
  };

  const selectedFieldSet =
    currentSection === "core" ? coreFields : currentSection === "growth" ? growthFields : currentSection === "advanced" ? advancedFields : [];
  const progressPercent = ((wizardStep + 1) / steps.length) * 100;

  return (
    <section id="ai-revenue-leakage-audit" className="relative mt-16">
      <p className="mb-3 text-xs tracking-[0.06em] text-white/55 sm:text-sm">
        Most growth-stage businesses unknowingly lose 12-28% revenue monthly.
      </p>

      <article className="glass-card overflow-hidden border border-cyan-300/20 bg-gradient-to-br from-[#061128]/95 via-[#0c1f44]/85 to-[#05132f]/95 p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">
              AI-POWERED BUSINESS PERFORMANCE INTELLIGENCE
            </p>
            <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
              AI-Powered Business Performance Intelligence
            </h2>
            <p className="mt-2 text-sm text-white/75 sm:text-base">
              Enterprise-grade operational diagnostic tool for modern growth-stage businesses.
            </p>
          </div>

          <label className="min-w-[260px] space-y-2">
            <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Select Audit Level</span>
            <select
              className="input border-cyan-300/35 bg-[#0a1731]/90 text-white shadow-[0_0_0_1px_rgba(56,189,248,0.15)]"
              value={auditLevel}
              onChange={(event) => setAuditLevel(event.target.value as AuditLevel)}
            >
              {auditLevelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {auditLevelOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setAuditLevel(option.value)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                auditLevel === option.value
                  ? "border-cyan-300/50 bg-cyan-500/20 text-cyan-100"
                  : "border-white/15 bg-white/5 text-white/65 hover:border-white/30"
              }`}
            >
              {option.value === "quick" ? "Quick" : option.value === "growth" ? "Growth" : "Advanced"}
            </button>
          ))}
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-8 space-y-5">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
            <div className="h-1.5 w-full bg-white/10">
              <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="flex flex-wrap gap-2 px-3 py-3">
              {steps.map((step, index) => (
                <span
                  key={step}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    index === wizardStep
                      ? "border-cyan-300/45 bg-cyan-500/20 text-cyan-100"
                      : "border-white/15 bg-white/5 text-white/65"
                  }`}
                >
                  {index + 1}. {step}
                </span>
              ))}
            </div>
          </div>

          {isReviewStep ? (
            <article className="rounded-xl border border-white/15 bg-[#081733]/75 p-4">
              <p className="text-xs font-semibold tracking-[0.1em] text-cyan-100">Review Snapshot</p>
              <div className="mt-3 grid gap-2 text-sm text-white/80 sm:grid-cols-2 lg:grid-cols-3">
                <p>Industry: <span className="font-semibold text-cyan-100">{industry}</span></p>
                <p>Audit Level: <span className="font-semibold text-cyan-100">{auditLevel}</span></p>
                <p>Leads: <span className="font-semibold text-cyan-100">{inputs.leadsPerMonth || "0"}</span></p>
                <p>Deal Value: <span className="font-semibold text-cyan-100">{inputs.averageDealValue || "0"}</span></p>
                <p>Conversion: <span className="font-semibold text-cyan-100">{inputs.currentConversionRate || "0"}%</span></p>
                <p>Response Time: <span className="font-semibold text-cyan-100">{inputs.averageResponseTimeMinutes || "0"} min</span></p>
              </div>
            </article>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Industry</span>
                <select
                  className="input"
                  value={industry}
                  onChange={(event) => setIndustry(event.target.value as IndustryKey)}
                >
                  {industries.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-white/55">Industry selection adjusts leakage sensitivity weights.</p>
              </label>

              {selectedFieldSet.map((field) => (
                <label key={field.key} className="space-y-2">
                  <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">{field.label}</span>
                  <input
                    className="input"
                    inputMode={field.inputMode}
                    value={inputs[field.key]}
                    onChange={(event) => onInputChange(field.key, event.target.value)}
                    placeholder={field.placeholder}
                  />
                  <p className="text-xs text-white/55">{field.helper}</p>
                </label>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {wizardStep > 0 ? (
              <button
                type="button"
                className="btn-ghost px-4 py-2 text-sm"
                onClick={() => setWizardStep((previous) => Math.max(previous - 1, 0))}
              >
                Back
              </button>
            ) : null}

            {!isLastStep ? (
              <button
                type="button"
                className="btn-brand px-5 py-2.5 text-sm"
                onClick={() => setWizardStep((previous) => Math.min(previous + 1, steps.length - 1))}
              >
                Next Step
              </button>
            ) : (
              <button type="submit" className="btn-brand px-5 py-3 text-sm">
                Run Audit
              </button>
            )}

            <p className="text-xs text-white/60">
              {auditLevel === "quick"
                ? "Quick mode keeps friction low for 60-second diagnostics."
                : auditLevel === "growth"
                  ? "Growth mode adds unit economics and retention diagnostics."
                  : "Advanced mode adds pipeline and productivity intelligence."}
            </p>
          </div>

          {error ? (
            <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>
          ) : null}
        </form>

        <AnimatePresence>
          {result ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="mt-8 space-y-5"
            >
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {revealStage >= 1 ? (
                  <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-soft rounded-xl p-4">
                    <p className="text-xs text-cyan-100/80">Step 1: Potential Revenue</p>
                    <p className="mt-2 text-xl font-bold sm:text-2xl">
                      <AnimatedCurrency value={result.revenue.potentialRevenue} />
                    </p>
                  </motion.article>
                ) : null}
                {revealStage >= 2 ? (
                  <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-soft rounded-xl p-4">
                    <p className="text-xs text-cyan-100/80">Step 2: Actual Revenue</p>
                    <p className="mt-2 text-xl font-bold sm:text-2xl">
                      <AnimatedCurrency value={result.revenue.actualRevenue} />
                    </p>
                  </motion.article>
                ) : null}
                {revealStage >= 3 ? (
                  <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-soft rounded-xl p-4">
                    <p className="text-xs text-cyan-100/80">Step 3: Revenue Gap</p>
                    <p className="mt-2 text-xl font-bold text-rose-200 sm:text-2xl">
                      <AnimatedCurrency value={result.revenue.revenueGap} />
                    </p>
                  </motion.article>
                ) : null}
              </div>

              {revealStage >= 4 ? (
                <motion.article
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative overflow-hidden rounded-2xl border border-rose-200/25 bg-gradient-to-br from-[#5a0b1a]/90 via-[#3d1238]/92 to-[#190d2f]/95 p-5 shadow-[0_24px_80px_rgba(72,16,48,0.55)]"
                >
                  <div className="pointer-events-none absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_70%_20%,rgba(244,114,182,0.24),transparent_58%)]" />
                  <p className="relative inline-flex items-center gap-2 text-sm font-semibold text-rose-100">
                    <Flame size={16} className="text-rose-200" />
                    Total Estimated Monthly Leakage
                  </p>
                  <p className="relative mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
                    <AnimatedCurrency value={result.leakage.totalLeakageMonthly} />
                  </p>
                  <p className="relative mt-2 text-sm text-rose-100/90">
                    You are potentially leaving this on the table every month.
                  </p>
                  <p className="relative mt-2 text-sm font-semibold text-rose-100">
                    Annual Impact: {formatInr(result.leakage.totalLeakageAnnual)}
                  </p>
                </motion.article>
              ) : null}

              <article className="rounded-xl border border-cyan-300/20 bg-[#071733]/75 p-4">
                <p className="text-sm font-semibold text-cyan-100">If optimized, this could fund:</p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <div className="glass-card-soft rounded-xl p-3">
                    <p className="text-xs text-white/65">Additional sales reps</p>
                    <p className="mt-1 text-2xl font-bold text-cyan-100">{formatDecimal(result.opportunity.additionalSalesReps)}</p>
                  </div>
                  <div className="glass-card-soft rounded-xl p-3">
                    <p className="text-xs text-white/65">Extra marketing budget months</p>
                    <p className="mt-1 text-2xl font-bold text-cyan-100">{formatDecimal(result.opportunity.extraMarketingBudgetMonths)}</p>
                  </div>
                  <div className="glass-card-soft rounded-xl p-3">
                    <p className="text-xs text-white/65">Additional customer acquisitions</p>
                    <p className="mt-1 text-2xl font-bold text-cyan-100">{formatDecimal(result.opportunity.additionalCustomerAcquisitions)}</p>
                  </div>
                </div>
              </article>

              <article className="rounded-xl border border-white/15 bg-[#081733]/70 p-4">
                <p className="text-sm font-semibold text-cyan-100">Audit Breakdown</p>
                <div className="mt-3 space-y-2">
                  <details open className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Revenue Loss Breakdown</summary>
                    <p className="mt-2 text-sm text-white/80">
                      Combined revenue and execution leakage is currently {formatInr(result.leakage.totalLeakageMonthly)} monthly.
                      Largest loss area: {result.leakage.biggestLossCategory}.
                    </p>
                  </details>

                  <details className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Marketing Efficiency</summary>
                    <p className="mt-2 text-sm text-white/80">
                      ROAS: {formatFactor(result.unitEconomics.roas)}. Estimated marketing waste: {formatInr(result.leakage.marketingWasteLoss)} per month.
                    </p>
                  </details>

                  <details className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Sales Productivity</summary>
                    <p className="mt-2 text-sm text-white/80">
                      Sales inefficiency leakage is {formatInr(result.leakage.salesInefficiencyCost)} monthly, driven by response and follow-up friction.
                    </p>
                  </details>

                  <details className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Retention Risk</summary>
                    <p className="mt-2 text-sm text-white/80">
                      Retention exposure is currently {formatInr(result.leakage.retentionExposureLoss)} monthly with churn at {inputs.churnRatePercent || "0"}%.
                    </p>
                  </details>

                  {auditLevel === "advanced" ? (
                    <details className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                      <summary className="cursor-pointer text-sm font-semibold text-white">Growth Stability Score</summary>
                      <p className="mt-2 text-sm text-white/80">
                        Advanced score is {Math.round(result.growthScore.score)} ({result.growthScore.band}), combining unit economics, pipeline health, and productivity.
                      </p>
                    </details>
                  ) : null}
                </div>
              </article>

              {(auditLevel === "growth" || auditLevel === "advanced") ? (
                <article className="rounded-xl border border-blue-300/25 bg-[#071733]/80 p-4">
                  <p className="text-sm font-semibold text-cyan-100">Growth Stability Score</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <CircularScore score={result.growthScore.score} band={result.growthScore.band} />
                    <div className="space-y-1 text-sm text-white/80">
                      <p>Unit economics: <span className="font-semibold">{Math.round(result.growthScore.breakdown.unitEconomics)}</span></p>
                      <p>Marketing efficiency: <span className="font-semibold">{Math.round(result.growthScore.breakdown.marketingEfficiency)}</span></p>
                      <p>Sales efficiency: <span className="font-semibold">{Math.round(result.growthScore.breakdown.salesEfficiency)}</span></p>
                      <p>Retention health: <span className="font-semibold">{Math.round(result.growthScore.breakdown.retentionHealth)}</span></p>
                    </div>
                  </div>
                </article>
              ) : null}

              <article className="rounded-xl border border-cyan-300/25 bg-[#081a3c]/70 p-4">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-100">
                  <Sparkles size={16} className="text-cyan-200" />
                  WellStreak AI Growth Intelligence Summary
                </p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <details open className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Unit Economics Health</summary>
                    <p className="mt-2 text-sm text-white/80">
                      LTV:CAC is currently {formatFactor(result.unitEconomics.ltvCac)} with payback around {formatDecimal(result.unitEconomics.paybackMonths)} months.
                      Margin-adjusted economics should target stronger acquisition recovery speed.
                    </p>
                  </details>

                  <details open className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Sales Efficiency Risk</summary>
                    <p className="mt-2 text-sm text-white/80">
                      Response-time and follow-up leakage currently drives {formatInr(result.leakage.lostRevenueResponse + result.leakage.lostRevenueFollowUp)} monthly slippage.
                      Structured response sequencing can improve close probability.
                    </p>
                  </details>

                  <details open className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Marketing Waste Level</summary>
                    <p className="mt-2 text-sm text-white/80">
                      Estimated marketing waste is {formatInr(result.leakage.marketingWasteLoss)} monthly with ROAS at {formatFactor(result.unitEconomics.roas)}.
                      Campaign-to-conversion alignment should be tightened.
                    </p>
                  </details>

                  <details open className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-white">Retention Exposure</summary>
                    <p className="mt-2 text-sm text-white/80">
                      Retention-related exposure is estimated at {formatInr(result.leakage.retentionExposureLoss)} monthly.
                      Lower churn and faster support closure will stabilize lifetime value.
                    </p>
                  </details>
                </div>

                {(auditLevel === "growth" || auditLevel === "advanced") ? (
                  <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-500/10 p-3">
                    {adviceLoading ? (
                      <p className="inline-flex items-center gap-2 text-sm text-cyan-100">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Building executive advisory...
                      </p>
                    ) : (
                      <p className="text-sm leading-6 text-cyan-50">{advice || fallbackAdvice(industry, result.leakage.biggestLossCategory)}</p>
                    )}
                    {adviceSource ? (
                      <p className="mt-2 text-xs text-cyan-100/75">Source: {adviceSource === "groq" ? "Groq AI" : "Fallback advisory"}</p>
                    ) : null}
                  </div>
                ) : null}
              </article>

              <p className="rounded-xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                Businesses with similar metrics typically improve 15-35% within 90 days after operational restructuring.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20completed%20the%20Business%20Intelligence%20Audit%20and%20need%20a%20strategy%20plan."
                  target="_blank"
                  rel="noreferrer"
                  className="btn-brand inline-flex items-center gap-2 px-5 py-3"
                >
                  Get Strategic Fix Plan
                  <ArrowRight size={16} />
                </a>
                <p className="text-xs text-white/65">Frictionless handoff. No form required.</p>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <TrendingDown size={16} className="text-cyan-200" />
                    Slow Response Leakage
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.leakage.lostRevenueResponse} />
                  </p>
                </article>

                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <Target size={16} className="text-cyan-200" />
                    Follow-up Leakage
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.leakage.lostRevenueFollowUp} />
                  </p>
                </article>

                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <TrendingUp size={16} className="text-cyan-200" />
                    Sales Inefficiency
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.leakage.salesInefficiencyCost} />
                  </p>
                </article>

                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <CheckCircle2 size={16} className="text-cyan-200" />
                    Support Risk
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.leakage.supportRiskLoss} />
                  </p>
                </article>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-100">
          <AlertTriangle size={14} />
          This diagnostic is directional and intended for strategic planning, not statutory financial auditing.
        </div>
      </article>
    </section>
  );
}
